import mongoose from 'mongoose';
import { timeToMinutes } from '../utils/validation.js';

const availabilitySlotSchema = new mongoose.Schema(
  {
    faculty: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    date: {
      type: String,
      required: [true, 'Slot date (YYYY-MM-DD) is required'],
      match: [/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format']
    },
    startTime: {
      type: String,
      required: [true, 'Start time (HH:mm) is required'],
      match: [/^([01]\d|2[0-3]):([0-5]\d)$/, 'Start time must be in HH:mm format']
    },
    endTime: {
      type: String,
      required: [true, 'End time (HH:mm) is required'],
      match: [/^([01]\d|2[0-3]):([0-5]\d)$/, 'End time must be in HH:mm format']
    },
    isBooked: {
      type: Boolean,
      default: false,
      index: true
    },
    currentAppointment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Appointment',
      default: null
    }
  },
  {
    timestamps: true
  }
);

availabilitySlotSchema.index(
  { faculty: 1, date: 1, startTime: 1, endTime: 1 },
  { unique: true }
);
availabilitySlotSchema.index({ faculty: 1, date: 1, isBooked: 1 });

availabilitySlotSchema.pre('validate', function validateSlotTimes(next) {
  if (this.startTime && this.endTime) {
    if (timeToMinutes(this.startTime) >= timeToMinutes(this.endTime)) {
      this.invalidate('endTime', 'End time must be after start time');
    }
  }
  next();
});

const AvailabilitySlot = mongoose.model('AvailabilitySlot', availabilitySlotSchema);
export default AvailabilitySlot;
