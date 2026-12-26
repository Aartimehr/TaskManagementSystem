import { useEffect } from 'react';
import { loadAgenda } from '../agenda';

const SOON = 15 * 60 * 1000;

/** Shows a desktop notification 15 minutes before a task is due or a meeting starts, while the app is open. */
const Notifier = () => {
  useEffect(() => {
    if (!('Notification' in window)) return undefined;
    const check = async () => {
      if (Notification.permission !== 'granted') return;
      try {
        const { items, meetings } = await loadAgenda();
        // Tell people when someone else has started a huddle.
        meetings
          .filter((m) => !m.isOwner && m.isHuddle && m.live > 0 && m.canJoin && !m.attended)
          .forEach((m) => {
            if (sessionStorage.getItem(`huddle-${m.id}`)) return;
            sessionStorage.setItem(`huddle-${m.id}`, '1');
            new Notification(`${m.host} started a huddle`, { body: `${m.title} · open Meetings to join` });
          });
        const now = Date.now();
        items
          .filter((i) => i.at - now > 0 && i.at - now <= SOON)
          .forEach((i) => {
            const seen = `notified-${i.key}-${i.at.getTime()}`;
            if (sessionStorage.getItem(seen)) return;
            sessionStorage.setItem(seen, '1');
            new Notification(i.type === 'meeting' ? 'Meeting soon' : 'Task due soon', {
              body: `${i.title} at ${i.at.toLocaleTimeString([], { timeStyle: 'short' })}`,
            });
          });
      } catch {
        // Try again on the next check.
      }
    };
    check();
    const id = setInterval(check, 30000);
    return () => clearInterval(id);
  }, []);

  return null;
};

export default Notifier;
