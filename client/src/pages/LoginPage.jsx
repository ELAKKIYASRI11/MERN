import { LogIn } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function LoginPage() {
  const { login } = useAuth();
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
      const user = await login({ email, password });
      navigate(user.role === 'faculty' ? '/faculty' : '/student');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (role) => {
    if (role === 'student') {
      setEmail('elakkiya@student.edu');
      setPassword('Password@123');
    } else {
      setEmail('ananya.krishnan@university.edu');
      setPassword('Password@123');
    }
    setError('');
  };

  return (
    <div className="auth-wrapper">
      <div className="auth-card">
        <h2 style={{ margin: '0 0 6px' }}>Welcome Back</h2>
        <p style={{ margin: '0 0 18px', color: 'var(--text-muted)', fontSize: '0.92rem' }}>
          Sign in to your Student or Faculty account
        </p>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label" htmlFor="login-email">
              Email Address
            </label>
            <input
              id="login-email"
              type="email"
              className="input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@university.edu"
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="login-password">
              Password
            </label>
            <input
              id="login-password"
              type="password"
              className="input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              required
            />
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            style={{ width: '100%', marginTop: 4 }}
            disabled={submitting}
          >
            <LogIn size={16} />
            {submitting ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <div
          style={{
            marginTop: 18,
            paddingTop: 14,
            borderTop: '1px solid var(--border)',
            fontSize: '0.84rem'
          }}
        >
          <div style={{ color: 'var(--text-muted)', marginBottom: 8, fontWeight: 600 }}>
            Quick Fill (Seeded Demo Accounts):
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => fillDemo('student')}
            >
              Demo Student
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => fillDemo('faculty')}
            >
              Demo Faculty
            </button>
          </div>
        </div>

        <p style={{ margin: '18px 0 0', fontSize: '0.88rem', color: 'var(--text-muted)' }}>
          New here?{' '}
          <Link to="/register" style={{ color: 'var(--primary)', fontWeight: 600 }}>
            Create an account
          </Link>
          {' · '}
          <Link to="/admin/login" style={{ color: 'var(--text)', fontWeight: 600 }}>
            Admin Login
          </Link>
        </p>
      </div>
    </div>
  );
}
