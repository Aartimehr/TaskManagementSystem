import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../auth';
import { errorMessage } from '../api';

const Login = () => {
  const { login } = useAuth();
  const { state } = useLocation();
  const [form, setForm] = useState({ email: state?.email ?? '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await login(form.email, form.password); // the route then redirects to the dashboard
    } catch (err) {
      setError(errorMessage(err, 'Login failed'));
      setBusy(false);
    }
  };

  return (
    <form className="panel narrow" onSubmit={submit}>
      <h1>Welcome back</h1>
      {state?.registered && <p className="success">Account created. Log in to continue.</p>}
      {error && <p role="alert" className="error">{error}</p>}
      <label>Email<input type="email" name="email" autoComplete="email" required value={form.email} onChange={change} /></label>
      <label>Password<input type="password" name="password" autoComplete="current-password" required value={form.password} onChange={change} /></label>
      <button className="btn" disabled={busy}>{busy ? 'Logging in…' : 'Login'}</button>
      <p className="muted">No account? <Link to="/register">Sign up</Link></p>
    </form>
  );
};

export default Login;
