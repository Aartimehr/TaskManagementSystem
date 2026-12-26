import { useState } from 'react';
import TaskForm from './TaskForm';

const TaskCard = ({ task, onUpdate, onDelete }) => {
  const [editing, setEditing] = useState(false);
  const done = task.status === 'completed';
  const due = task.scheduledTime ? new Date(task.scheduledTime) : null;
  const overdue = !done && due && due < new Date();

  if (editing) {
    return (
      <li className="task panel">
        <TaskForm
          task={task}
          onCancel={() => setEditing(false)}
          onSave={async (changes) => {
            const saved = await onUpdate(task.id, changes);
            if (saved) setEditing(false);
            return saved;
          }}
        />
      </li>
    );
  }

  return (
    <li className={`task panel priority-${task.priority}${done ? ' done' : ''}`}>
      <input
        type="checkbox"
        checked={done}
        aria-label={`Mark "${task.title}" as ${done ? 'pending' : 'completed'}`}
        onChange={() => onUpdate(task.id, { status: done ? 'pending' : 'completed' })}
      />
      <div className="task-info">
        <h3>{task.title}</h3>
        {task.description && <p>{task.description}</p>}
        <div className="tags">
          <span className={`tag ${task.priority}`}>{task.priority}</span>
          {due && <span className={`tag${overdue ? ' high' : ''}`}>{overdue ? 'Overdue · ' : 'Due '}{due.toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}</span>}
        </div>
      </div>
      <div className="actions">
        <button className="btn ghost" onClick={() => setEditing(true)}>Edit</button>
        <button className="btn danger" onClick={() => window.confirm(`Delete "${task.title}"?`) && onDelete(task.id)}>Delete</button>
      </div>
    </li>
  );
};

export default TaskCard;
