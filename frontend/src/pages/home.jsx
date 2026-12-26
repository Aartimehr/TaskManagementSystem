import { Link } from 'react-router-dom';
import { useAuth } from '../auth';
import Overview from '../components/Overview';

const features = [
  ['Priorities and due dates', 'Mark what matters and see what is overdue at a glance.'],
  ['Find anything fast', 'Search, filter and sort your list.'],
  ['Private to you', 'Accounts use hashed passwords and signed login tokens.'],
];

const Home = () => {
  const { token } = useAuth();

  if (token) return <Overview />;

  return (
    <>
      <section className="hero">
        <h1>Master your day with TaskMaster</h1>
        <p className="muted">A simple, focused way to plan your work and see it get done.</p>
        <Link to="/register" className="btn">Get started free</Link>
      </section>
      <section className="features">
        {features.map(([title, text]) => (
          <div className="panel" key={title}>
            <h3>{title}</h3>
            <p className="muted">{text}</p>
          </div>
        ))}
      </section>
    </>
  );
};

export default Home;
