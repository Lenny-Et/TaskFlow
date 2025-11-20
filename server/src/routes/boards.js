const router = require('express').Router()
const pool = require('../db')
const auth = require('../middleware/auth')

// GET /api/boards — get all boards for logged-in user
router.get('/', auth, async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM boards WHERE owner_id = $1 ORDER BY created_at DESC',
      [req.user.id]
    )
    res.json(result.rows)
  } catch (err) {
    res.status(500).json({ error: 'Server error' })
  }
})

// GET /api/boards/:id — get a single board with columns and tasks
router.get('/:id', auth, async (req, res) => {
  try {
    const boardResult = await pool.query(
      'SELECT * FROM boards WHERE id = $1 AND owner_id = $2',
      [req.params.id, req.user.id]
    )
    if (!boardResult.rows[0]) return res.status(404).json({ error: 'Board not found' })

    const columnsResult = await pool.query(
      'SELECT * FROM columns WHERE board_id = $1 ORDER BY position ASC',
      [req.params.id]
    )

    const tasksResult = await pool.query(
      'SELECT * FROM tasks WHERE board_id = $1 ORDER BY position ASC',
      [req.params.id]
    )

    const board = boardResult.rows[0]
    board.columns = columnsResult.rows.map((col) => ({
      ...col,
      tasks: tasksResult.rows.filter((t) => t.column_id === col.id),
    }))

    res.json(board)
  } catch (err) {
    res.status(500).json({ error: 'Server error' })
  }
})

// POST /api/boards — create a board
router.post('/', auth, async (req, res) => {
  const { title, description } = req.body
  if (!title) return res.status(400).json({ error: 'Title is required' })

  try {
    const result = await pool.query(
      'INSERT INTO boards (title, description, owner_id) VALUES ($1, $2, $3) RETURNING *',
      [title, description || null, req.user.id]
    )
    const board = result.rows[0]

    // Create default columns
    await pool.query(
      `INSERT INTO columns (title, position, board_id) VALUES
       ('To Do', 0, $1), ('In Progress', 1, $1), ('Done', 2, $1)`,
      [board.id]
    )

    req.app.get('io').emit('board:created', board)
    res.status(201).json(board)
  } catch (err) {
    res.status(500).json({ error: 'Server error' })
  }
})

// PUT /api/boards/:id — update a board
router.put('/:id', auth, async (req, res) => {
  const { title, description } = req.body
  try {
    const result = await pool.query(
      'UPDATE boards SET title = $1, description = $2 WHERE id = $3 AND owner_id = $4 RETURNING *',
      [title, description, req.params.id, req.user.id]
    )
    if (!result.rows[0]) return res.status(404).json({ error: 'Board not found' })
    res.json(result.rows[0])
  } catch (err) {
    res.status(500).json({ error: 'Server error' })
  }
})

// DELETE /api/boards/:id
router.delete('/:id', auth, async (req, res) => {
  try {
    const result = await pool.query(
      'DELETE FROM boards WHERE id = $1 AND owner_id = $2 RETURNING id',
      [req.params.id, req.user.id]
    )
    if (!result.rows[0]) return res.status(404).json({ error: 'Board not found' })
    req.app.get('io').emit('board:deleted', { id: req.params.id })
    res.json({ message: 'Board deleted' })
  } catch (err) {
    res.status(500).json({ error: 'Server error' })
  }
})

module.exports = router
