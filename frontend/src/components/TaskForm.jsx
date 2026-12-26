import { useState } from 'react';

// Converts a stored UTC time to the local format a datetime-local input expects.
const toInput = (value) => {
  if (!value) return '';
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};

/** Used both to add a task and to edit an existing one. */
const TaskForm = ({ task, members = [], onSave, onCancel }) => {
  const initial = {
    title: task?.title ?? '',
    description: task?.description ?? '',
    priority: task?.priority ?? 'medium',
    scheduledTime: toInput(task?.scheduledTime),
    assigneeId: task?.assigneeId ?? '',
  };
  const [form, setForm] = useState(initial);
  const [saving, setSaving] = useState(false);

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true);
    const saved = await onSave({
      ...form,
      assigneeId: Number(form.assigneeId) || null,
      scheduledTime: form.scheduledTime ? new Date(form.scheduledTime).toISOString() : null,
    });
    setSaving(false);
    if (saved && !task) setForm(initial);
  };

  return (
    <form className="task-form" onSubmit={submit}>
      <input name="title" aria-label="Title" placeholder="What needs to be done?" maxLength={255} required value={form.title} onChange={change} />
      <textarea name="description" aria-label="Description" placeholder="Details (optional)" rows={2} maxLength={2000} value={form.description} onChange={change} />
      <div className="row">
        <label>
          Due
          <input type="datetime-local" name="scheduledTime" value={form.scheduledTime} onChange={change} />
        </label>
        <label>
          Priority
          <select name="priority" value={form.priority} onChange={change}>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
          </select>
        </label>
        {members.length > 0 && (
          <label>
            Assign to
            <select name="assigneeId" value={form.assigneeId} onChange={change}>
              <option value="">Me</option>
              {members.map((m) => <option key={m.id} value={m.userId}>{m.name}</option>)}
            </select>
          </label>
        )}
        <div className="actions">
          {onCancel && <button type="button" className="btn ghost" onClick={onCancel}>Cancel</button>}
          <button type="submit" className="btn" disabled={saving}>
            {saving ? 'Saving…' : task ? 'Save changes' : 'Add task'}
          </button>
        </div>
      </div>
    </form>
  );
};

export default TaskForm;
