const router = require('express').Router()
const pool = require('../db')
const auth = require('../middleware/auth')

// POST /api/tasks — create a task
router.post('/', auth, async (req, res) => {
  const { title, description, priority, due_date, column_id, board_id } = req.body
  if (!title || !column_id || !board_id)
    return res.status(400).json({ error: 'title, column_id and board_id required' })

  try {
    const board = await pool.query('SELECT id FROM boards WHERE id = $1 AND owner_id = $2', [board_id, req.user.id])
    if (!board.rows[0]) return res.status(403).json({ error: 'Access denied' })

    const posResult = await pool.query('SELECT COUNT(*) FROM tasks WHERE column_id = $1', [column_id])
    const position = parseInt(posResult.rows[0].count)

    const result = await pool.query(
      `INSERT INTO tasks (title, description, priority, due_date, position, column_id, board_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
      [title, description || null, priority || 'medium', due_date || null, position, column_id, board_id]
    )
    const task = result.rows[0]
    req.app.get('io').to(board_id).emit('task:created', task)
    res.status(201).json(task)
  } catch (err) {
    res.status(500).json({ error: 'Server error' })
  }
})

// PUT /api/tasks/:id — update task content
router.put('/:id', auth, async (req, res) => {
  const { title, description, priority, due_date } = req.body
  try {
    const result = await pool.query(
      `UPDATE tasks SET title = $1, description = $2, priority = $3, due_date = $4
       WHERE id = $5 AND board_id IN (SELECT id FROM boards WHERE owner_id = $6)
       RETURNING *`,
      [title, description, priority, due_date, req.params.id, req.user.id]
    )
    if (!result.rows[0]) return res.status(404).json({ error: 'Task not found' })
    req.app.get('io').to(result.rows[0].board_id).emit('task:updated', result.rows[0])
    res.json(result.rows[0])
  } catch (err) {
    res.status(500).json({ error: 'Server error' })
  }
})

// PUT /api/tasks/:id/move — move task to another column / reorder
router.put('/:id/move', auth, async (req, res) => {
  const { column_id, position } = req.body
  try {
    const result = await pool.query(
      `UPDATE tasks SET column_id = $1, position = $2
       WHERE id = $3 AND board_id IN (SELECT id FROM boards WHERE owner_id = $4)
       RETURNING *`,
      [column_id, position, req.params.id, req.user.id]
    )
    if (!result.rows[0]) return res.status(404).json({ error: 'Task not found' })
    req.app.get('io').to(result.rows[0].board_id).emit('task:moved', result.rows[0])
    res.json(result.rows[0])
  } catch (err) {
    res.status(500).json({ error: 'Server error' })
  }
})

// DELETE /api/tasks/:id
router.delete('/:id', auth, async (req, res) => {
  try {
    const result = await pool.query(
      `DELETE FROM tasks WHERE id = $1
       AND board_id IN (SELECT id FROM boards WHERE owner_id = $2)
       RETURNING id, board_id`,
      [req.params.id, req.user.id]
    )
    if (!result.rows[0]) return res.status(404).json({ error: 'Task not found' })
    req.app.get('io').to(result.rows[0].board_id).emit('task:deleted', { id: result.rows[0].id })
    res.json({ message: 'Task deleted' })
  } catch (err) {
    res.status(500).json({ error: 'Server error' })
  }
})

module.exports = router
