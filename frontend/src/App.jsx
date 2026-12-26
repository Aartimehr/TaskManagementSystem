import { BrowserRouter as Router, Routes, Route, Navigate, Link } from 'react-router-dom';
import AuthProvider from './AuthProvider';
import { useAuth } from './auth';
import Navbar from './components/Navbar';
import Home from './pages/home';
import Login from './pages/Login';
import Register from './pages/Register';
import Contact from './pages/Contact';
import Dashboard from './pages/Dashboard';

const Private = ({ children }) => (useAuth().token ? children : <Navigate to="/login" replace />);
const GuestOnly = ({ children }) => (useAuth().token ? <Navigate to="/dashboard" replace /> : children);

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
        <main className="page">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/login" element={<GuestOnly><Login /></GuestOnly>} />
            <Route path="/register" element={<GuestOnly><Register /></GuestOnly>} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/dashboard" element={<Private><Dashboard /></Private>} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </main>
      </AuthProvider>
    </Router>
  );
}

export default App;
