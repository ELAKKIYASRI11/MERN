import mongoose from 'mongoose';

export const APPOINTMENT_STATUSES = ['Pending', 'Accepted', 'Rejected', 'Completed', 'Cancelled'];

const appointmentSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    faculty: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    slot: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'AvailabilitySlot',
      required: true
    },
    date: {
      type: String,
      required: true,
      match: [/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format']
    },
    startTime: {
      type: String,
      required: true
    },
    endTime: {
      type: String,
      required: true
    },
    purpose: {
      type: String,
      required: [true, 'Meeting purpose is required'],
      trim: true,
      minlength: [5, 'Meeting purpose must be at least 5 characters'],
      maxlength: [500, 'Meeting purpose cannot exceed 500 characters']
    },
    status: {
      type: String,
      enum: APPOINTMENT_STATUSES,
      default: 'Pending',
      index: true
    },
    facultyRemarks: {
      type: String,
      trim: true,
      maxlength: [500, 'Faculty remarks cannot exceed 500 characters'],
      default: ''
    },
    completedAt: {
      type: Date,
      default: null
    },
    rating: {
      type: Number,
      min: [1, 'Rating must be between 1 and 5'],
      max: [5, 'Rating must be between 1 and 5'],
      default: null
    },
    feedback: {
      type: String,
      trim: true,
      maxlength: [500, 'Feedback cannot exceed 500 characters'],
      default: ''
    },
    ratedAt: {
      type: Date,
      default: null
    },
    isEscalated: {
      type: Boolean,
      default: false,
      index: true
    },
    escalatedAt: {
      type: Date,
      default: null
    },
    escalationResolved: {
      type: Boolean,
      default: false
    },
    escalationResolvedAt: {
      type: Date,
      default: null
    },
    adminResolutionNote: {
      type: String,
      trim: true,
      maxlength: [500, 'Resolution note cannot exceed 500 characters'],
      default: ''
    }
  },
  {
    timestamps: true
  }
);

appointmentSchema.index({ status: 1, isEscalated: 1, createdAt: 1 });
appointmentSchema.index({ faculty: 1, status: 1, date: 1 });
appointmentSchema.index({ student: 1, createdAt: -1 });

const Appointment = mongoose.model('Appointment', appointmentSchema);
export default Appointment;
