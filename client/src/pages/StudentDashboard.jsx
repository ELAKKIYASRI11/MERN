import {
  Calendar,
  Clock,
  MapPin,
  Search,
  Star,
  UserCheck,
  X
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../api/http.js';
import StarRating from '../components/StarRating.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const APPOINTMENT_FILTERS = ['All', 'Pending', 'Accepted', 'Completed', 'Rejected', 'Cancelled'];

export default function StudentDashboard() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('directory');

  // Faculty search state
  const [facultyList, setFacultyList] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDept, setSelectedDept] = useState('All');
  const [loadingFaculty, setLoadingFaculty] = useState(true);

  // Appointments state
  const [appointments, setAppointments] = useState([]);
  const [statusFilter, setStatusFilter] = useState('All');
  const [loadingAppointments, setLoadingAppointments] = useState(true);

  // Booking modal state
  const [bookingFaculty, setBookingFaculty] = useState(null);
  const [facultySlots, setFacultySlots] = useState([]);
  const [facultyReviews, setFacultyReviews] = useState([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [selectedSlotId, setSelectedSlotId] = useState('');
  const [purpose, setPurpose] = useState('');
  const [bookingError, setBookingError] = useState('');
  const [bookingSubmitting, setBookingSubmitting] = useState(false);

  // Rating modal state
  const [ratingAppointment, setRatingAppointment] = useState(null);
  const [ratingValue, setRatingValue] = useState(5);
  const [feedbackText, setFeedbackText] = useState('');
  const [ratingSubmitting, setRatingSubmitting] = useState(false);

  const [banner, setBanner] = useState(null);

  const fetchFaculty = useCallback(async () => {
    setLoadingFaculty(true);
    try {
      const params = new URLSearchParams();
      if (searchQuery.trim()) params.set('search', searchQuery.trim());
      if (selectedDept !== 'All') params.set('department', selectedDept);
      const data = await apiRequest(`/faculty?${params.toString()}`);
      setFacultyList(data.faculty);
    } catch (err) {
      setBanner({ type: 'error', text: err.message });
    } finally {
      setLoadingFaculty(false);
    }
  }, [searchQuery, selectedDept]);

  const fetchDepartments = useCallback(async () => {
    try {
      const data = await apiRequest('/faculty/departments');
      setDepartments(data.departments);
    } catch {
      // Non-blocking
    }
  }, []);

  const fetchMyAppointments = useCallback(async () => {
    setLoadingAppointments(true);
    try {
      const query = statusFilter !== 'All' ? `?status=${statusFilter}` : '';
      const data = await apiRequest(`/appointments/my${query}`);
      setAppointments(data.appointments);
    } catch (err) {
      setBanner({ type: 'error', text: err.message });
    } finally {
      setLoadingAppointments(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    fetchDepartments();
  }, [fetchDepartments]);

  useEffect(() => {
    const timer = setTimeout(fetchFaculty, 200);
    return () => clearTimeout(timer);
  }, [fetchFaculty]);

  useEffect(() => {
    fetchMyAppointments();
  }, [fetchMyAppointments]);

  const openBookingModal = async (faculty) => {
    setBookingFaculty(faculty);
    setSelectedSlotId('');
    setPurpose('');
    setBookingError('');
    setLoadingSlots(true);
    try {
      const [slotsRes, detailsRes] = await Promise.all([
        apiRequest(`/slots/faculty/${faculty.id}?includeBooked=true`),
        apiRequest(`/faculty/${faculty.id}`)
      ]);
      setFacultySlots(slotsRes.slots);
      setFacultyReviews(detailsRes.reviews || []);
    } catch (err) {
      setBookingError(err.message);
    } finally {
      setLoadingSlots(false);
    }
  };

  const handleBookAppointment = async (e) => {
    e.preventDefault();
    if (!selectedSlotId) {
      setBookingError('Please select an available time slot.');
      return;
    }
    setBookingError('');
    setBookingSubmitting(true);
    try {
      await apiRequest('/appointments', {
        method: 'POST',
        body: { slotId: selectedSlotId, purpose }
      });
      setBookingFaculty(null);
      setBanner({
        type: 'success',
        text: 'Appointment request submitted! Track its status under My Appointments.'
      });
      await Promise.all([fetchFaculty(), fetchMyAppointments()]);
      setActiveTab('appointments');
    } catch (err) {
      setBookingError(err.message);
    } finally {
      setBookingSubmitting(false);
    }
  };

  const handleCancelAppointment = async (appointmentId) => {
    try {
      await apiRequest(`/appointments/${appointmentId}/cancel`, { method: 'PATCH' });
      setBanner({ type: 'info', text: 'Appointment cancelled and slot released.' });
      await Promise.all([fetchFaculty(), fetchMyAppointments()]);
    } catch (err) {
      setBanner({ type: 'error', text: err.message });
    }
  };

  const handleSubmitRating = async (e) => {
    e.preventDefault();
    if (!ratingAppointment) return;
    setRatingSubmitting(true);
    try {
      await apiRequest(`/appointments/${ratingAppointment._id}/rate`, {
        method: 'POST',
        body: { rating: ratingValue, feedback: feedbackText }
      });
      setRatingAppointment(null);
      setFeedbackText('');
      setRatingValue(5);
      setBanner({ type: 'success', text: 'Rating submitted and faculty average updated!' });
      await Promise.all([fetchMyAppointments(), fetchFaculty()]);
    } catch (err) {
      setBanner({ type: 'error', text: err.message });
    } finally {
      setRatingSubmitting(false);
    }
  };

  const slotsByDate = facultySlots.reduce((acc, slot) => {
    if (!acc[slot.date]) acc[slot.date] = [];
    acc[slot.date].push(slot);
    return acc;
  }, {});

  return (
    <div className="container page-shell">
      <div className="section-header">
        <div>
          <h1 className="page-title">Student Portal</h1>
          <p className="page-subtitle">
            Welcome, {user?.name} ({user?.department}
            {user?.studentId ? ` · ${user.studentId}` : ''})
          </p>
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
          className={`tab-btn ${activeTab === 'directory' ? 'active' : ''}`}
          onClick={() => setActiveTab('directory')}
        >
          <Search size={16} />
          Find Faculty &amp; Book
        </button>
        <button
          type="button"
          className={`tab-btn ${activeTab === 'appointments' ? 'active' : ''}`}
          onClick={() => setActiveTab('appointments')}
        >
          <Calendar size={16} />
          My Appointments ({appointments.length})
        </button>
      </div>

      {activeTab === 'directory' && (
        <>
          <div className="card" style={{ marginBottom: 20 }}>
            <div className="grid-2" style={{ alignItems: 'end' }}>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label" htmlFor="faculty-search">
                  Search Faculty by Name or Expertise
                </label>
                <input
                  id="faculty-search"
                  type="search"
                  className="input"
                  placeholder="e.g. Ananya, Computer Science, Professor..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label" htmlFor="dept-filter">
                  Filter by Department
                </label>
                <select
                  id="dept-filter"
                  className="select"
                  value={selectedDept}
                  onChange={(e) => setSelectedDept(e.target.value)}
                >
                  <option value="All">All Departments</option>
                  {departments.map((dept) => (
                    <option key={dept} value={dept}>
                      {dept}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {loadingFaculty ? (
            <div className="card">Loading faculty directory...</div>
          ) : facultyList.length === 0 ? (
            <div className="empty-state">
              No faculty members match your search criteria. Try clearing filters.
            </div>
          ) : (
            <div className="grid-2">
              {facultyList.map((f) => (
                <div key={f.id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div className="card-header" style={{ marginBottom: 0 }}>
                    <div>
                      <h3 style={{ margin: '0 0 4px', fontSize: '1.12rem' }}>{f.name}</h3>
                      <div style={{ fontSize: '0.86rem', color: 'var(--text-muted)' }}>
                        {f.designation || 'Faculty'} · {f.department}
                      </div>
                    </div>
                    <StarRating value={f.averageRating} count={f.totalRatings} showNumeric />
                  </div>

                  {f.bio && (
                    <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--text-muted)' }}>
                      {f.bio}
                    </p>
                  )}

                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 10,
                      flexWrap: 'wrap',
                      marginTop: 'auto',
                      paddingTop: 10,
                      borderTop: '1px solid var(--border)'
                    }}
                  >
                    <div style={{ display: 'flex', gap: 12, fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                      {f.officeRoom && (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          <MapPin size={14} />
                          {f.officeRoom}
                        </span>
                      )}
                      <span
                        className={`badge ${f.availableSlotsCount > 0 ? 'badge-completed' : 'badge-cancelled'}`}
                      >
                        {f.availableSlotsCount} open slot{f.availableSlotsCount === 1 ? '' : 's'}
                      </span>
                    </div>

                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => openBookingModal(f)}
                    >
                      <UserCheck size={15} />
                      View Slots &amp; Book
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {activeTab === 'appointments' && (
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
          ) : appointments.length === 0 ? (
            <div className="empty-state">
              No appointments found for this filter. Browse faculty to book your first slot!
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {appointments.map((apt) => (
                <div key={apt._id} className="card">
                  <div className="card-header">
                    <div>
                      <h3 style={{ margin: '0 0 4px', fontSize: '1.05rem' }}>
                        {apt.faculty?.name || 'Faculty Member'}
                      </h3>
                      <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                        {apt.faculty?.department}
                        {apt.faculty?.officeRoom ? ` · ${apt.faculty.officeRoom}` : ''}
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

                  <p style={{ margin: '0 0 8px', fontSize: '0.92rem' }}>
                    <strong>Purpose:</strong> {apt.purpose}
                  </p>

                  {apt.facultyRemarks && (
                    <div className="alert alert-info" style={{ marginTop: 8, marginBottom: 8 }}>
                      <span>
                        <strong>Faculty Remarks:</strong> {apt.facultyRemarks}
                      </span>
                    </div>
                  )}

                  {apt.adminResolutionNote && (
                    <div className="alert alert-warning" style={{ marginTop: 8, marginBottom: 8 }}>
                      <span>
                        <strong>Admin Resolution:</strong> {apt.adminResolutionNote}
                      </span>
                    </div>
                  )}

                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 12,
                      flexWrap: 'wrap',
                      marginTop: 10
                    }}
                  >
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-light)' }}>
                      Requested on {new Date(apt.createdAt).toLocaleString()}
                    </span>

                    <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                      {apt.status === 'Pending' && (
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => handleCancelAppointment(apt._id)}
                        >
                          Cancel Request
                        </button>
                      )}

                      {apt.status === 'Completed' && apt.rating === null && (
                        <button
                          type="button"
                          className="btn btn-warning btn-sm"
                          onClick={() => {
                            setRatingAppointment(apt);
                            setRatingValue(5);
                            setFeedbackText('');
                          }}
                        >
                          <Star size={14} />
                          Rate Session
                        </button>
                      )}

                      {apt.rating !== null && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                            Your Rating:
                          </span>
                          <StarRating value={apt.rating} size={15} />
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* Booking Modal */}
      {bookingFaculty && (
        <div className="modal-backdrop" onClick={() => setBookingFaculty(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="card-header">
              <div>
                <h3 style={{ margin: '0 0 4px' }}>Book Appointment with {bookingFaculty.name}</h3>
                <div style={{ fontSize: '0.86rem', color: 'var(--text-muted)' }}>
                  {bookingFaculty.designation} · {bookingFaculty.department}
                </div>
              </div>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setBookingFaculty(null)}
              >
                <X size={18} />
              </button>
            </div>

            {bookingError && <div className="alert alert-error">{bookingError}</div>}

            {loadingSlots ? (
              <p>Loading available slots...</p>
            ) : Object.keys(slotsByDate).length === 0 ? (
              <div className="empty-state" style={{ marginBottom: 16 }}>
                No upcoming slots published by this faculty member yet.
              </div>
            ) : (
              <form onSubmit={handleBookAppointment}>
                <div className="form-group">
                  <label className="form-label">Select an Available Time Slot</label>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                    {Object.entries(slotsByDate).map(([date, slots]) => (
                      <div key={date}>
                        <div
                          style={{
                            fontSize: '0.82rem',
                            fontWeight: 700,
                            color: 'var(--text-muted)',
                            marginBottom: 6
                          }}
                        >
                          {date}
                        </div>
                        <div className="slot-grid">
                          {slots.map((slot) => (
                            <button
                              key={slot._id}
                              type="button"
                              disabled={slot.isBooked}
                              onClick={() => setSelectedSlotId(slot._id)}
                              className={`slot-chip ${
                                slot.isBooked
                                  ? 'booked'
                                  : selectedSlotId === slot._id
                                    ? 'selected'
                                    : ''
                              }`}
                            >
                              <div style={{ fontWeight: 700, fontSize: '0.88rem' }}>
                                {slot.startTime} – {slot.endTime}
                              </div>
                              <div style={{ fontSize: '0.74rem', opacity: 0.85 }}>
                                {slot.isBooked ? 'Already Booked' : 'Available'}
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="booking-purpose">
                    Meeting Purpose
                  </label>
                  <textarea
                    id="booking-purpose"
                    className="textarea"
                    value={purpose}
                    onChange={(e) => setPurpose(e.target.value)}
                    placeholder="Briefly describe what you'd like to discuss (project review, doubt clarification, career advice)..."
                    minLength={5}
                    required
                  />
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => setBookingFaculty(null)}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="btn btn-primary"
                    disabled={bookingSubmitting || !selectedSlotId}
                  >
                    {bookingSubmitting ? 'Submitting...' : 'Submit Appointment Request'}
                  </button>
                </div>
              </form>
            )}

            {facultyReviews.length > 0 && (
              <div style={{ marginTop: 22, paddingTop: 16, borderTop: '1px solid var(--border)' }}>
                <strong style={{ display: 'block', marginBottom: 10, fontSize: '0.9rem' }}>
                  Recent Student Feedback
                </strong>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {facultyReviews.slice(0, 3).map((rev) => (
                    <div
                      key={rev._id}
                      style={{
                        padding: 10,
                        borderRadius: 'var(--radius-sm)',
                        background: 'var(--surface-subtle)',
                        fontSize: '0.84rem'
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                        <strong>{rev.student?.name || 'Student'}</strong>
                        <StarRating value={rev.rating} size={14} />
                      </div>
                      {rev.feedback && <div style={{ color: 'var(--text-muted)' }}>{rev.feedback}</div>}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Rating Modal */}
      {ratingAppointment && (
        <div className="modal-backdrop" onClick={() => setRatingAppointment(null)}>
          <div className="modal" style={{ maxWidth: 460 }} onClick={(e) => e.stopPropagation()}>
            <div className="card-header">
              <h3 style={{ margin: 0 }}>Rate Completed Appointment</h3>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => setRatingAppointment(null)}
              >
                <X size={18} />
              </button>
            </div>
            <p style={{ margin: '0 0 16px', fontSize: '0.9rem', color: 'var(--text-muted)' }}>
              Share your experience with <strong>{ratingAppointment.faculty?.name}</strong> on{' '}
              {ratingAppointment.date}.
            </p>
            <form onSubmit={handleSubmitRating}>
              <div className="form-group">
                <label className="form-label">Rating (1 to 5 Stars)</label>
                <StarRating value={ratingValue} onChange={setRatingValue} size={28} />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="rating-feedback">
                  Feedback (Optional)
                </label>
                <textarea
                  id="rating-feedback"
                  className="textarea"
                  value={feedbackText}
                  onChange={(e) => setFeedbackText(e.target.value)}
                  placeholder="How helpful was the session?"
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setRatingAppointment(null)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={ratingSubmitting}>
                  {ratingSubmitting ? 'Saving...' : 'Submit Rating'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
