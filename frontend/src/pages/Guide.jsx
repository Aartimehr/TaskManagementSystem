import { Link } from 'react-router-dom';
import { useAuth } from '../auth';

const sections = [
  {
    id: 'start',
    title: 'Getting started',
    steps: [
      'Sign up with a username, email and a password of at least 6 characters.',
      'Log in. You land on your home page.',
    ],
  },
  {
    id: 'home',
    title: 'Home',
    steps: [
      'The calendar marks days with tasks (purple) and meetings (amber). Click a day to see them.',
      'Add a reminder for the selected day. It is saved as a task with a due time.',
      'Reminders lists overdue tasks and what is due in the next 7 days.',
      'Turn on notifications to be alerted 15 minutes ahead while the app is open.',
    ],
  },
  {
    id: 'tasks',
    title: 'Tasks',
    steps: [
      'On the Dashboard, enter a title. Details, due date and priority are optional.',
      'Press Start to time your work and Stop when you pause. Only one timer runs at a time.',
      'Tick the box to complete a task, or use Edit and Delete on tasks you created.',
      'Use the tabs, search box and sort menu to find tasks.',
    ],
  },
  {
    id: 'team',
    title: 'Team',
    steps: [
      'Enter a name and email, then press Invite member.',
      'Send them the link shown (or check their inbox if the app emailed it). It works once and lasts 7 days.',
      'They sign up with the same email and press Accept invite.',
      'Choose them under Assign to when you add or edit a task. They can time and complete it.',
      'The Team page shows each person’s tasks done, time tracked and meetings attended.',
    ],
  },
  {
    id: 'meetings',
    title: 'Meetings and huddles',
    steps: [
      'Pick members, then press Start huddle now for a voice-only call. Allow microphone access.',
      'To schedule, add a title and time. Leave the link empty for a huddle, or paste a Meet, Zoom or Teams link.',
      'Members can join from 15 minutes before the start. Joining marks them as attended.',
      'The host can correct attendance afterwards.',
    ],
  },
  {
    id: 'help',
    title: 'If something goes wrong',
    steps: [
      '"Database unavailable": the server cannot reach its database. Try again later.',
      'Huddle is silent: check the microphone permission and that nobody is muted. Some office or mobile networks block calls.',
      'No Join button: the meeting is not open yet, or has ended.',
      'Logged out unexpectedly: sessions last 24 hours. Log in again.',
    ],
  },
];

const Guide = () => {
  const { token } = useAuth();

  return (
    <>
      <h1>How to use TaskMaster</h1>
      <p className="muted">Plan your work, share it with your team and keep track of time.</p>
      <nav className="contents" aria-label="Guide sections">
        {sections.map((s) => <a key={s.id} className="tag" href={`#${s.id}`}>{s.title}</a>)}
      </nav>
      {sections.map((s) => (
        <section key={s.id} id={s.id} className="panel">
          <h3>{s.title}</h3>
          <ol>
            {s.steps.map((step) => <li key={step}>{step}</li>)}
          </ol>
        </section>
      ))}
      <p className="center">
        <Link className="btn" to={token ? '/dashboard' : '/register'}>{token ? 'Go to dashboard' : 'Get started'}</Link>
      </p>
    </>
  );
};

export default Guide;
