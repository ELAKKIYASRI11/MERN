import Appointment from '../models/Appointment.js';
import AvailabilitySlot from '../models/AvailabilitySlot.js';
import EscalationLog from '../models/EscalationLog.js';
import User from '../models/User.js';
import { runEscalationCheck } from '../services/escalationService.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { isValidObjectId } from '../utils/validation.js';

export const getDashboardOverview = asyncHandler(async (_req, res) => {
  const [
    statusCounts,
    ratingAgg,
    escalatedOpenCount,
    escalatedTotalCount,
    totalFaculty,
    totalStudents,
    lastEscalationLog
  ] = await Promise.all([
    Appointment.aggregate([
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      }
    ]),
    Appointment.aggregate([
      { $match: { rating: { $ne: null } } },
      {
        $group: {
          _id: null,
          avgRating: { $avg: '$rating' },
          totalRatings: { $sum: 1 }
        }
      }
    ]),
    Appointment.countDocuments({ isEscalated: true, escalationResolved: false }),
    Appointment.countDocuments({ isEscalated: true }),
    User.countDocuments({ role: 'faculty' }),
    User.countDocuments({ role: 'student' }),
    EscalationLog.findOne().sort({ checkedAt: -1 }).lean()
  ]);

  const countsByStatus = {
    Pending: 0,
    Accepted: 0,
    Rejected: 0,
    Completed: 0,
    Cancelled: 0
  };

  let totalAppointments = 0;
  for (const item of statusCounts) {
    countsByStatus[item._id] = item.count;
    totalAppointments += item.count;
  }

  const overallAverageRating =
    ratingAgg.length > 0 ? Math.round(ratingAgg[0].avgRating * 100) / 100 : 0;
  const totalRatingsSubmitted = ratingAgg.length > 0 ? ratingAgg[0].totalRatings : 0;

  res.status(200).json({
    success: true,
    metrics: {
      totalAppointments,
      ...countsByStatus,
      escalatedOpenCount,
      escalatedTotalCount,
      totalFaculty,
      totalStudents,
      overallAverageRating,
      totalRatingsSubmitted,
      lastEscalationCheck: lastEscalationLog || null
    }
  });
});

export const getFacultyStatistics = asyncHandler(async (_req, res) => {
  const [facultyList, appointmentStats] = await Promise.all([
    User.find({ role: 'faculty' })
      .select('name email department designation officeRoom averageRating totalRatings')
      .sort({ name: 1 })
      .lean(),
    Appointment.aggregate([
      {
        $group: {
          _id: '$faculty',
          totalAppointments: { $sum: 1 },
          pendingCount: {
            $sum: { $cond: [{ $eq: ['$status', 'Pending'] }, 1, 0] }
          },
          acceptedCount: {
            $sum: { $cond: [{ $eq: ['$status', 'Accepted'] }, 1, 0] }
          },
          completedCount: {
            $sum: { $cond: [{ $eq: ['$status', 'Completed'] }, 1, 0] }
          },
          rejectedCount: {
            $sum: { $cond: [{ $eq: ['$status', 'Rejected'] }, 1, 0] }
          },
          escalatedOpenCount: {
            $sum: {
              $cond: [
                { $and: [{ $eq: ['$isEscalated', true] }, { $eq: ['$escalationResolved', false] }] },
                1,
                0
              ]
            }
          }
        }
      }
    ])
  ]);

  const statsMap = new Map(appointmentStats.map((item) => [String(item._id), item]));

  const facultyStats = facultyList.map((f) => {
    const stat = statsMap.get(String(f._id)) || {};
    return {
      id: f._id,
      name: f.name,
      email: f.email,
      department: f.department,
      designation: f.designation,
      officeRoom: f.officeRoom,
      averageRating: f.averageRating,
      totalRatings: f.totalRatings,
      totalAppointments: stat.totalAppointments || 0,
      pendingCount: stat.pendingCount || 0,
      acceptedCount: stat.acceptedCount || 0,
      completedCount: stat.completedCount || 0,
      rejectedCount: stat.rejectedCount || 0,
      escalatedOpenCount: stat.escalatedOpenCount || 0
    };
  });

  res.status(200).json({
    success: true,
    facultyStats
  });
});

export const getAllAppointments = asyncHandler(async (req, res) => {
  const { status, facultyId, escalatedOnly } = req.query;
  const filter = {};

  if (status && status !== 'All') {
    filter.status = status;
  }
  if (facultyId && isValidObjectId(facultyId)) {
    filter.faculty = facultyId;
  }
  if (escalatedOnly === 'true') {
    filter.isEscalated = true;
  }

  const appointments = await Appointment.find(filter)
    .populate('student', 'name email department studentId')
    .populate('faculty', 'name email department designation')
    .sort({ createdAt: -1 })
    .limit(200)
    .lean();

  res.status(200).json({
    success: true,
    count: appointments.length,
    appointments
  });
});

export const getEscalations = asyncHandler(async (req, res) => {
  const { includeResolved = 'true' } = req.query;
  const filter = { isEscalated: true };
  if (includeResolved !== 'true') {
    filter.escalationResolved = false;
  }

  const [escalatedAppointments, recentLogs] = await Promise.all([
    Appointment.find(filter)
      .populate('student', 'name email department studentId')
      .populate('faculty', 'name email department designation officeRoom')
      .sort({ escalationResolved: 1, escalatedAt: -1 })
      .lean(),
    EscalationLog.find()
      .populate('triggeredByUser', 'name email')
      .sort({ checkedAt: -1 })
      .limit(10)
      .lean()
  ]);

  res.status(200).json({
    success: true,
    count: escalatedAppointments.length,
    escalations: escalatedAppointments,
    recentLogs
  });
});

export const triggerEscalationCheck = asyncHandler(async (req, res) => {
  const result = await runEscalationCheck({
    triggeredBy: 'manual',
    triggeredByUser: req.user._id
  });

  res.status(200).json({
    success: true,
    message:
      result.flaggedCount > 0
        ? `Check complete: flagged ${result.flaggedCount} overdue pending appointment(s).`
        : 'Check complete: no new overdue pending appointments found.',
    result
  });
});

export const resolveEscalation = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { resolutionNote = '', action = 'resolve-only' } = req.body;

  if (!isValidObjectId(id)) {
    throw new AppError('Invalid appointment ID.', 400);
  }

  if (!['resolve-only', 'force-reject'].includes(action)) {
    throw new AppError("Action must be 'resolve-only' or 'force-reject'.", 400);
  }

  const trimmedNote = typeof resolutionNote === 'string' ? resolutionNote.trim() : '';
  if (trimmedNote.length < 3) {
    throw new AppError('Please provide an administrative resolution note (min 3 characters).', 400);
  }

  const appointment = await Appointment.findById(id);
  if (!appointment) {
    throw new AppError('Appointment not found.', 404);
  }

  if (!appointment.isEscalated) {
    throw new AppError('This appointment is not flagged for escalation.', 400);
  }

  if (appointment.escalationResolved) {
    throw new AppError('This escalation has already been resolved.', 409);
  }

  if (action === 'force-reject' && appointment.status === 'Pending') {
    appointment.status = 'Rejected';
    appointment.facultyRemarks = appointment.facultyRemarks
      ? `${appointment.facultyRemarks} | Admin: ${trimmedNote}`
      : `Admin escalation closure: ${trimmedNote}`;

    await AvailabilitySlot.findByIdAndUpdate(appointment.slot, {
      $set: { isBooked: false, currentAppointment: null }
    });
  }

  appointment.escalationResolved = true;
  appointment.escalationResolvedAt = new Date();
  appointment.adminResolutionNote = trimmedNote;
  await appointment.save();

  const populated = await Appointment.findById(appointment._id)
    .populate('student', 'name email department studentId')
    .populate('faculty', 'name email department designation');

  res.status(200).json({
    success: true,
    message:
      action === 'force-reject'
        ? 'Escalation resolved and pending appointment rejected (slot released).'
        : 'Escalation marked as resolved.',
    appointment: populated
  });
});
