import api from './api';

/** Tasks and meetings as dated items, for the calendar and reminders. */
export async function loadAgenda() {
  const [tasks, meetings] = await Promise.all([api.get('/tasks'), api.get('/meetings')]);
  const items = [
    ...tasks.data
      .filter((t) => t.scheduledTime && t.status === 'pending')
      .map((t) => ({ key: `task-${t.id}`, type: 'task', title: t.title, at: new Date(t.scheduledTime) })),
    ...meetings.data.map((m) => ({ key: `meeting-${m.id}`, type: 'meeting', title: m.title, at: new Date(m.startsAt) })),
  ].sort((a, b) => a.at - b.at);
  return { tasks: tasks.data, meetings: meetings.data, items };
}
