import { BrowserRouter as Router, Routes, Route, Navigate, Link } from 'react-router-dom';
import AuthProvider from './AuthProvider';
import { useAuth } from './auth';
import Navbar from './components/Navbar';
import Notifier from './components/Notifier';
import Home from './pages/home';
import Login from './pages/Login';
import Register from './pages/Register';
import Team from './pages/Team';
import Meetings from './pages/Meetings';
import Invite from './pages/Invite';
import Huddle from './pages/Huddle';
import Guide from './pages/Guide';
import Dashboard from './pages/Dashboard';

const Private = ({ children }) => (useAuth().token ? children : <Navigate to="/login" replace />);
// After login, go back to a pending invite if there is one.
const GuestOnly = ({ children }) =>
  useAuth().token ? <Navigate to={sessionStorage.getItem('next') || '/'} replace /> : children;

const SignedInNotifier = () => (useAuth().token ? <Notifier /> : null);

const NotFound = () => (
  <div className="panel narrow center">
    <h1>Page not found</h1>
    <Link to="/">Back to home</Link>
  </div>
);

function App() {
  return (
    <Router>
      <AuthProvider>
        <Navbar />
        <SignedInNotifier />
        <main className="page">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/login" element={<GuestOnly><Login /></GuestOnly>} />
            <Route path="/register" element={<GuestOnly><Register /></GuestOnly>} />
            <Route path="/team" element={<Private><Team /></Private>} />
            <Route path="/meetings" element={<Private><Meetings /></Private>} />
            <Route path="/huddle/:id" element={<Private><Huddle /></Private>} />
            <Route path="/guide" element={<Guide />} />
            <Route path="/invite/:token" element={<Invite />} />
            <Route path="/dashboard" element={<Private><Dashboard /></Private>} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </main>
      </AuthProvider>
    </Router>
  );
}

export default App;
