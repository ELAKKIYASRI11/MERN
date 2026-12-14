import { UserPlus } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

const COMMON_DEPARTMENTS = [
  'Computer Science',
  'Electronics & Communication',
  'Mechanical Engineering',
  'Information Technology',
  'Mathematics',
  'Physics'
];

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [role, setRole] = useState('student');
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    department: 'Computer Science',
    studentId: '',
    designation: 'Assistant Professor',
    officeRoom: '',
    bio: ''
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const updateField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const user = await register({ ...form, role });
      navigate(user.role === 'faculty' ? '/faculty' : '/student');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-wrapper">
      <div className="auth-card" style={{ maxWidth: 520 }}>
        <h2 style={{ margin: '0 0 6px' }}>Create Account</h2>
        <p style={{ margin: '0 0 18px', color: 'var(--text-muted)', fontSize: '0.92rem' }}>
          Register as a Student or Faculty Member
        </p>

        <div className="filter-pills" style={{ marginBottom: 18 }}>
          <button
            type="button"
            className={`pill ${role === 'student' ? 'active' : ''}`}
            onClick={() => setRole('student')}
          >
            Student Account
          </button>
          <button
            type="button"
            className={`pill ${role === 'faculty' ? 'active' : ''}`}
            onClick={() => setRole('faculty')}
          >
            Faculty Account
          </button>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="grid-2">
            <div className="form-group">
              <label className="form-label" htmlFor="reg-name">
                Full Name
              </label>
              <input
                id="reg-name"
                type="text"
                className="input"
                value={form.name}
                onChange={(e) => updateField('name', e.target.value)}
                placeholder={role === 'faculty' ? 'Dr. Arun Kumar' : 'Elakkiyasri S'}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="reg-dept">
                Department
              </label>
              <select
                id="reg-dept"
                className="select"
                value={form.department}
                onChange={(e) => updateField('department', e.target.value)}
              >
                {COMMON_DEPARTMENTS.map((dept) => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="reg-email">
              Email Address
            </label>
            <input
              id="reg-email"
              type="email"
              className="input"
              value={form.email}
              onChange={(e) => updateField('email', e.target.value)}
              placeholder={role === 'faculty' ? 'name@university.edu' : 'name@student.edu'}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="reg-password">
              Password (min 6 characters)
            </label>
            <input
              id="reg-password"
              type="password"
              className="input"
              value={form.password}
              onChange={(e) => updateField('password', e.target.value)}
              minLength={6}
              required
            />
          </div>

          {role === 'student' ? (
            <div className="form-group">
              <label className="form-label" htmlFor="reg-student-id">
                Student Roll / Registration ID (optional)
              </label>
              <input
                id="reg-student-id"
                type="text"
                className="input"
                value={form.studentId}
                onChange={(e) => updateField('studentId', e.target.value)}
                placeholder="e.g. CS2023042"
              />
            </div>
          ) : (
            <>
              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label" htmlFor="reg-designation">
                    Designation
                  </label>
                  <input
                    id="reg-designation"
                    type="text"
                    className="input"
                    value={form.designation}
                    onChange={(e) => updateField('designation', e.target.value)}
                    placeholder="Associate Professor"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="reg-room">
                    Office / Cabin
                  </label>
                  <input
                    id="reg-room"
                    type="text"
                    className="input"
                    value={form.officeRoom}
                    onChange={(e) => updateField('officeRoom', e.target.value)}
                    placeholder="CS Block - Room 304"
                  />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="reg-bio">
                  Research / Consultation Areas
                </label>
                <textarea
                  id="reg-bio"
                  className="textarea"
                  value={form.bio}
                  onChange={(e) => updateField('bio', e.target.value)}
                  placeholder="Project mentoring, academic doubts, career guidance..."
                />
              </div>
            </>
          )}

          <button
            type="submit"
            className="btn btn-primary"
            style={{ width: '100%' }}
            disabled={submitting}
          >
            <UserPlus size={16} />
            {submitting ? 'Creating Account...' : 'Create Account'}
          </button>
        </form>

        <p style={{ margin: '16px 0 0', fontSize: '0.88rem', color: 'var(--text-muted)' }}>
          Already registered?{' '}
          <Link to="/login" style={{ color: 'var(--primary)', fontWeight: 600 }}>
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
