import { Droppable, Draggable } from '@hello-pangea/dnd'
import TaskCard from './TaskCard'
import './Column.css'

export default function Column({ column, onAddTask, onEditTask, onDeleteColumn }) {
  return (
    <div className="column">
      <div className="col-header">
        <div className="col-header-left">
          <span className="col-title">{column.title}</span>
          <span className="col-count">{column.tasks.length}</span>
        </div>
        <div className="col-header-right">
          <button className="col-menu-btn" onClick={onDeleteColumn} title="Delete column">✕</button>
        </div>
      </div>

      <Droppable droppableId={column.id}>
        {(provided, snapshot) => (
          <div
            className={`col-tasks ${snapshot.isDraggingOver ? 'dragging-over' : ''}`}
            ref={provided.innerRef}
            {...provided.droppableProps}
          >
            {column.tasks.map((task, index) => (
              <Draggable key={task.id} draggableId={task.id} index={index}>
                {(provided, snapshot) => (
                  <div
                    ref={provided.innerRef}
                    {...provided.draggableProps}
                    {...provided.dragHandleProps}
                    className={snapshot.isDragging ? 'dragging' : ''}
                  >
                    <TaskCard task={task} onClick={() => onEditTask(task)} />
                  </div>
                )}
              </Draggable>
            ))}
            {provided.placeholder}
          </div>
        )}
      </Droppable>

      <button className="btn-add-task" onClick={onAddTask}>
        + Add task
      </button>
    </div>
  )
}
