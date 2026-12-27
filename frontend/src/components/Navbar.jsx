import { Link, NavLink } from 'react-router-dom';
import { useAuth } from '../auth';

const Navbar = () => {
  const { token, username, logout } = useAuth();

  return (
    <nav className="navbar">
      <Link to="/" className="logo">✓ TaskMaster</Link>
      <div className="nav-links">
        <NavLink to="/" end>Home</NavLink>
        {token && (
          <>
            <NavLink to="/dashboard">Dashboard</NavLink>
            <NavLink to="/team">Team</NavLink>
            <NavLink to="/meetings">Meetings</NavLink>
          </>
        )}
        <NavLink to="/guide">Guide</NavLink>
        {token ? (
          <>
            <span className="muted">Hi, {username}</span>
            <button className="btn ghost" onClick={logout}>Logout</button>
          </>
        ) : (
          <>
            <NavLink to="/login">Login</NavLink>
            <Link to="/register" className="btn">Sign up</Link>
          </>
        )}
      </div>
    </nav>
  );
};

export default Navbar;
