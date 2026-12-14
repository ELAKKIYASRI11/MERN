import Appointment from '../models/Appointment.js';
import AvailabilitySlot from '../models/AvailabilitySlot.js';
import { recalculateFacultyRating } from '../services/ratingService.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { getTodayDateString, isValidObjectId, timesOverlap } from '../utils/validation.js';

export const bookAppointment = asyncHandler(async (req, res) => {
  const { slotId, purpose } = req.body;

  if (!isValidObjectId(slotId)) {
    throw new AppError('Invalid availability slot ID.', 400);
  }

  const trimmedPurpose = typeof purpose === 'string' ? purpose.trim() : '';
  if (trimmedPurpose.length < 5 || trimmedPurpose.length > 500) {
    throw new AppError('Meeting purpose must be between 5 and 500 characters.', 400);
  }

  const today = getTodayDateString();

  // Atomically claim the slot to prevent concurrent double bookings
  const claimedSlot = await AvailabilitySlot.findOneAndUpdate(
    { _id: slotId, isBooked: false, date: { $gte: today } },
    { $set: { isBooked: true } },
    { new: true }
  );

  if (!claimedSlot) {
    const existingSlot = await AvailabilitySlot.findById(slotId).lean();
    if (!existingSlot) {
      throw new AppError('Availability slot not found.', 404);
    }
    if (existingSlot.date < today) {
      throw new AppError('Cannot book an availability slot in the past.', 400);
    }
    throw new AppError('This time slot has already been booked by another student.', 409);
  }

  // Prevent student from booking overlapping appointments across different faculty
  const studentActiveOnDate = await Appointment.find({
    student: req.user._id,
    date: claimedSlot.date,
    status: { $in: ['Pending', 'Accepted'] }
  }).lean();

  const hasOverlap = studentActiveOnDate.some((existing) =>
    timesOverlap(claimedSlot.startTime, claimedSlot.endTime, existing.startTime, existing.endTime)
  );

  if (hasOverlap) {
    await AvailabilitySlot.findByIdAndUpdate(claimedSlot._id, {
      $set: { isBooked: false, currentAppointment: null }
    });
    throw new AppError(
      `You already have an active appointment overlapping ${claimedSlot.startTime}-${claimedSlot.endTime} on ${claimedSlot.date}.`,
      409
    );
  }

  let appointment;
  try {
    appointment = await Appointment.create({
      student: req.user._id,
      faculty: claimedSlot.faculty,
      slot: claimedSlot._id,
      date: claimedSlot.date,
      startTime: claimedSlot.startTime,
      endTime: claimedSlot.endTime,
      purpose: trimmedPurpose,
      status: 'Pending'
    });

    await AvailabilitySlot.findByIdAndUpdate(claimedSlot._id, {
      $set: { currentAppointment: appointment._id }
    });
  } catch (error) {
    await AvailabilitySlot.findByIdAndUpdate(claimedSlot._id, {
      $set: { isBooked: false, currentAppointment: null }
    });
    throw error;
  }

  const populated = await Appointment.findById(appointment._id)
    .populate('faculty', 'name email department designation officeRoom averageRating')
    .populate('student', 'name email department studentId');

  res.status(201).json({
    success: true,
    message: 'Appointment request submitted successfully.',
    appointment: populated
  });
});

export const getMyAppointments = asyncHandler(async (req, res) => {
  const { status } = req.query;
  const filter = { student: req.user._id };

  if (status && status !== 'All') {
    filter.status = status;
  }

  const appointments = await Appointment.find(filter)
    .populate('faculty', 'name email department designation officeRoom averageRating totalRatings')
    .sort({ createdAt: -1 })
    .lean();

  res.status(200).json({
    success: true,
    count: appointments.length,
    appointments
  });
});

export const cancelAppointment = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    throw new AppError('Invalid appointment ID.', 400);
  }

  const appointment = await Appointment.findOne({ _id: id, student: req.user._id });
  if (!appointment) {
    throw new AppError('Appointment not found.', 404);
  }

  if (appointment.status !== 'Pending') {
    throw new AppError('Only pending appointment requests can be cancelled.', 400);
  }

  appointment.status = 'Cancelled';
  if (appointment.isEscalated && !appointment.escalationResolved) {
    appointment.escalationResolved = true;
    appointment.escalationResolvedAt = new Date();
    appointment.adminResolutionNote = 'Auto-resolved: Student cancelled the request.';
  }
  await appointment.save();

  await AvailabilitySlot.findByIdAndUpdate(appointment.slot, {
    $set: { isBooked: false, currentAppointment: null }
  });

  res.status(200).json({
    success: true,
    message: 'Appointment cancelled and time slot released.',
    appointment
  });
});

export const getFacultyAppointments = asyncHandler(async (req, res) => {
  const { status } = req.query;
  const filter = { faculty: req.user._id };

  if (status && status !== 'All') {
    filter.status = status;
  }

  const appointments = await Appointment.find(filter)
    .populate('student', 'name email department studentId')
    .sort({ date: 1, startTime: 1, createdAt: -1 })
    .lean();

  res.status(200).json({
    success: true,
    count: appointments.length,
    appointments
  });
});

export const updateAppointmentStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { status, remarks = '' } = req.body;

  if (!isValidObjectId(id)) {
    throw new AppError('Invalid appointment ID.', 400);
  }

  if (!['Accepted', 'Rejected', 'Completed'].includes(status)) {
    throw new AppError('Status must be Accepted, Rejected, or Completed.', 400);
  }

  const appointment = await Appointment.findOne({ _id: id, faculty: req.user._id });
  if (!appointment) {
    throw new AppError('Appointment not found.', 404);
  }

  const allowedTransitions = {
    Pending: ['Accepted', 'Rejected'],
    Accepted: ['Completed']
  };

  const validNext = allowedTransitions[appointment.status] || [];
  if (!validNext.includes(status)) {
    throw new AppError(
      `Cannot transition appointment from '${appointment.status}' to '${status}'.`,
      400
    );
  }

  appointment.status = status;
  if (typeof remarks === 'string' && remarks.trim()) {
    appointment.facultyRemarks = remarks.trim();
  }

  if (status === 'Completed') {
    appointment.completedAt = new Date();
  }

  if ((status === 'Accepted' || status === 'Rejected') && appointment.isEscalated && !appointment.escalationResolved) {
    appointment.escalationResolved = true;
    appointment.escalationResolvedAt = new Date();
    appointment.adminResolutionNote = `Resolved when faculty marked appointment as ${status}.`;
  }

  await appointment.save();

  // Release the slot back for other students if faculty rejects the request
  if (status === 'Rejected') {
    await AvailabilitySlot.findByIdAndUpdate(appointment.slot, {
      $set: { isBooked: false, currentAppointment: null }
    });
  }

  const populated = await Appointment.findById(appointment._id)
    .populate('student', 'name email department studentId')
    .populate('faculty', 'name email department designation officeRoom');

  res.status(200).json({
    success: true,
    message:
      status === 'Rejected'
        ? 'Appointment rejected and slot released for other students.'
        : `Appointment marked as ${status}.`,
    appointment: populated
  });
});

export const rateAppointment = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { rating, feedback = '' } = req.body;

  if (!isValidObjectId(id)) {
    throw new AppError('Invalid appointment ID.', 400);
  }

  const numericRating = Number(rating);
  if (!Number.isInteger(numericRating) || numericRating < 1 || numericRating > 5) {
    throw new AppError('Rating must be a whole number between 1 and 5.', 400);
  }

  const appointment = await Appointment.findOne({ _id: id, student: req.user._id });
  if (!appointment) {
    throw new AppError('Appointment not found.', 404);
  }

  if (appointment.status !== 'Completed') {
    throw new AppError('You can only rate an appointment after it is marked as Completed.', 400);
  }

  if (appointment.rating !== null) {
    throw new AppError('You have already submitted a rating for this appointment.', 409);
  }

  appointment.rating = numericRating;
  appointment.feedback = typeof feedback === 'string' ? feedback.trim() : '';
  appointment.ratedAt = new Date();
  await appointment.save();

  const updatedFacultyStats = await recalculateFacultyRating(appointment.faculty);

  res.status(200).json({
    success: true,
    message: 'Thank you for your feedback! Rating submitted.',
    appointment,
    facultyRating: updatedFacultyStats
  });
});
