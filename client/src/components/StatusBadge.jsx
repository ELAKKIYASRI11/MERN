import { AlertTriangle } from 'lucide-react';

const CLASS_BY_STATUS = {
  Pending: 'badge-pending',
  Accepted: 'badge-accepted',
  Completed: 'badge-completed',
  Rejected: 'badge-rejected',
  Cancelled: 'badge-cancelled'
};

export default function StatusBadge({ status, isEscalated, escalationResolved }) {
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
      <span className={`badge ${CLASS_BY_STATUS[status] || 'badge-cancelled'}`}>{status}</span>
      {isEscalated && !escalationResolved && (
        <span className="badge badge-escalated" title="Pending for more than 48 hours">
          <AlertTriangle size={12} />
          Escalated (&gt;48h)
        </span>
      )}
    </span>
  );
}
