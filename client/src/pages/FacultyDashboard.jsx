import {
  Calendar,
  CalendarPlus,
  CheckCircle2,
  Clock,
  Star,
  Trash2,
  UserCog,
  X,
  XCircle
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../api/http.js';
import StarRating from '../components/StarRating.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const APPOINTMENT_FILTERS = ['All', 'Pending', 'Accepted', 'Completed', 'Rejected'];

function getTomorrowDate() {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().slice(0, 10);
}

export default function FacultyDashboard() {
  const { user, refreshProfile } = useAuth();
  const [activeTab, setActiveTab] = useState('requests');

  const [appointments, setAppointments] = useState([]);
  const [statusFilter, setStatusFilter] = useState('All');
  const [loadingAppointments, setLoadingAppointments] = useState(true);

  const [slots, setSlots] = useState([]);
  const [loadingSlots, setLoadingSlots] = useState(true);
  const [slotForm, setSlotForm] = useState({
    date: getTomorrowDate(),
    startTime: '10:00',
    endTime: '12:00',
    slotDurationMinutes: '30'
  });
  const [slotSubmitting, setSlotSubmitting] = useState(false);

  const [reviews, setReviews] = useState([]);
  const [profileForm, setProfileForm] = useState({
    designation: user?.designation || '',
    officeRoom: user?.officeRoom || '',
    bio: user?.bio || ''
  });
  const [profileSaving, setProfileSaving] = useState(false);

  // Action modal (Accept / Reject / Complete with remarks)
  const [actionModal, setActionModal] = useState(null);
  const [remarksText, setRemarksText] = useState('');
  const [actionSubmitting, setActionSubmitting] = useState(false);

  const [banner, setBanner] = useState(null);

  const fetchAppointments = useCallback(async () => {
    setLoadingAppointments(true);
    try {
      const data = await apiRequest('/appointments/faculty');
      setAppointments(data.appointments);
    } catch (err) {
      setBanner({ type: 'error', text: err.message });
    } finally {
      setLoadingAppointments(false);
    }
  }, []);

  const fetchSlots = useCallback(async () => {
    setLoadingSlots(true);
    try {
      const data = await apiRequest('/slots/me?upcomingOnly=true');
      setSlots(data.slots);
    } catch (err) {
      setBanner({ type: 'error', text: err.message });
    } finally {
      setLoadingSlots(false);
    }
  }, []);

  const fetchReviews = useCallback(async () => {
    if (!user?.id) return;
    try {
      const data = await apiRequest(`/faculty/${user.id}`);
      setReviews(data.reviews || []);
    } catch {
      // ignore
    }
  }, [user?.id]);

  useEffect(() => {
    fetchAppointments();
    fetchSlots();
    fetchReviews();
  }, [fetchAppointments, fetchSlots, fetchReviews]);

  const handleStatusUpdate = async (e) => {
    e.preventDefault();
    if (!actionModal) return;
    setActionSubmitting(true);
    try {
      const res = await apiRequest(`/appointments/${actionModal.appointment._id}/status`, {
        method: 'PATCH',
        body: { status: actionModal.targetStatus, remarks: remarksText }
      });
      setBanner({ type: 'success', text: res.message });
      setActionModal(null);
      setRemarksText('');
      await Promise.all([fetchAppointments(), fetchSlots()]);
    } catch (err) {
      setBanner({ type: 'error', text: err.message });
    } finally {
      setActionSubmitting(false);
    }
  };

  const handleCreateSlots = async (e) => {
    e.preventDefault();
    setSlotSubmitting(true);
    try {
      const payload = {
        date: slotForm.date,
        startTime: slotForm.startTime,
        endTime: slotForm.endTime,
        ...(slotForm.slotDurationMinutes !== 'single'
          ? { slotDurationMinutes: Number(slotForm.slotDurationMinutes) }
          : {})
      };
      const res = await apiRequest('/slots', {
        method: 'POST',
        body: payload
      });
      setBanner({ type: 'success', text: res.message });
      await fetchSlots();
    } catch (err) {
      setBanner({ type: 'error', text: err.message });
    } finally {
      setSlotSubmitting(false);
    }
  };

  const handleDeleteSlot = async (slotId) => {
    try {
      await apiRequest(`/slots/${slotId}`, { method: 'DELETE' });
      setBanner({ type: 'info', text: 'Availability slot removed.' });
      await fetchSlots();
    } catch (err) {
      setBanner({ type: 'error', text: err.message });
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setProfileSaving(true);
    try {
      await apiRequest('/auth/me', {
        method: 'PATCH',
        body: profileForm
      });
      await refreshProfile();
      setBanner({ type: 'success', text: 'Faculty profile updated.' });
    } catch (err) {
      setBanner({ type: 'error', text: err.message });
    } finally {
      setProfileSaving(false);
    }
  };

  const pendingCount = appointments.filter((a) => a.status === 'Pending').length;
  const acceptedCount = appointments.filter((a) => a.status === 'Accepted').length;
  const completedCount = appointments.filter((a) => a.status === 'Completed').length;

  const filteredAppointments =
    statusFilter === 'All'
      ? appointments
      : appointments.filter((a) => a.status === statusFilter);

  return (
    <div className="container page-shell">
      <div className="section-header">
        <div>
          <h1 className="page-title">Faculty Dashboard</h1>
          <p className="page-subtitle">
            {user?.name} · {user?.designation || 'Faculty'} · {user?.department}
          </p>
        </div>
      </div>

      <div className="grid-4" style={{ marginBottom: 22 }}>
        <div className="stat-card">
          <div className="stat-label">Pending Requests</div>
          <div className="stat-value">{pendingCount}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Upcoming Accepted</div>
          <div className="stat-value">{acceptedCount}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Completed Sessions</div>
          <div className="stat-value">{completedCount}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Average Rating</div>
          <div className="stat-value">
            <Star size={22} color="#f59e0b" fill="#f59e0b" />
            {user?.averageRating > 0 ? user.averageRating.toFixed(2) : 'N/A'}
            <span style={{ fontSize: '0.85rem', fontWeight: 500, color: 'var(--text-light)' }}>
              ({user?.totalRatings || 0})
            </span>
          </div>
        </div>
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

      <div className="tabs">
        <button
          type="button"
          className={`tab-btn ${activeTab === 'requests' ? 'active' : ''}`}
          onClick={() => setActiveTab('requests')}
        >
          <Calendar size={16} />
          Appointments ({appointments.length})
        </button>
        <button
          type="button"
          className={`tab-btn ${activeTab === 'slots' ? 'active' : ''}`}
          onClick={() => setActiveTab('slots')}
        >
          <CalendarPlus size={16} />
          Manage Availability ({slots.length})
        </button>
        <button
          type="button"
          className={`tab-btn ${activeTab === 'reviews' ? 'active' : ''}`}
          onClick={() => setActiveTab('reviews')}
        >
          <UserCog size={16} />
          Reviews &amp; Profile
        </button>
      </div>

      {activeTab === 'requests' && (
        <>
          <div className="filter-pills">
            {APPOINTMENT_FILTERS.map((status) => (
              <button
                key={status}
                type="button"
                className={`pill ${statusFilter === status ? 'active' : ''}`}
                onClick={() => setStatusFilter(status)}
              >
                {status}
              </button>
            ))}
          </div>

          {loadingAppointments ? (
            <div className="card">Loading appointments...</div>
          ) : filteredAppointments.length === 0 ? (
            <div className="empty-state">No appointments in this category yet.</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {filteredAppointments.map((apt) => (
                <div key={apt._id} className="card">
                  <div className="card-header">
                    <div>
                      <h3 style={{ margin: '0 0 4px', fontSize: '1.05rem' }}>
                        {apt.student?.name || 'Student'}
                      </h3>
                      <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                        {apt.student?.department}
                        {apt.student?.studentId ? ` · ID: ${apt.student.studentId}` : ''} ·{' '}
                        {apt.student?.email}
                      </div>
                    </div>
                    <StatusBadge
                      status={apt.status}
                      isEscalated={apt.isEscalated}
                      escalationResolved={apt.escalationResolved}
                    />
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      gap: 18,
                      flexWrap: 'wrap',
                      fontSize: '0.88rem',
                      marginBottom: 10,
                      color: 'var(--text-muted)'
                    }}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                      <Calendar size={15} />
                      <strong>{apt.date}</strong>
                    </span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                      <Clock size={15} />
                      {apt.startTime} – {apt.endTime}
                    </span>
                  </div>

                  <p style={{ margin: '0 0 10px', fontSize: '0.92rem' }}>
                    <strong>Student Purpose:</strong> {apt.purpose}
                  </p>

                  {apt.facultyRemarks && (
                    <p style={{ margin: '0 0 10px', fontSize: '0.86rem', color: 'var(--text-muted)' }}>
                      <strong>Your Remarks:</strong> {apt.facultyRemarks}
                    </p>
                  )}

                  {apt.rating !== null && (
                    <div
                      style={{
                        padding: 10,
                        borderRadius: 'var(--radius-sm)',
                        background: 'var(--surface-subtle)',
                        marginBottom: 10
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <strong style={{ fontSize: '0.84rem' }}>Student Rating:</strong>
                        <StarRating value={apt.rating} size={15} />
                      </div>
                      {apt.feedback && (
                        <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)', marginTop: 4 }}>
                          “{apt.feedback}”
                        </div>
                      )}
                    </div>
                  )}

                  <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 8 }}>
                    {apt.status === 'Pending' && (
                      <>
                        <button
                          type="button"
                          className="btn btn-success btn-sm"
                          onClick={() => {
                            setActionModal({ appointment: apt, targetStatus: 'Accepted' });
                            setRemarksText('');
                          }}
                        >
                          <CheckCircle2 size={15} />
                          Accept
                        </button>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => {
                            setActionModal({ appointment: apt, targetStatus: 'Rejected' });
                            setRemarksText('');
                          }}
                        >
                          <XCircle size={15} />
                          Reject &amp; Release Slot
                        </button>
                      </>
                    )}

                    {apt.status === 'Accepted' && (
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => {
                          setActionModal({ appointment: apt, targetStatus: 'Completed' });
                          setRemarksText(apt.facultyRemarks || '');
                        }}
                      >
                        <CheckCircle2 size={15} />
                        Mark Completed
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {activeTab === 'slots' && (
        <div className="grid-2" style={{ alignItems: 'start' }}>
          <div className="card">
            <h3 style={{ margin: '0 0 6px' }}>Add Available Time Slots</h3>
            <p style={{ margin: '0 0 16px', fontSize: '0.86rem', color: 'var(--text-muted)' }}>
              Publish a single slot or split a consultation block into uniform slots.
            </p>
            <form onSubmit={handleCreateSlots}>
              <div className="form-group">
                <label className="form-label" htmlFor="slot-date">
                  Date
                </label>
                <input
                  id="slot-date"
                  type="date"
                  className="input"
                  value={slotForm.date}
                  onChange={(e) => setSlotForm((p) => ({ ...p, date: e.target.value }))}
                  required
                />
              </div>

              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label" htmlFor="slot-start">
                    Start Time
                  </label>
                  <input
                    id="slot-start"
                    type="time"
                    className="input"
                    value={slotForm.startTime}
                    onChange={(e) => setSlotForm((p) => ({ ...p, startTime: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="slot-end">
                    End Time
                  </label>
                  <input
                    id="slot-end"
                    type="time"
                    className="input"
                    value={slotForm.endTime}
                    onChange={(e) => setSlotForm((p) => ({ ...p, endTime: e.target.value }))}
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="slot-duration">
                  Slot Splitting Mode
                </label>
                <select
                  id="slot-duration"
                  className="select"
                  value={slotForm.slotDurationMinutes}
                  onChange={(e) =>
                    setSlotForm((p) => ({ ...p, slotDurationMinutes: e.target.value }))
                  }
                >
                  <option value="30">Split into 30-minute slots</option>
                  <option value="20">Split into 20-minute slots</option>
                  <option value="45">Split into 45-minute slots</option>
                  <option value="60">Split into 60-minute slots</option>
                  <option value="single">Single slot for entire window</option>
                </select>
              </div>

              <button
                type="submit"
                className="btn btn-primary"
                style={{ width: '100%' }}
                disabled={slotSubmitting}
              >
                <CalendarPlus size={16} />
                {slotSubmitting ? 'Publishing...' : 'Publish Availability'}
              </button>
            </form>
          </div>

          <div className="card">
            <h3 style={{ margin: '0 0 14px' }}>Upcoming Published Slots</h3>
            {loadingSlots ? (
              <p>Loading slots...</p>
            ) : slots.length === 0 ? (
              <div className="empty-state">No upcoming slots added yet.</div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {slots.map((slot) => (
                  <div
                    key={slot._id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 10,
                      padding: '10px 12px',
                      border: '1px solid var(--border)',
                      borderRadius: 'var(--radius-sm)',
                      background: slot.isBooked ? 'var(--surface-subtle)' : 'var(--surface)'
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>
                        {slot.date} · {slot.startTime} – {slot.endTime}
                      </div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                        {slot.isBooked
                          ? `Booked by ${slot.currentAppointment?.student?.name || 'Student'} (${slot.currentAppointment?.status || 'Active'})`
                          : 'Open for student booking'}
                      </div>
                    </div>

                    {!slot.isBooked ? (
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => handleDeleteSlot(slot._id)}
                        title="Remove slot"
                        style={{ color: 'var(--danger)' }}
                      >
                        <Trash2 size={16} />
                      </button>
                    ) : (
                      <span className="badge badge-accepted">Booked</span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'reviews' && (
        <div className="grid-2" style={{ alignItems: 'start' }}>
          <div className="card">
            <h3 style={{ margin: '0 0 14px' }}>Edit Faculty Profile</h3>
            <form onSubmit={handleSaveProfile}>
              <div className="form-group">
                <label className="form-label" htmlFor="prof-desig">
                  Designation
                </label>
                <input
                  id="prof-desig"
                  type="text"
                  className="input"
                  value={profileForm.designation}
                  onChange={(e) => setProfileForm((p) => ({ ...p, designation: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="prof-room">
                  Office / Cabin
                </label>
                <input
                  id="prof-room"
                  type="text"
                  className="input"
                  value={profileForm.officeRoom}
                  onChange={(e) => setProfileForm((p) => ({ ...p, officeRoom: e.target.value }))}
                />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="prof-bio">
                  Bio / Consultation Focus
                </label>
                <textarea
                  id="prof-bio"
                  className="textarea"
                  value={profileForm.bio}
                  onChange={(e) => setProfileForm((p) => ({ ...p, bio: e.target.value }))}
                />
              </div>
              <button type="submit" className="btn btn-primary" disabled={profileSaving}>
                {profileSaving ? 'Saving...' : 'Save Profile'}
              </button>
            </form>
          </div>

          <div className="card">
            <h3 style={{ margin: '0 0 14px' }}>Student Ratings &amp; Feedback</h3>
            {reviews.length === 0 ? (
              <div className="empty-state">No student ratings submitted yet.</div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {reviews.map((rev) => (
                  <div
                    key={rev._id}
                    style={{
                      padding: 12,
                      borderRadius: 'var(--radius-sm)',
                      border: '1px solid var(--border)'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                      <strong>{rev.student?.name || 'Student'}</strong>
                      <StarRating value={rev.rating} size={15} />
                    </div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-light)', marginBottom: 6 }}>
                      Session date: {rev.date}
                    </div>
                    {rev.feedback && (
                      <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--text-muted)' }}>
                        {rev.feedback}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Accept / Reject / Complete Modal */}
      {actionModal && (
        <div className="modal-backdrop" onClick={() => setActionModal(null)}>
          <div className="modal" style={{ maxWidth: 460 }} onClick={(e) => e.stopPropagation()}>
            <div className="card-header">
              <h3 style={{ margin: 0 }}>
                {actionModal.targetStatus === 'Accepted'
                  ? 'Accept Appointment'
                  : actionModal.targetStatus === 'Rejected'
                    ? 'Reject Appointment'
                    : 'Complete Appointment'}
              </h3>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setActionModal(null)}
              >
                <X size={18} />
              </button>
            </div>

            {actionModal.targetStatus === 'Rejected' && (
              <div className="alert alert-warning">
                Rejecting this request will immediately release the{' '}
                <strong>
                  {actionModal.appointment.date} ({actionModal.appointment.startTime}–
                  {actionModal.appointment.endTime})
                </strong>{' '}
                slot for other students.
              </div>
            )}

            <form onSubmit={handleStatusUpdate}>
              <div className="form-group">
                <label className="form-label" htmlFor="faculty-remarks">
                  Remarks / Notes for Student (Optional)
                </label>
                <textarea
                  id="faculty-remarks"
                  className="textarea"
                  value={remarksText}
                  onChange={(e) => setRemarksText(e.target.value)}
                  placeholder={
                    actionModal.targetStatus === 'Accepted'
                      ? 'e.g. Please bring your project draft or code repository.'
                      : actionModal.targetStatus === 'Rejected'
                        ? 'e.g. In a department meeting; please book tomorrow afternoon.'
                        : 'e.g. Discussed API design and next week milestones.'
                  }
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setActionModal(null)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className={`btn ${
                    actionModal.targetStatus === 'Rejected'
                      ? 'btn-danger'
                      : actionModal.targetStatus === 'Accepted'
                        ? 'btn-success'
                        : 'btn-primary'
                  }`}
                  disabled={actionSubmitting}
                >
                  {actionSubmitting ? 'Updating...' : `Confirm ${actionModal.targetStatus}`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
