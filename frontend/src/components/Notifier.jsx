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
        const { items } = await loadAgenda();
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
    const id = setInterval(check, 60000);
    return () => clearInterval(id);
  }, []);

  return null;
};

export default Notifier;
