import mongoose from 'mongoose';
import Appointment from '../models/Appointment.js';
import User from '../models/User.js';

export async function recalculateFacultyRating(facultyId) {
  const objectId = new mongoose.Types.ObjectId(facultyId);
  const stats = await Appointment.aggregate([
    {
      $match: {
        faculty: objectId,
        rating: { $ne: null }
      }
    },
    {
      $group: {
        _id: '$faculty',
        avgRating: { $avg: '$rating' },
        count: { $sum: 1 }
      }
    }
  ]);

  const averageRating = stats.length > 0 ? Math.round(stats[0].avgRating * 100) / 100 : 0;
  const totalRatings = stats.length > 0 ? stats[0].count : 0;

  await User.findByIdAndUpdate(facultyId, {
    $set: { averageRating, totalRatings }
  });

  return { averageRating, totalRatings };
}
