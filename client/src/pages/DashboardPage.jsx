import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../api'
import './DashboardPage.css'

export default function DashboardPage() {
  const [boards, setBoards] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [form, setForm] = useState({ title: '', description: '' })
  const [creating, setCreating] = useState(false)
  const navigate = useNavigate()

  useEffect(() => {
    api.get('/boards')
      .then((res) => setBoards(res.data))
      .finally(() => setLoading(false))
  }, [])

  const createBoard = async (e) => {
    e.preventDefault()
    setCreating(true)
    try {
      const res = await api.post('/boards', form)
      setBoards((prev) => [res.data, ...prev])
      setShowModal(false)
      setForm({ title: '', description: '' })
      navigate(`/board/${res.data.id}`)
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to create board')
    } finally {
      setCreating(false)
    }
  }

  const deleteBoard = async (id, e) => {
    e.stopPropagation()
    if (!confirm('Delete this board and all its tasks?')) return
    try {
      await api.delete(`/boards/${id}`)
      setBoards((prev) => prev.filter((b) => b.id !== id))
    } catch {
      alert('Failed to delete board')
    }
  }

  return (
    <div className="dashboard">
      <div className="dash-header">
        <div>
          <h1>My Boards</h1>
          <p className="dash-sub">Manage your projects and tasks</p>
        </div>
        <button className="btn-create" onClick={() => setShowModal(true)}>
          + New Board
        </button>
      </div>

      {loading ? (
        <p className="dash-empty">Loading boards…</p>
      ) : boards.length === 0 ? (
        <div className="dash-empty-state">
          <p>No boards yet.</p>
          <button className="btn-create" onClick={() => setShowModal(true)}>
            Create your first board
          </button>
        </div>
      ) : (
        <div className="boards-grid">
          {boards.map((board) => (
            <div key={board.id} className="board-card" onClick={() => navigate(`/board/${board.id}`)}>
              <div className="board-card-body">
                <h3>{board.title}</h3>
                {board.description && <p>{board.description}</p>}
              </div>
              <div className="board-card-footer">
                <span className="board-date">
                  {new Date(board.created_at).toLocaleDateString()}
                </span>
                <button
                  className="board-delete"
                  onClick={(e) => deleteBoard(board.id, e)}
                  aria-label="Delete board"
                >
                  ✕
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2>New Board</h2>
            <form onSubmit={createBoard}>
              <div className="field">
                <label>Title</label>
                <input
                  type="text"
                  value={form.title}
                  onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                  placeholder="e.g. My Project"
                  required
                  autoFocus
                />
              </div>
              <div className="field">
                <label>Description (optional)</label>
                <textarea
                  value={form.description}
                  onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                  placeholder="What is this board for?"
                  rows={3}
                />
              </div>
              <div className="modal-actions">
                <button type="button" className="btn-cancel" onClick={() => setShowModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn-auth" disabled={creating}>
                  {creating ? 'Creating…' : 'Create Board'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
