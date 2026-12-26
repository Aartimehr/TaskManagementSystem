import { useEffect, useState } from 'react';
import api, { errorMessage } from '../api';
import TaskForm from '../components/TaskForm';
import TaskCard from '../components/TaskCard';

const rank = { high: 0, medium: 1, low: 2 };
const dueTime = (task) => (task.scheduledTime ? Date.parse(task.scheduledTime) : Infinity);

const sorters = {
  newest: (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt),
  due: (a, b) => (dueTime(a) === dueTime(b) ? 0 : dueTime(a) - dueTime(b)),
  priority: (a, b) => rank[a.priority] - rank[b.priority],
};

const Dashboard = () => {
  const [tasks, setTasks] = useState([]);
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('newest');

  useEffect(() => {
    api.get('/team').then((res) => setMembers(res.data.filter((m) => m.joined))).catch(() => {});
    api.get('/tasks')
      .then((res) => setTasks(res.data))
      .catch((err) => setError(errorMessage(err, 'Could not load tasks')))
      .finally(() => setLoading(false));
  }, []);

  // Runs a request and reports whether it worked, so forms know when to reset.
  const run = async (request, fallback) => {
    try {
      setError('');
      await request();
      return true;
    } catch (err) {
      setError(errorMessage(err, fallback));
      return false;
    }
  };

  const addTask = (values) => run(async () => {
    const { data } = await api.post('/tasks', values);
    setTasks((prev) => [data, ...prev]);
  }, 'Could not add the task');

  const updateTask = (id, changes) => run(async () => {
    const { data } = await api.put(`/tasks/${id}`, changes);
    setTasks((prev) => prev.map((t) => (t.id === id ? data : t)));
  }, 'Could not update the task');

  const deleteTask = (id) => run(async () => {
    await api.delete(`/tasks/${id}`);
    setTasks((prev) => prev.filter((t) => t.id !== id));
  }, 'Could not delete the task');

  // Starting one timer stops any other, so reload the whole list.
  const setTimer = (id, running) => run(async () => {
    await api.post(`/tasks/${id}/timer`, { running });
    setTasks((await api.get('/tasks')).data);
  }, 'Could not update the timer');

  const completed = tasks.filter((t) => t.status === 'completed').length;
  const progress = tasks.length ? Math.round((completed / tasks.length) * 100) : 0;
  const query = search.trim().toLowerCase();
  const visible = tasks
    .filter((t) => filter === 'all' || t.status === filter)
    .filter((t) => `${t.title} ${t.description ?? ''}`.toLowerCase().includes(query))
    .sort(sorters[sort]);

  return (
    <>
      <h1>Your tasks</h1>
      <div className="stats">
        <div className="panel">Total<strong>{tasks.length}</strong></div>
        <div className="panel">Pending<strong>{tasks.length - completed}</strong></div>
        <div className="panel">Completed<strong>{completed}</strong></div>
        <div className="panel">Progress<strong>{progress}%</strong><progress value={progress} max={100} aria-label="Tasks completed" /></div>
      </div>

      <section className="panel">
        <TaskForm members={members} onSave={addTask} />
      </section>

      {error && <p role="alert" className="error">{error}</p>}

      <div className="toolbar">
        <div className="tabs">
          {['all', 'pending', 'completed'].map((name) => (
            <button key={name} className={filter === name ? 'active' : ''} aria-pressed={filter === name} onClick={() => setFilter(name)}>{name}</button>
          ))}
        </div>
        <input type="search" aria-label="Search tasks" placeholder="Search tasks" value={search} onChange={(e) => setSearch(e.target.value)} />
        <select aria-label="Sort by" value={sort} onChange={(e) => setSort(e.target.value)}>
          <option value="newest">Newest first</option>
          <option value="due">Due date</option>
          <option value="priority">Priority</option>
        </select>
      </div>

      {loading ? (
        <p className="muted center">Loading tasks…</p>
      ) : visible.length === 0 ? (
        <p className="muted center">{tasks.length ? 'No tasks match.' : 'No tasks yet. Add your first one above.'}</p>
      ) : (
        <ul className="task-list">
          {visible.map((task) => (
            <TaskCard key={task.id} task={task} members={members} onUpdate={updateTask} onDelete={deleteTask} onTimer={setTimer} />
          ))}
        </ul>
      )}
    </>
  );
};

export default Dashboard;
