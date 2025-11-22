const router = require('express').Router()
const pool = require('../db')
const auth = require('../middleware/auth')

// POST /api/columns — add a column to a board
router.post('/', auth, async (req, res) => {
  const { title, board_id } = req.body
  if (!title || !board_id) return res.status(400).json({ error: 'title and board_id required' })

  try {
    // Verify board ownership
    const board = await pool.query('SELECT id FROM boards WHERE id = $1 AND owner_id = $2', [board_id, req.user.id])
    if (!board.rows[0]) return res.status(403).json({ error: 'Access denied' })

    const posResult = await pool.query('SELECT COUNT(*) FROM columns WHERE board_id = $1', [board_id])
    const position = parseInt(posResult.rows[0].count)

    const result = await pool.query(
      'INSERT INTO columns (title, position, board_id) VALUES ($1, $2, $3) RETURNING *',
      [title, position, board_id]
    )
    const col = result.rows[0]
    req.app.get('io').to(board_id).emit('column:created', col)
    res.status(201).json(col)
  } catch (err) {
    res.status(500).json({ error: 'Server error' })
  }
})

// PUT /api/columns/:id — rename a column
router.put('/:id', auth, async (req, res) => {
  const { title } = req.body
  try {
    const result = await pool.query(
      `UPDATE columns SET title = $1
       WHERE id = $2 AND board_id IN (SELECT id FROM boards WHERE owner_id = $3)
       RETURNING *`,
      [title, req.params.id, req.user.id]
    )
    if (!result.rows[0]) return res.status(404).json({ error: 'Column not found' })
    req.app.get('io').to(result.rows[0].board_id).emit('column:updated', result.rows[0])
    res.json(result.rows[0])
  } catch (err) {
    res.status(500).json({ error: 'Server error' })
  }
})

// DELETE /api/columns/:id
router.delete('/:id', auth, async (req, res) => {
  try {
    const result = await pool.query(
      `DELETE FROM columns WHERE id = $1
       AND board_id IN (SELECT id FROM boards WHERE owner_id = $2)
       RETURNING id, board_id`,
      [req.params.id, req.user.id]
    )
    if (!result.rows[0]) return res.status(404).json({ error: 'Column not found' })
    req.app.get('io').to(result.rows[0].board_id).emit('column:deleted', { id: result.rows[0].id })
    res.json({ message: 'Column deleted' })
  } catch (err) {
    res.status(500).json({ error: 'Server error' })
  }
})

module.exports = router
