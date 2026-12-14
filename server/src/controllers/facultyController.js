import Appointment from '../models/Appointment.js';
import AvailabilitySlot from '../models/AvailabilitySlot.js';
import User from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { getTodayDateString, isValidObjectId } from '../utils/validation.js';

export const listFaculty = asyncHandler(async (req, res) => {
  const { search = '', department = '' } = req.query;

  const filter = { role: 'faculty' };

  if (department && department.trim() && department.trim().toLowerCase() !== 'all') {
    filter.department = { $regex: new RegExp(`^${escapeRegex(department.trim())}$`, 'i') };
  }

  if (search && search.trim()) {
    const regex = new RegExp(escapeRegex(search.trim()), 'i');
    filter.$or = [{ name: regex }, { department: regex }, { designation: regex }];
  }

  const facultyList = await User.find(filter)
    .select('name email department designation officeRoom bio averageRating totalRatings createdAt')
    .sort({ averageRating: -1, name: 1 })
    .lean();

  const today = getTodayDateString();
  const facultyIds = facultyList.map((f) => f._id);

  const openSlotCounts = await AvailabilitySlot.aggregate([
    {
      $match: {
        faculty: { $in: facultyIds },
        isBooked: false,
        date: { $gte: today }
      }
    },
    {
      $group: {
        _id: '$faculty',
        availableSlotsCount: { $sum: 1 }
      }
    }
  ]);

  const countMap = new Map(openSlotCounts.map((item) => [String(item._id), item.availableSlotsCount]));

  const data = facultyList.map((f) => ({
    id: f._id,
    name: f.name,
    email: f.email,
    department: f.department,
    designation: f.designation,
    officeRoom: f.officeRoom,
    bio: f.bio,
    averageRating: f.averageRating,
    totalRatings: f.totalRatings,
    availableSlotsCount: countMap.get(String(f._id)) || 0
  }));

  res.status(200).json({
    success: true,
    count: data.length,
    faculty: data
  });
});

export const getDepartments = asyncHandler(async (_req, res) => {
  const departments = await User.distinct('department', {
    role: 'faculty',
    department: { $ne: '' }
  });

  res.status(200).json({
    success: true,
    departments: departments.sort((a, b) => a.localeCompare(b))
  });
});

export const getFacultyById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!isValidObjectId(id)) {
    throw new AppError('Invalid faculty ID.', 400);
  }

  const faculty = await User.findOne({ _id: id, role: 'faculty' })
    .select('name email department designation officeRoom bio averageRating totalRatings')
    .lean();

  if (!faculty) {
    throw new AppError('Faculty member not found.', 404);
  }

  const reviews = await Appointment.find({
    faculty: id,
    rating: { $ne: null }
  })
    .populate('student', 'name department')
    .select('rating feedback ratedAt student date')
    .sort({ ratedAt: -1 })
    .limit(20)
    .lean();

  res.status(200).json({
    success: true,
    faculty: {
      id: faculty._id,
      ...faculty
    },
    reviews
  });
});

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
