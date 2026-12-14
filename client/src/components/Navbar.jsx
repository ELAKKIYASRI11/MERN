import { CalendarCheck2, LogOut, ShieldCheck } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();

  const dashboardPath =
    user?.role === 'faculty'
      ? '/faculty'
      : user?.role === 'admin'
        ? '/admin'
        : '/student';

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <Link to={isAuthenticated ? dashboardPath : '/'} className="brand">
          <span className="brand-icon">
            <CalendarCheck2 size={20} />
          </span>
          <span>Staff Appointment Portal</span>
        </Link>

        <nav className="nav-actions">
          {!isAuthenticated ? (
            <>
              <Link to="/login" className="btn btn-ghost btn-sm">
                Sign In
              </Link>
              <Link to="/register" className="btn btn-primary btn-sm">
                Register
              </Link>
              <Link to="/admin/login" className="btn btn-secondary btn-sm">
                <ShieldCheck size={15} />
                Admin
              </Link>
            </>
          ) : (
            <>
              <Link to={dashboardPath} className="btn btn-ghost btn-sm">
                Dashboard
              </Link>
              <span className="user-pill">
                <span>{user.name}</span>
                <span className="role-chip">{user.role}</span>
              </span>
              <button type="button" className="btn btn-secondary btn-sm" onClick={handleLogout}>
                <LogOut size={15} />
                Logout
              </button>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
