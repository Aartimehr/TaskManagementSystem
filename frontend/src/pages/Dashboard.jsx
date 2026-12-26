import { useState, useEffect, useCallback } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import api from '../api';

const Dashboard = () => {
  const [tasks, setTasks] = useState([]);
  const [taskData, setTaskData] = useState({
    title: '',
    scheduledTime: '',
    description: '', 
  });

  const [error, setError] = useState('');
  const navigate = useNavigate();
  const token = localStorage.getItem('token');

  // An expired or invalid session sends the user back to login.
  const handleError = useCallback((err, message) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('token');
      navigate('/login');
      return;
    }
    setError(err.response?.data?.message || message);
  }, [navigate]);

  // 1. Fetch all tasks on component load
  useEffect(() => {
    if (!token) return;
    api.get('/tasks')
      .then((res) => setTasks(res.data))
      .catch((err) => handleError(err, 'Could not load tasks. Is the backend running?'));
  }, [token, handleError]);

  // 2. Add Task - Updates count instantly
  const handleAddTask = async (e) => {
    e.preventDefault();
    try {
      setError('');
      // The picker gives local time; send it as an absolute time.
      const res = await api.post('/tasks', {
        ...taskData,
        scheduledTime: taskData.scheduledTime ? new Date(taskData.scheduledTime).toISOString() : null,
      });
      
      // Update state manually so counts change immediately
      setTasks((prev) => [...prev, res.data]);
      
      // Reset form
      setTaskData({ title: '', scheduledTime: '', description: '' });
    } catch (err) {
      handleError(err, 'Could not add the task');
    }
  };

  // 3. Toggle Status (Pending <-> Completed)
  const toggleStatus = async (task) => {
    const newStatus = task.status === 'pending' ? 'completed' : 'pending';
    try {
      await api.put(`/tasks/${task.id}`, { status: newStatus });
      
      // Map through state to update the specific task status
      setTasks((prev) => prev.map(t => t.id === task.id ? { ...t, status: newStatus } : t));
    } catch (err) {
      handleError(err, 'Update failed');
    }
  };

  // 4. Delete Task
  const deleteTask = async (id) => {
    if (!window.confirm("Are you sure?")) return;
    try {
      await api.delete(`/tasks/${id}`);
      setTasks((prev) => prev.filter(t => t.id !== id));
    } catch (err) {
      handleError(err, 'Delete failed');
    }
  };

  // Derived State (Calculates counts automatically every render)
  const pendingTasks = tasks.filter(t => t.status === 'pending');
  const completedTasks = tasks.filter(t => t.status === 'completed');

  if (!token) return <Navigate to="/login" replace />;

  return (
    <div className="dashboard-container">
      <header className="dash-header">
        <h1>Task Management Dashboard</h1>
        <div className="stats-container">
          <div className="stat-box">Total: <span>{tasks.length}</span></div>
          <div className="stat-box pending">Pending: <span>{pendingTasks.length}</span></div>
          <div className="stat-box completed">Completed: <span>{completedTasks.length}</span></div>
        </div>
      </header>

      {error && <p role="alert" className="error">{error}</p>}

      {/* Task Entry Section */}
      <section className="entry-section">
        <form onSubmit={handleAddTask} className="task-form">
          <h3>Allot New Task</h3>
          <input 
            type="text" placeholder="Task Title" required 
            value={taskData.title} onChange={(e) => setTaskData({...taskData, title: e.target.value})}
          />
          <input 
            type="datetime-local" 
            value={taskData.scheduledTime} onChange={(e) => setTaskData({...taskData, scheduledTime: e.target.value})}
          />
          <textarea 
            placeholder="Pending Reason / Description" 
            value={taskData.description} onChange={(e) => setTaskData({...taskData, description: e.target.value})}
          />
          <button type="submit" className="add-btn">Add to List</button>
        </form>
      </section>

      <div className="task-columns">
        {/* PENDING LIST */}
        <div className="column">
          <h2 className="title-pending">⏳ Pending Tasks ({pendingTasks.length})</h2>
          <ul className="task-list">
            {pendingTasks.map(task => (
              <li key={task.id} className="task-card">
                <div className="task-info">
                  <strong>{task.title}</strong>
                  <p>{task.description}</p>
                  <small>Due: {task.scheduledTime ? new Date(task.scheduledTime).toLocaleString() : 'No time set'}</small>
                </div>
                <div className="task-actions">
                  <button onClick={() => toggleStatus(task)} className="done-btn">✔ Complete</button>
                  <button onClick={() => deleteTask(task.id)} className="del-btn">🗑</button>
                </div>
              </li>
            ))}
          </ul>
        </div>

        {/* COMPLETED LIST */}
        <div className="column">
          <h2 className="title-completed">✅ Completed Tasks ({completedTasks.length})</h2>
          <ul className="task-list">
            {completedTasks.map(task => (
              <li key={task.id} className="task-card task-done">
                <div className="task-info">
                  <del>{task.title}</del>
                  <p className="small-text">Finished Successfully</p>
                </div>
                <div className="task-actions">
                  <button onClick={() => toggleStatus(task)} className="undo-btn">↩ Undo</button>
                  <button onClick={() => deleteTask(task.id)} className="del-btn">🗑</button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;