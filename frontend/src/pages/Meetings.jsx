import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api, { errorMessage } from '../api';
import ShareLinks from '../components/ShareLinks';
import { dateTime } from '../format';

const empty = { title: '', startsAt: '', durationMinutes: 30, link: '', memberIds: [] };

const Meetings = () => {
  const [meetings, setMeetings] = useState([]);
  const [members, setMembers] = useState([]);
  const [form, setForm] = useState(empty);
  const [invite, setInvite] = useState(null);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const load = useCallback(() => api.get('/meetings')
    .then((res) => setMeetings(res.data))
    .catch((err) => setError(errorMessage(err, 'Could not load meetings'))), []);

  useEffect(() => {
    load();
    api.get('/team').then((res) => setMembers(res.data.filter((m) => m.joined))).catch(() => {});
    const timer = setInterval(load, 30000); // so the Join button appears on time
    return () => clearInterval(timer);
  }, [load]);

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
  const toggle = (id) => setForm({
    ...form,
    memberIds: form.memberIds.includes(id) ? form.memberIds.filter((x) => x !== id) : [...form.memberIds, id],
  });

  const create = (e) => {
    e.preventDefault();
    run(async () => {
      const { data } = await api.post('/meetings', { ...form, startsAt: new Date(form.startsAt).toISOString() });
      setInvite({ ...data, title: form.title, when: dateTime(form.startsAt) });
      setForm(empty);
    });
  };

  // Like a Slack huddle: starts now, voice only, no link needed.
  const startHuddle = () => run(async () => {
    const { data } = await api.post('/meetings', {
      title: form.title || 'Huddle',
      startsAt: new Date().toISOString(),
      durationMinutes: 240,
      memberIds: form.memberIds,
    });
    navigate(`/huddle/${data.id}`);
  });

  const join = (id) => {
    // Open the tab during the click so the browser does not block it.
    const tab = window.open('', '_blank');
    run(async () => {
      try {
        const { data } = await api.post(`/meetings/${id}/join`);
        if (tab) {
          tab.opener = null;
          tab.location = data.link;
        } else {
          window.location.assign(data.link);
        }
      } catch (err) {
        tab?.close();
        throw err;
      }
    });
  };

  return (
    <>
      <h1>Meetings</h1>
      {members.length === 0 ? (
        <p className="muted">To schedule a meeting, first invite people on the Team page and wait for them to join.</p>
      ) : (
        <form className="panel task-form" onSubmit={create}>
          <input name="title" aria-label="Meeting title" placeholder="Meeting title" maxLength={255} required value={form.title} onChange={change} />
          <input name="link" type="url" aria-label="Meeting link" placeholder="Google Meet, Zoom or Teams link (leave empty for a voice huddle)" value={form.link} onChange={change} />
          <div className="row">
            <label>Starts<input type="datetime-local" name="startsAt" required value={form.startsAt} onChange={change} /></label>
            <label>Minutes<input type="number" name="durationMinutes" min={5} max={480} required value={form.durationMinutes} onChange={change} /></label>
          </div>
          <fieldset className="row">
            <legend>Invite</legend>
            {members.map((m) => (
              <label key={m.id} className="check">
                <input type="checkbox" checked={form.memberIds.includes(m.userId)} onChange={() => toggle(m.userId)} />{m.name}
              </label>
            ))}
          </fieldset>
          <div className="actions">
            <button type="button" className="btn ghost" disabled={!form.memberIds.length} onClick={startHuddle}>🎧 Start huddle now</button>
            <button className="btn" disabled={!form.memberIds.length}>Schedule meeting</button>
          </div>
        </form>
      )}

      {invite && (
        <div className="panel stack">
          <p className="success">
            {invite.emailed ? 'Meeting scheduled and invites emailed.' : 'Meeting scheduled. It now shows on their Meetings page. You can also send them this link:'}
          </p>
          <ShareLinks link={invite.page} to={invite.emails.join(',')} subject={`Meeting invite: ${invite.title}`} message={`${invite.title} on ${invite.when}. Join from TaskMaster so your attendance is recorded:`} />
        </div>
      )}
      {error && <p role="alert" className="error">{error}</p>}
      {meetings.length === 0 && <p className="muted center">No meetings yet.</p>}

      <ul className="task-list">
        {meetings.map((m) => (
          <li key={m.id} className="panel stack">
            <div className="row">
              <div>
                <h3>{m.title}</h3>
                <span className="muted">{dateTime(m.startsAt)} · {m.durationMinutes} min{!m.isOwner && ` · hosted by ${m.host}`}</span>
              </div>
              <div className="actions">
                {m.isHuddle && m.live > 0 && <span className="tag low">● {m.live} in huddle</span>}
                {m.isHuddle && m.canJoin && <Link className="btn" to={`/huddle/${m.id}`}>Join huddle</Link>}
                {m.isOwner ? (
                  <>
                    {!m.isHuddle && <a className="btn ghost" href={m.link} target="_blank" rel="noopener noreferrer">Open</a>}
                    <button className="btn danger" onClick={() => window.confirm(`Delete "${m.title}"?`) && run(() => api.delete(`/meetings/${m.id}`))}>Delete</button>
                  </>
                ) : (
                  <>
                    {m.attended && <span className="tag low">Attended</span>}
                    {m.canJoin && !m.isHuddle && <button className="btn" onClick={() => join(m.id)}>Join</button>}
                    {!m.canJoin && !m.attended && <span className="tag">{m.started ? 'Missed' : 'Join opens 15 min before'}</span>}
                  </>
                )}
              </div>
            </div>
            {m.isOwner && (
              <fieldset className="row">
                <legend>Attendance</legend>
                {m.attendees.map((a) => (
                  <label key={a.userId} className="check">
                    <input type="checkbox" checked={a.attended} disabled={!m.started}
                      onChange={() => run(() => api.put(`/meetings/${m.id}/attendance/${a.userId}`, { attended: !a.attended }))} />
                    {a.name}
                  </label>
                ))}
              </fieldset>
            )}
          </li>
        ))}
      </ul>
    </>
  );
};

export default Meetings;
