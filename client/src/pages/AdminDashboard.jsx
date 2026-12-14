import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  ClipboardList,
  RefreshCw,
  Star,
  X
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../api/http.js';
import StarRating from '../components/StarRating.jsx';
import StatusBadge from '../components/StatusBadge.jsx';

function formatHoursPending(createdAt) {
  const hours = Math.floor((Date.now() - new Date(createdAt).getTime()) / (1000 * 60 * 60));
  return `${hours}h pending`;
}

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState('escalations');

  const [metrics, setMetrics] = useState(null);
  const [facultyStats, setFacultyStats] = useState([]);
  const [escalations, setEscalations] = useState([]);
  const [recentLogs, setRecentLogs] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [aptStatusFilter, setAptStatusFilter] = useState('All');

  const [loading, setLoading] = useState(true);
  const [checkingNow, setCheckingNow] = useState(false);

  // Resolve escalation modal
  const [resolveTarget, setResolveTarget] = useState(null);
  const [resolveAction, setResolveAction] = useState('resolve-only');
  const [resolutionNote, setResolutionNote] = useState('');
  const [resolving, setResolving] = useState(false);

  const [banner, setBanner] = useState(null);

  const loadDashboardData = useCallback(async () => {
    setLoading(true);
    try {
      const [overviewRes, facultyRes, escRes, aptRes] = await Promise.all([
        apiRequest('/admin/overview'),
        apiRequest('/admin/faculty-stats'),
        apiRequest('/admin/escalations?includeResolved=true'),
        apiRequest('/admin/appointments')
      ]);
      setMetrics(overviewRes.metrics);
      setFacultyStats(facultyRes.facultyStats);
      setEscalations(escRes.escalations);
      setRecentLogs(escRes.recentLogs || []);
      setAppointments(aptRes.appointments);
    } catch (err) {
      setBanner({ type: 'error', text: err.message });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboardData();
  }, [loadDashboardData]);

  const handleCheckNow = async () => {
    setCheckingNow(true);
    try {
      const res = await apiRequest('/admin/escalations/check', { method: 'POST' });
      setBanner({
        type: res.result.flaggedCount > 0 ? 'warning' : 'info',
        text: res.message
      });
      await loadDashboardData();
    } catch (err) {
      setBanner({ type: 'error', text: err.message });
    } finally {
      setCheckingNow(false);
    }
  };

  const handleResolveEscalation = async (e) => {
    e.preventDefault();
    if (!resolveTarget) return;
    setResolving(true);
    try {
      const res = await apiRequest(`/admin/escalations/${resolveTarget._id}/resolve`, {
        method: 'PATCH',
        body: {
          action: resolveAction,
          resolutionNote
        }
      });
      setBanner({ type: 'success', text: res.message });
      setResolveTarget(null);
      setResolutionNote('');
      await loadDashboardData();
    } catch (err) {
      setBanner({ type: 'error', text: err.message });
    } finally {
      setResolving(false);
    }
  };

  const filteredAppointments =
    aptStatusFilter === 'All'
      ? appointments
      : aptStatusFilter === 'Escalated'
        ? appointments.filter((a) => a.isEscalated)
        : appointments.filter((a) => a.status === aptStatusFilter);

  return (
    <div className="container page-shell">
      <div className="section-header">
        <div>
          <h1 className="page-title">Administrator Command Center</h1>
          <p className="page-subtitle">
            Monitor portal-wide bookings, faculty performance, and automated 48-hour escalations.
          </p>
        </div>

        <button
          type="button"
          className="btn btn-danger"
          onClick={handleCheckNow}
          disabled={checkingNow}
        >
          <RefreshCw size={16} className={checkingNow ? 'spin' : ''} />
          {checkingNow ? 'Scanning...' : 'Check Now (48h Escalations)'}
        </button>
      </div>

      {banner && (
        <div className={`alert alert-${banner.type}`} style={{ justifyContent: 'space-between' }}>
          <span>{banner.text}</span>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => setBanner(null)}
            style={{ padding: 2 }}
          >
            <X size={16} />
          </button>
        </div>
      )}

      {metrics && (
        <div className="grid-4" style={{ marginBottom: 22 }}>
          <div className="stat-card">
            <div className="stat-label">Total Appointments</div>
            <div className="stat-value">{metrics.totalAppointments}</div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: 4 }}>
              {metrics.Pending} Pending · {metrics.Accepted} Accepted · {metrics.Completed} Completed
            </div>
          </div>

          <div className={`stat-card ${metrics.escalatedOpenCount > 0 ? 'stat-card-alert' : ''}`}>
            <div className="stat-label">Open 48h Escalations</div>
            <div className="stat-value" style={{ color: metrics.escalatedOpenCount > 0 ? 'var(--danger)' : 'var(--text)' }}>
              <AlertTriangle size={22} color={metrics.escalatedOpenCount > 0 ? '#dc2626' : '#64748b'} />
              {metrics.escalatedOpenCount}
            </div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: 4 }}>
              {metrics.escalatedTotalCount} total flagged historically
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-label">Portal Avg Rating</div>
            <div className="stat-value">
              <Star size={22} color="#f59e0b" fill="#f59e0b" />
              {metrics.overallAverageRating > 0 ? metrics.overallAverageRating.toFixed(2) : 'N/A'}
            </div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: 4 }}>
              Across {metrics.totalRatingsSubmitted} student review(s)
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-label">Active Users</div>
            <div className="stat-value">
              {metrics.totalFaculty + metrics.totalStudents}
            </div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: 4 }}>
              {metrics.totalFaculty} Faculty · {metrics.totalStudents} Students
            </div>
          </div>
        </div>
      )}

      <div className="tabs">
        <button
          type="button"
          className={`tab-btn ${activeTab === 'escalations' ? 'active' : ''}`}
          onClick={() => setActiveTab('escalations')}
        >
          <AlertTriangle size={16} />
          48-Hour Escalations ({escalations.filter((e) => !e.escalationResolved).length} Open)
        </button>
        <button
          type="button"
          className={`tab-btn ${activeTab === 'faculty' ? 'active' : ''}`}
          onClick={() => setActiveTab('faculty')}
        >
          <BarChart3 size={16} />
          Faculty Analytics ({facultyStats.length})
        </button>
        <button
          type="button"
          className={`tab-btn ${activeTab === 'appointments' ? 'active' : ''}`}
          onClick={() => setActiveTab('appointments')}
        >
          <ClipboardList size={16} />
          All Appointments ({appointments.length})
        </button>
      </div>

      {loading && !metrics ? (
        <div className="card">Loading administrative metrics...</div>
      ) : (
        <>
          {activeTab === 'escalations' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
              <div className="alert alert-info" style={{ marginBottom: 0 }}>
                <span>
                  <strong>Automated 48-Hour Escalation Policy:</strong> An hourly background
                  scheduler scans for <code>Pending</code> requests older than 48 hours. Click{' '}
                  <strong>Check Now</strong> above to run an immediate manual scan.
                  {metrics?.lastEscalationCheck && (
                    <>
                      {' '}
                      Last check:{' '}
                      <strong>
                        {new Date(metrics.lastEscalationCheck.checkedAt).toLocaleString()}
                      </strong>{' '}
                      ({metrics.lastEscalationCheck.triggeredBy}, flagged{' '}
                      {metrics.lastEscalationCheck.flaggedCount}).
                    </>
                  )}
                </span>
              </div>

              {escalations.length === 0 ? (
                <div className="empty-state">
                  No appointments have been flagged for 48-hour escalation.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {escalations.map((item) => (
                    <div
                      key={item._id}
                      className="card"
                      style={{
                        borderLeft: `4px solid ${
                          item.escalationResolved ? 'var(--success)' : 'var(--danger)'
                        }`
                      }}
                    >
                      <div className="card-header">
                        <div>
                          <h3 style={{ margin: '0 0 4px', fontSize: '1.04rem' }}>
                            {item.student?.name} → {item.faculty?.name}
                          </h3>
                          <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                            Slot: {item.date} ({item.startTime} – {item.endTime}) ·{' '}
                            {formatHoursPending(item.createdAt)}
                          </div>
                        </div>

                        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                          <StatusBadge
                            status={item.status}
                            isEscalated={item.isEscalated}
                            escalationResolved={item.escalationResolved}
                          />
                          {item.escalationResolved && (
                            <span className="badge badge-completed">
                              <CheckCircle2 size={12} />
                              Escalation Resolved
                            </span>
                          )}
                        </div>
                      </div>

                      <p style={{ margin: '0 0 8px', fontSize: '0.9rem' }}>
                        <strong>Purpose:</strong> {item.purpose}
                      </p>

                      {item.adminResolutionNote && (
                        <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: 8 }}>
                          <strong>Resolution Note:</strong> {item.adminResolutionNote}
                        </div>
                      )}

                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          flexWrap: 'wrap',
                          gap: 10
                        }}
                      >
                        <span style={{ fontSize: '0.8rem', color: 'var(--text-light)' }}>
                          Flagged at:{' '}
                          {item.escalatedAt ? new Date(item.escalatedAt).toLocaleString() : 'N/A'}
                        </span>

                        {!item.escalationResolved && (
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() => {
                              setResolveTarget(item);
                              setResolveAction('resolve-only');
                              setResolutionNote('');
                            }}
                          >
                            Review &amp; Resolve
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {recentLogs.length > 0 && (
                <div className="card">
                  <h3 style={{ margin: '0 0 12px', fontSize: '1rem' }}>
                    Recent Escalation Scan History
                  </h3>
                  <div className="table-wrap">
                    <table>
                      <thead>
                        <tr>
                          <th>Timestamp</th>
                          <th>Trigger</th>
                          <th>Flagged Count</th>
                        </tr>
                      </thead>
                      <tbody>
                        {recentLogs.map((log) => (
                          <tr key={log._id}>
                            <td>{new Date(log.checkedAt).toLocaleString()}</td>
                            <td style={{ textTransform: 'capitalize' }}>
                              {log.triggeredBy}
                              {log.triggeredByUser ? ` (${log.triggeredByUser.name})` : ''}
                            </td>
                            <td>{log.flaggedCount}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'faculty' && (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Faculty Member</th>
                    <th>Department</th>
                    <th>Total</th>
                    <th>Pending</th>
                    <th>Accepted</th>
                    <th>Completed</th>
                    <th>Rejected</th>
                    <th>Open Escalations</th>
                    <th>Average Rating</th>
                  </tr>
                </thead>
                <tbody>
                  {facultyStats.map((f) => (
                    <tr key={f.id}>
                      <td>
                        <strong>{f.name}</strong>
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                          {f.designation}
                        </div>
                      </td>
                      <td>{f.department}</td>
                      <td>
                        <strong>{f.totalAppointments}</strong>
                      </td>
                      <td>{f.pendingCount}</td>
                      <td>{f.acceptedCount}</td>
                      <td>{f.completedCount}</td>
                      <td>{f.rejectedCount}</td>
                      <td>
                        {f.escalatedOpenCount > 0 ? (
                          <span className="badge badge-escalated">{f.escalatedOpenCount}</span>
                        ) : (
                          '0'
                        )}
                      </td>
                      <td>
                        <StarRating value={f.averageRating} count={f.totalRatings} showNumeric size={14} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {activeTab === 'appointments' && (
            <>
              <div className="filter-pills">
                {['All', 'Pending', 'Accepted', 'Completed', 'Rejected', 'Cancelled', 'Escalated'].map(
                  (filter) => (
                    <button
                      key={filter}
                      type="button"
                      className={`pill ${aptStatusFilter === filter ? 'active' : ''}`}
                      onClick={() => setAptStatusFilter(filter)}
                    >
                      {filter}
                    </button>
                  )
                )}
              </div>

              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Student</th>
                      <th>Faculty</th>
                      <th>Date &amp; Time</th>
                      <th>Purpose</th>
                      <th>Status</th>
                      <th>Rating</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredAppointments.map((apt) => (
                      <tr key={apt._id}>
                        <td>
                          <strong>{apt.student?.name}</strong>
                          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                            {apt.student?.department}
                          </div>
                        </td>
                        <td>
                          <strong>{apt.faculty?.name}</strong>
                          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                            {apt.faculty?.department}
                          </div>
                        </td>
                        <td>
                          {apt.date}
                          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                            {apt.startTime} – {apt.endTime}
                          </div>
                        </td>
                        <td style={{ maxWidth: 260 }}>{apt.purpose}</td>
                        <td>
                          <StatusBadge
                            status={apt.status}
                            isEscalated={apt.isEscalated}
                            escalationResolved={apt.escalationResolved}
                          />
                        </td>
                        <td>
                          {apt.rating !== null ? (
                            <StarRating value={apt.rating} size={14} />
                          ) : (
                            <span style={{ color: 'var(--text-light)' }}>—</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </>
      )}

      {/* Resolve Escalation Modal */}
      {resolveTarget && (
        <div className="modal-backdrop" onClick={() => setResolveTarget(null)}>
          <div className="modal" style={{ maxWidth: 480 }} onClick={(e) => e.stopPropagation()}>
            <div className="card-header">
              <h3 style={{ margin: 0 }}>Resolve 48h Escalation</h3>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setResolveTarget(null)}
              >
                <X size={18} />
              </button>
            </div>

            <p style={{ margin: '0 0 14px', fontSize: '0.9rem', color: 'var(--text-muted)' }}>
              Request from <strong>{resolveTarget.student?.name}</strong> to{' '}
              <strong>{resolveTarget.faculty?.name}</strong> ({resolveTarget.date},{' '}
              {resolveTarget.startTime}–{resolveTarget.endTime}).
            </p>

            <form onSubmit={handleResolveEscalation}>
              <div className="form-group">
                <label className="form-label" htmlFor="esc-action">
                  Administrative Action
                </label>
                <select
                  id="esc-action"
                  className="select"
                  value={resolveAction}
                  onChange={(e) => setResolveAction(e.target.value)}
                >
                  <option value="resolve-only">
                    Mark Escalation Resolved (Keep Pending &amp; Notify/Follow-up)
                  </option>
                  <option value="force-reject">
                    Force-Reject Pending Request &amp; Release Time Slot
                  </option>
                </select>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="esc-note">
                  Resolution Note (Required)
                </label>
                <textarea
                  id="esc-note"
                  className="textarea"
                  value={resolutionNote}
                  onChange={(e) => setResolutionNote(e.target.value)}
                  placeholder="Document how this delayed appointment request was addressed..."
                  minLength={3}
                  required
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setResolveTarget(null)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={resolving}>
                  {resolving ? 'Saving...' : 'Confirm Resolution'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
