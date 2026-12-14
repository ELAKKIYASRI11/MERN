import { Router } from 'express';
import {
  bookAppointment,
  cancelAppointment,
  getFacultyAppointments,
  getMyAppointments,
  rateAppointment,
  updateAppointmentStatus
} from '../controllers/appointmentController.js';
import { authorize, protect } from '../middleware/auth.js';

const router = Router();

router.use(protect);

// Student endpoints
router.post('/', authorize('student'), bookAppointment);
router.get('/my', authorize('student'), getMyAppointments);
router.patch('/:id/cancel', authorize('student'), cancelAppointment);
router.post('/:id/rate', authorize('student'), rateAppointment);

// Faculty endpoints
router.get('/faculty', authorize('faculty'), getFacultyAppointments);
router.patch('/:id/status', authorize('faculty'), updateAppointmentStatus);

export default router;
