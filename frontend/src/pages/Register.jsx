import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api, { errorMessage } from '../api';

const Register = () => {
  const [form, setForm] = useState({ username: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await api.post('/auth/register', form);
      navigate('/login', { state: { registered: true, email: form.email } });
    } catch (err) {
      setError(errorMessage(err, 'Registration failed'));
      setBusy(false);
    }
  };

  return (
    <form className="panel narrow" onSubmit={submit}>
      <h1>Create account</h1>
      {error && <p role="alert" className="error">{error}</p>}
      <label>Username<input name="username" autoComplete="username" maxLength={50} required value={form.username} onChange={change} /></label>
      <label>Email<input type="email" name="email" autoComplete="email" required value={form.email} onChange={change} /></label>
      <label>Password (at least 6 characters)<input type="password" name="password" autoComplete="new-password" minLength={6} required value={form.password} onChange={change} /></label>
      <button className="btn" disabled={busy}>{busy ? 'Creating…' : 'Sign up'}</button>
      <p className="muted">Already registered? <Link to="/login">Login</Link></p>
    </form>
  );
};

export default Register;
