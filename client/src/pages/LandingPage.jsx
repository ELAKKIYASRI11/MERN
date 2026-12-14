import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  GraduationCap,
  ShieldCheck,
  Star,
  UserCheck
} from 'lucide-react';
import { Link, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function LandingPage() {
  const { isAuthenticated, user } = useAuth();

  if (isAuthenticated && user) {
    const dest = user.role === 'faculty' ? '/faculty' : user.role === 'admin' ? '/admin' : '/student';
    return <Navigate to={dest} replace />;
  }

  return (
    <div>
      <section className="hero">
        <div className="container">
          <span className="badge badge-primary">Academic Scheduling &amp; Escalation Platform</span>
          <h1 className="hero-title">
            Streamlined Student–Faculty
            <br />
            Appointment Booking Portal
          </h1>
          <p
            style={{
              maxWidth: 660,
              fontSize: '1.05rem',
              color: 'var(--text-muted)',
              marginBottom: 26
            }}
          >
            Eliminate office-door queues and scattered messages. Students discover faculty
            availability in real time, faculty manage schedules without conflicts, and
            administrators monitor service quality with automated 48-hour escalation checks.
          </p>

          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            <Link to="/register" className="btn btn-primary">
              Get Started
              <ArrowRight size={16} />
            </Link>
            <Link to="/login" className="btn btn-secondary">
              Student / Faculty Login
            </Link>
            <Link to="/admin/login" className="btn btn-ghost">
              <ShieldCheck size={16} />
              Admin Portal
            </Link>
          </div>
        </div>
      </section>

      <section className="container" style={{ padding: '44px 20px 64px' }}>
        <div className="grid-3" style={{ marginBottom: 28 }}>
          <div className="card">
            <div className="badge badge-primary" style={{ marginBottom: 12 }}>
              <GraduationCap size={14} />
              Student Workflow
            </div>
            <h3 style={{ margin: '0 0 8px' }}>Book &amp; Track Requests</h3>
            <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.92rem' }}>
              Search faculty by name or department, inspect real-time open slots, submit your
              meeting purpose, track approvals, and rate completed sessions from 1 to 5 stars.
            </p>
          </div>

          <div className="card">
            <div className="badge badge-accepted" style={{ marginBottom: 12 }}>
              <UserCheck size={14} />
              Faculty Workflow
            </div>
            <h3 style={{ margin: '0 0 8px' }}>Manage Slots &amp; Decisions</h3>
            <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.92rem' }}>
              Publish single or split 30-minute availability slots, accept or reject incoming
              requests (rejected slots reopen automatically), mark completions, and track ratings.
            </p>
          </div>

          <div className="card">
            <div className="badge badge-escalated" style={{ marginBottom: 12 }}>
              <ShieldCheck size={14} />
              Admin Oversight
            </div>
            <h3 style={{ margin: '0 0 8px' }}>48-Hour Escalation Monitor</h3>
            <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.92rem' }}>
              View system-wide appointment analytics, faculty volume and rating leaderboards, and
              automatically flag requests pending beyond 48 hours—plus manual Check Now scans.
            </p>
          </div>
        </div>

        <div className="card" style={{ background: 'var(--surface-subtle)' }}>
          <div className="grid-3">
            <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
              <CalendarClock size={22} color="#4f46e5" style={{ flexShrink: 0, marginTop: 2 }} />
              <div>
                <strong style={{ display: 'block' }}>Zero Double-Booking</strong>
                <span style={{ fontSize: '0.86rem', color: 'var(--text-muted)' }}>
                  Atomic MongoDB slot locking prevents concurrent slot or student schedule conflicts.
                </span>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
              <AlertTriangle size={22} color="#dc2626" style={{ flexShrink: 0, marginTop: 2 }} />
              <div>
                <strong style={{ display: 'block' }}>Automated 48h Escalations</strong>
                <span style={{ fontSize: '0.86rem', color: 'var(--text-muted)' }}>
                  Hourly background cron job + instant Admin Check Now ensures no request goes stale.
                </span>
              </div>
            </div>
            <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
              <Star size={22} color="#d97706" style={{ flexShrink: 0, marginTop: 2 }} />
              <div>
                <strong style={{ display: 'block' }}>Live Rating Aggregation</strong>
                <span style={{ fontSize: '0.86rem', color: 'var(--text-muted)' }}>
                  Completed session feedback automatically updates faculty average ratings.
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
