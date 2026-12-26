import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api, { errorMessage } from '../api';
import { useAuth } from '../auth';

const Invite = () => {
  const { token: inviteToken } = useParams();
  const { token, logout } = useAuth();
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  // Remember the invite so sign-up and login come back here. Only on request,
  // so logging out on this page does not send the next person back to it.
  const remember = () => sessionStorage.setItem('next', `/invite/${inviteToken}`);

  const accept = async () => {
    try {
      setError('');
      const { data } = await api.post('/team/accept', { token: inviteToken });
      sessionStorage.removeItem('next');
      setMessage(data.message);
    } catch (err) {
      setError(errorMessage(err, 'Could not accept the invite'));
    }
  };

  return (
    <div className="panel narrow center">
      <h1>Team invite</h1>
      {message ? (
        <>
          <p className="success">{message}</p>
          <Link className="btn" to="/dashboard">Go to dashboard</Link>
        </>
      ) : token ? (
        <>
          {error && <p role="alert" className="error">{error}</p>}
          <button className="btn" onClick={accept}>Accept invite</button>
          <button className="btn ghost" onClick={() => { remember(); logout(); }}>Use another account</button>
        </>
      ) : (
        <>
          <p>Sign up or log in with the email address that was invited.</p>
          <Link className="btn" to="/register" onClick={remember}>Sign up</Link>
          <Link className="btn ghost" to="/login" onClick={remember}>Login</Link>
        </>
      )}
    </div>
  );
};

export default Invite;
