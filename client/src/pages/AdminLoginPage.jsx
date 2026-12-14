import { ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function AdminLoginPage() {
  const { adminLogin } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await adminLogin({ email, password });
      navigate('/admin');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemoAdmin = () => {
    setEmail('admin@university.edu');
    setPassword('Admin@123');
    setError('');
  };

  return (
    <div className="auth-wrapper">
      <div className="auth-card" style={{ borderTop: '4px solid var(--danger)' }}>
        <span className="badge badge-escalated" style={{ marginBottom: 10 }}>
          <ShieldCheck size={14} />
          Restricted Portal
        </span>
        <h2 style={{ margin: '0 0 6px' }}>Administrator Sign In</h2>
        <p style={{ margin: '0 0 18px', color: 'var(--text-muted)', fontSize: '0.92rem' }}>
          Access system-wide analytics, faculty metrics, and 48-hour escalations.
        </p>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label" htmlFor="admin-email">
              Administrator Email
            </label>
            <input
              id="admin-email"
              type="email"
              className="input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@university.edu"
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="admin-password">
              Password
            </label>
            <input
              id="admin-password"
              type="password"
              className="input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter admin password"
              required
            />
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            style={{ width: '100%', marginTop: 4 }}
            disabled={submitting}
          >
            <ShieldCheck size={16} />
            {submitting ? 'Verifying...' : 'Sign In to Admin Dashboard'}
          </button>
        </form>

        <div
          style={{
            marginTop: 18,
            paddingTop: 14,
            borderTop: '1px solid var(--border)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 8,
            flexWrap: 'wrap'
          }}
        >
          <button type="button" className="btn btn-secondary btn-sm" onClick={fillDemoAdmin}>
            Fill Demo Admin
          </button>
          <Link to="/login" style={{ fontSize: '0.86rem', color: 'var(--primary)', fontWeight: 600 }}>
            Back to Student/Faculty Login
          </Link>
        </div>
      </div>
    </div>
  );
}
