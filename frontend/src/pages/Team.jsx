import { useCallback, useEffect, useState } from 'react';
import api, { errorMessage } from '../api';
import ShareLinks from '../components/ShareLinks';
import { duration } from '../format';

const Team = () => {
  const [members, setMembers] = useState([]);
  const [form, setForm] = useState({ name: '', email: '' });
  const [invite, setInvite] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => api.get('/team')
    .then((res) => setMembers(res.data))
    .catch((err) => setError(errorMessage(err, 'Could not load your team')))
    .finally(() => setLoading(false)), []);

  useEffect(() => { load(); }, [load]);

  const run = async (request) => {
    try {
      setError('');
      await request();
      await load();
    } catch (err) {
      setError(errorMessage(err, 'Something went wrong'));
    }
  };

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const add = (e) => {
    e.preventDefault();
    run(async () => {
      const { data } = await api.post('/team', form);
      setInvite({ ...data, ...form });
      setForm({ name: '', email: '' });
    });
  };

  return (
    <>
      <h1>Team</h1>
      <form className="panel row" onSubmit={add}>
        <label className="grow">Name<input name="name" maxLength={50} required value={form.name} onChange={change} /></label>
        <label className="grow">Email<input type="email" name="email" required value={form.email} onChange={change} /></label>
        <button className="btn">Invite member</button>
      </form>

      {invite && (
        <div className="panel stack">
          <p className="success">
            {invite.emailed ? `Invite emailed to ${invite.email}.` : `${invite.name} added. Send them this link (valid for 7 days):`}
          </p>
          <ShareLinks link={invite.link} to={invite.email} subject="Join my TaskMaster team" message={`Hi ${invite.name}, join my team with this link:`} />
        </div>
      )}
      {error && <p role="alert" className="error">{error}</p>}

      {loading ? <p className="muted center">Loading…</p> : members.length === 0 && (
        <p className="muted center">No team members yet. Invite your first one above.</p>
      )}

      <ul className="task-list">
        {members.map((m) => (
          <li key={m.id} className="panel stack">
            <div className="row">
              <div>
                <h3>{m.name}</h3>
                <span className="muted">{m.email}</span>
              </div>
              <span className={`tag ${m.joined ? 'low' : 'medium'}`}>{m.joined ? 'Joined' : 'Invite pending'}</span>
              <div className="actions">
                {!m.joined && (
                  <button className="btn ghost" onClick={() => run(async () => {
                    const { data } = await api.post(`/team/${m.id}/invite`);
                    setInvite({ ...data, name: m.name, email: m.email });
                  })}>New invite link</button>
                )}
                <button className="btn danger" onClick={() => window.confirm(`Remove ${m.name} from your team?`) && run(() => api.delete(`/team/${m.id}`))}>Remove</button>
              </div>
            </div>
            {m.joined && (
              <>
                <dl className="metrics">
                  <div><dt>Tasks done</dt><dd>{m.tasksCompleted} / {m.tasksAssigned}</dd></div>
                  <div><dt>Time tracked</dt><dd>{duration(m.timeSpent)}</dd></div>
                  <div><dt>Meetings attended</dt><dd>{m.meetingsAttended} / {m.meetingsInvited}</dd></div>
                </dl>
                {m.tasks.length > 0 && (
                  <details>
                    <summary>Time per task</summary>
                    <table>
                      <thead><tr><th>Task</th><th>Status</th><th>Time</th></tr></thead>
                      <tbody>
                        {m.tasks.map((t) => <tr key={t.id}><td>{t.title}</td><td>{t.status}</td><td>{duration(t.timeSpent)}</td></tr>)}
                      </tbody>
                    </table>
                  </details>
                )}
              </>
            )}
          </li>
        ))}
      </ul>
    </>
  );
};

export default Team;
