import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { DragDropContext, Droppable } from '@hello-pangea/dnd'
import { io } from 'socket.io-client'
import api from '../api'
import Column from '../components/Column'
import TaskModal from '../components/TaskModal'
import './BoardPage.css'

export default function BoardPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [board, setBoard] = useState(null)
  const [loading, setLoading] = useState(true)
  const [taskModal, setTaskModal] = useState(null) // { task, columnId } or null
  const [addingCol, setAddingCol] = useState(false)
  const [newColTitle, setNewColTitle] = useState('')

  // Load board
  useEffect(() => {
    api.get(`/boards/${id}`)
      .then((res) => setBoard(res.data))
      .catch(() => navigate('/dashboard'))
      .finally(() => setLoading(false))
  }, [id, navigate])

  // Socket.io real-time updates
  useEffect(() => {
    const socket = io({ path: '/socket.io' })
    socket.emit('board:join', id)

    socket.on('task:created', (task) => {
      setBoard((b) => updateTaskInBoard(b, task, 'add'))
    })
    socket.on('task:updated', (task) => {
      setBoard((b) => updateTaskInBoard(b, task, 'update'))
    })
    socket.on('task:moved', (task) => {
      setBoard((b) => moveTaskInBoard(b, task))
    })
    socket.on('task:deleted', ({ id: taskId }) => {
      setBoard((b) => deleteTaskFromBoard(b, taskId))
    })
    socket.on('column:created', (col) => {
      setBoard((b) => ({ ...b, columns: [...b.columns, { ...col, tasks: [] }] }))
    })
    socket.on('column:deleted', ({ id: colId }) => {
      setBoard((b) => ({ ...b, columns: b.columns.filter((c) => c.id !== colId) }))
    })

    return () => {
      socket.emit('board:leave', id)
      socket.disconnect()
    }
  }, [id])

  const onDragEnd = async (result) => {
    const { source, destination, draggableId } = result
    if (!destination) return
    if (source.droppableId === destination.droppableId && source.index === destination.index) return

    // Optimistic update
    setBoard((b) => {
      const cols = b.columns.map((c) => ({ ...c, tasks: [...c.tasks] }))
      const srcCol = cols.find((c) => c.id === source.droppableId)
      const dstCol = cols.find((c) => c.id === destination.droppableId)
      const [moved] = srcCol.tasks.splice(source.index, 1)
      dstCol.tasks.splice(destination.index, 0, moved)
      return { ...b, columns: cols }
    })

    try {
      await api.put(`/tasks/${draggableId}/move`, {
        column_id: destination.droppableId,
        position: destination.index,
      })
    } catch {
      // Revert on failure — refetch
      api.get(`/boards/${id}`).then((res) => setBoard(res.data))
    }
  }

  const addColumn = async (e) => {
    e.preventDefault()
    if (!newColTitle.trim()) return
    try {
      await api.post('/columns', { title: newColTitle, board_id: id })
      setNewColTitle('')
      setAddingCol(false)
    } catch {
      alert('Failed to add column')
    }
  }

  const deleteColumn = async (colId) => {
    if (!confirm('Delete this column and all its tasks?')) return
    try {
      await api.delete(`/columns/${colId}`)
    } catch {
      alert('Failed to delete column')
    }
  }

  const openNewTask = (columnId) => setTaskModal({ task: null, columnId })
  const openEditTask = (task) => setTaskModal({ task, columnId: task.column_id })

  const handleTaskSave = async (data) => {
    try {
      if (taskModal.task) {
        await api.put(`/tasks/${taskModal.task.id}`, data)
      } else {
        await api.post('/tasks', { ...data, column_id: taskModal.columnId, board_id: id })
      }
      setTaskModal(null)
    } catch {
      alert('Failed to save task')
    }
  }

  const handleTaskDelete = async (taskId) => {
    try {
      await api.delete(`/tasks/${taskId}`)
      setTaskModal(null)
    } catch {
      alert('Failed to delete task')
    }
  }

  if (loading) return <div className="loading-screen">Loading board…</div>
  if (!board) return null

  return (
    <div className="board-page">
      <div className="board-topbar">
        <button className="back-btn" onClick={() => navigate('/dashboard')}>← Boards</button>
        <h1 className="board-title">{board.title}</h1>
        {board.description && <p className="board-desc">{board.description}</p>}
      </div>

      <DragDropContext onDragEnd={onDragEnd}>
        <div className="columns-container">
          {board.columns.map((col) => (
            <Column
              key={col.id}
              column={col}
              onAddTask={() => openNewTask(col.id)}
              onEditTask={openEditTask}
              onDeleteColumn={() => deleteColumn(col.id)}
            />
          ))}

          {/* Add column */}
          <div className="add-col-wrap">
            {addingCol ? (
              <form className="add-col-form" onSubmit={addColumn}>
                <input
                  autoFocus
                  value={newColTitle}
                  onChange={(e) => setNewColTitle(e.target.value)}
                  placeholder="Column name"
                />
                <div className="add-col-actions">
                  <button type="submit" className="btn-add-col-confirm">Add</button>
                  <button type="button" onClick={() => setAddingCol(false)}>✕</button>
                </div>
              </form>
            ) : (
              <button className="btn-add-col" onClick={() => setAddingCol(true)}>
                + Add column
              </button>
            )}
          </div>
        </div>
      </DragDropContext>

      {taskModal && (
        <TaskModal
          task={taskModal.task}
          onSave={handleTaskSave}
          onDelete={handleTaskDelete}
          onClose={() => setTaskModal(null)}
        />
      )}
    </div>
  )
}

// Helpers
function updateTaskInBoard(board, task, action) {
  return {
    ...board,
    columns: board.columns.map((col) => {
      if (col.id !== task.column_id) return col
      if (action === 'add') return { ...col, tasks: [...col.tasks, task] }
      if (action === 'update') return { ...col, tasks: col.tasks.map((t) => (t.id === task.id ? task : t)) }
      return col
    }),
  }
}

function moveTaskInBoard(board, task) {
  const cols = board.columns.map((col) => ({
    ...col,
    tasks: col.tasks.filter((t) => t.id !== task.id),
  }))
  return {
    ...board,
    columns: cols.map((col) => {
      if (col.id !== task.column_id) return col
      const tasks = [...col.tasks]
      tasks.splice(task.position, 0, task)
      return { ...col, tasks }
    }),
  }
}

function deleteTaskFromBoard(board, taskId) {
  return {
    ...board,
    columns: board.columns.map((col) => ({
      ...col,
      tasks: col.tasks.filter((t) => t.id !== taskId),
    })),
  }
}
