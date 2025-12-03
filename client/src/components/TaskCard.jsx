import './TaskCard.css'

const priorityColor = { low: '#4ade80', medium: '#facc15', high: '#f87171' }
const priorityLabel = { low: 'Low', medium: 'Medium', high: 'High' }

export default function TaskCard({ task, onClick }) {
  const isOverdue = task.due_date && new Date(task.due_date) < new Date()

  return (
    <div className="task-card" onClick={onClick}>
      <p className="task-card-title">{task.title}</p>
      {task.description && (
        <p className="task-card-desc">{task.description}</p>
      )}
      <div className="task-card-meta">
        <span className="task-priority" style={{ color: priorityColor[task.priority] }}>
          ● {priorityLabel[task.priority]}
        </span>
        {task.due_date && (
          <span className={`task-due ${isOverdue ? 'overdue' : ''}`}>
            {new Date(task.due_date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}
          </span>
        )}
      </div>
    </div>
  )
}
