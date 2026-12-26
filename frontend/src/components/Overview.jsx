import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth';
import api, { errorMessage } from '../api';
import { loadAgenda } from '../agenda';
import { dateTime } from '../format';
import Calendar from './Calendar';

const WEEK = 7 * 24 * 60 * 60 * 1000;
const time = (date) => date.toLocaleTimeString([], { timeStyle: 'short' });

/** The signed-in home page: reminders, calendar and pending tasks. */
const Overview = () => {
  const { username } = useAuth();
  const [data, setData] = useState({ tasks: [], items: [] });
  const [selected, setSelected] = useState(() => new Date());
  const [reminder, setReminder] = useState({ title: '', time: '09:00' });
  const [permission, setPermission] = useState(() => ('Notification' in window ? Notification.permission : 'unsupported'));
  const [now, setNow] = useState(() => Date.now());
  const [error, setError] = useState('');

  const load = useCallback(() => loadAgenda()
    .then((result) => { setData(result); setNow(Date.now()); })
    .catch((err) => setError(errorMessage(err, 'Could not load your overview'))), []);

  useEffect(() => {
    load();
    const id = setInterval(load, 60000);
    return () => clearInterval(id);
  }, [load]);

  const run = async (request) => {
    try {
      setError('');
      await request();
      await load();
      return true;
    } catch (err) {
      setError(errorMessage(err, 'Something went wrong'));
      return false;
    }
  };

  const addReminder = async (e) => {
    e.preventDefault();
    const [hours, minutes] = reminder.time.split(':').map(Number);
    const at = new Date(selected);
    at.setHours(hours, minutes, 0, 0);
    if (await run(() => api.post('/tasks', { title: reminder.title, scheduledTime: at.toISOString() }))) {
      setReminder({ ...reminder, title: '' });
    }
  };

  const reminders = data.items.filter((i) =>
    (i.type === 'task' && i.at < now) || (i.at >= now && i.at - now <= WEEK));
  const onDay = data.items.filter((i) => i.at.toDateString() === selected.toDateString());
  const pending = data.tasks.filter((t) => t.status === 'pending');

  return (
    <>
      <h1>Hi, {username}</h1>
      {error && <p role="alert" className="error">{error}</p>}
      <div className="overview">
        <div className="stack">
          <Calendar items={data.items} selected={selected} onSelect={setSelected} />
          <section className="panel stack">
            <h3>{selected.toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long' })}</h3>
            {onDay.length === 0 && <span className="muted">Nothing scheduled.</span>}
            {onDay.map((i) => (
              <div key={i.key}><span className={`dot ${i.type}`} /> {time(i.at)} · {i.title}</div>
            ))}
            <form className="row" onSubmit={addReminder}>
              <input className="grow" aria-label="Reminder" placeholder="Add a reminder for this day" maxLength={255} required
                value={reminder.title} onChange={(e) => setReminder({ ...reminder, title: e.target.value })} />
              <input className="time" type="time" aria-label="Reminder time" required
                value={reminder.time} onChange={(e) => setReminder({ ...reminder, time: e.target.value })} />
              <button className="btn">Add</button>
            </form>
          </section>
        </div>

        <div className="stack">
          <section className="panel stack">
            <h3>Reminders</h3>
            {reminders.length === 0 && <span className="muted">Nothing overdue or due this week.</span>}
            {reminders.map((i) => (
              <div key={i.key}>
                <strong>{i.title}</strong>
                <div className={i.at < now ? 'error small' : 'muted small'}>
                  {i.at < now ? 'Overdue · ' : i.type === 'meeting' ? 'Meeting · ' : 'Due '}{dateTime(i.at)}
                </div>
              </div>
            ))}
            {permission === 'default' && (
              <button className="btn ghost" onClick={() => Notification.requestPermission().then(setPermission)}>
                Turn on notifications
              </button>
            )}
            {permission === 'granted' && <span className="muted small">You will be notified 15 minutes ahead while the app is open.</span>}
          </section>

          <section className="panel stack">
            <div className="row">
              <h3>Tasks ({pending.length})</h3>
              <Link className="actions" to="/dashboard">Manage all</Link>
            </div>
            {pending.length === 0 && <span className="muted">No pending tasks.</span>}
            {pending.map((t) => (
              <label key={t.id} className="check">
                <input type="checkbox" checked={false} onChange={() => run(() => api.put(`/tasks/${t.id}`, { status: 'completed' }))} />
                {t.title}
              </label>
            ))}
          </section>
        </div>
      </div>
    </>
  );
};

export default Overview;
