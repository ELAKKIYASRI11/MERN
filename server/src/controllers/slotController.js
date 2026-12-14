import AvailabilitySlot from '../models/AvailabilitySlot.js';
import User from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  getTodayDateString,
  isValidDateString,
  isValidObjectId,
  isValidTimeString,
  minutesToTime,
  timesOverlap,
  timeToMinutes
} from '../utils/validation.js';

export const createSlots = asyncHandler(async (req, res) => {
  const { date, startTime, endTime, slotDurationMinutes } = req.body;

  if (!isValidDateString(date)) {
    throw new AppError('Please provide a valid date in YYYY-MM-DD format.', 400);
  }

  if (date < getTodayDateString()) {
    throw new AppError('Cannot create availability slots for past dates.', 400);
  }

  if (!isValidTimeString(startTime) || !isValidTimeString(endTime)) {
    throw new AppError('Start time and end time must be valid HH:mm (24-hour) values.', 400);
  }

  const startMin = timeToMinutes(startTime);
  const endMin = timeToMinutes(endTime);
  if (startMin >= endMin) {
    throw new AppError('End time must be after start time.', 400);
  }

  const candidateSlots = [];
  if (slotDurationMinutes) {
    const duration = Number(slotDurationMinutes);
    if (!Number.isInteger(duration) || duration < 15 || duration > 240) {
      throw new AppError('Slot duration must be between 15 and 240 minutes.', 400);
    }

    for (let cursor = startMin; cursor + duration <= endMin; cursor += duration) {
      candidateSlots.push({
        faculty: req.user._id,
        date,
        startTime: minutesToTime(cursor),
        endTime: minutesToTime(cursor + duration)
      });
    }

    if (candidateSlots.length === 0) {
      throw new AppError(
        'The selected time window is shorter than the chosen slot duration.',
        400
      );
    }
  } else {
    candidateSlots.push({
      faculty: req.user._id,
      date,
      startTime,
      endTime
    });
  }

  const existingSlots = await AvailabilitySlot.find({
    faculty: req.user._id,
    date
  }).lean();

  for (const candidate of candidateSlots) {
    const conflict = existingSlots.find((existing) =>
      timesOverlap(candidate.startTime, candidate.endTime, existing.startTime, existing.endTime)
    );
    if (conflict) {
      throw new AppError(
        `Slot ${candidate.startTime}-${candidate.endTime} overlaps with existing slot ${conflict.startTime}-${conflict.endTime} on ${date}.`,
        409
      );
    }
  }

  const created = await AvailabilitySlot.insertMany(candidateSlots);

  res.status(201).json({
    success: true,
    message: `Created ${created.length} availability slot(s).`,
    slots: created
  });
});

export const getMySlots = asyncHandler(async (req, res) => {
  const { date, upcomingOnly } = req.query;
  const filter = { faculty: req.user._id };

  if (date) {
    if (!isValidDateString(date)) {
      throw new AppError('Invalid date filter format. Use YYYY-MM-DD.', 400);
    }
    filter.date = date;
  } else if (upcomingOnly === 'true') {
    filter.date = { $gte: getTodayDateString() };
  }

  const slots = await AvailabilitySlot.find(filter)
    .populate({
      path: 'currentAppointment',
      select: 'status purpose student',
      populate: { path: 'student', select: 'name email department' }
    })
    .sort({ date: 1, startTime: 1 })
    .lean();

  res.status(200).json({
    success: true,
    count: slots.length,
    slots
  });
});

export const getFacultyAvailableSlots = asyncHandler(async (req, res) => {
  const { facultyId } = req.params;
  const { date, includeBooked } = req.query;

  if (!isValidObjectId(facultyId)) {
    throw new AppError('Invalid faculty ID.', 400);
  }

  const faculty = await User.findOne({ _id: facultyId, role: 'faculty' }).select('_id');
  if (!faculty) {
    throw new AppError('Faculty member not found.', 404);
  }

  const filter = {
    faculty: facultyId,
    date: { $gte: getTodayDateString() }
  };

  if (date) {
    if (!isValidDateString(date)) {
      throw new AppError('Invalid date filter format. Use YYYY-MM-DD.', 400);
    }
    filter.date = date;
  }

  if (includeBooked !== 'true') {
    filter.isBooked = false;
  }

  const slots = await AvailabilitySlot.find(filter)
    .select('faculty date startTime endTime isBooked')
    .sort({ date: 1, startTime: 1 })
    .lean();

  res.status(200).json({
    success: true,
    count: slots.length,
    slots
  });
});

export const deleteSlot = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    throw new AppError('Invalid slot ID.', 400);
  }

  const slot = await AvailabilitySlot.findOne({ _id: id, faculty: req.user._id });
  if (!slot) {
    throw new AppError('Availability slot not found.', 404);
  }

  if (slot.isBooked) {
    throw new AppError(
      'Cannot delete a booked slot. Reject or complete the associated appointment first.',
      409
    );
  }

  await slot.deleteOne();

  res.status(200).json({
    success: true,
    message: 'Availability slot removed.'
  });
});
