import { useEffect, useState } from 'react';
import TaskForm from './TaskForm';
import { duration } from '../format';

// Counts up from the server's total while the timer runs.
const Elapsed = ({ since, running }) => {
  const [extra, setExtra] = useState(0);
  useEffect(() => {
    if (!running) return undefined;
    const start = Date.now();
    const id = setInterval(() => setExtra(Math.round((Date.now() - start) / 1000)), 1000);
    return () => clearInterval(id);
  }, [running]);
  return <span className={`tag${running ? ' low' : ''}`}>{running ? '● ' : ''}Time {duration(since + extra)}</span>;
};

const TaskCard = ({ task, members, onUpdate, onDelete, onTimer }) => {
  const [editing, setEditing] = useState(false);
  const done = task.status === 'completed';
  const due = task.scheduledTime ? new Date(task.scheduledTime) : null;
  const overdue = !done && due && due < new Date();

  if (editing) {
    return (
      <li className="task panel">
        <TaskForm
          task={task}
          members={members}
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
          {task.assigneeName && <span className="tag">{task.isOwner ? `For ${task.assigneeName}` : `From ${task.ownerName}`}</span>}
          <Elapsed key={`${task.timeSpent}-${task.running}`} since={task.timeSpent} running={task.running} />
          {due && <span className={`tag${overdue ? ' high' : ''}`}>{overdue ? 'Overdue · ' : 'Due '}{due.toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}</span>}
        </div>
      </div>
      <div className="actions">
        {task.canTrack && !done && (
          <button className="btn" onClick={() => onTimer(task.id, !task.running)}>{task.running ? 'Stop' : 'Start'}</button>
        )}
        {task.isOwner && (
          <>
            <button className="btn ghost" onClick={() => setEditing(true)}>Edit</button>
            <button className="btn danger" onClick={() => window.confirm(`Delete "${task.title}"?`) && onDelete(task.id)}>Delete</button>
          </>
        )}
      </div>
    </li>
  );
};

export default TaskCard;
