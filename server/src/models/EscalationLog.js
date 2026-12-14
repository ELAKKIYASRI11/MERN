import mongoose from 'mongoose';

const escalationLogSchema = new mongoose.Schema(
  {
    triggeredBy: {
      type: String,
      enum: ['scheduler', 'manual'],
      required: true
    },
    triggeredByUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    },
    checkedAt: {
      type: Date,
      default: Date.now
    },
    flaggedCount: {
      type: Number,
      default: 0,
      min: 0
    },
    flaggedAppointmentIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Appointment'
      }
    ]
  },
  {
    timestamps: true
  }
);

const EscalationLog = mongoose.model('EscalationLog', escalationLogSchema);
export default EscalationLog;
