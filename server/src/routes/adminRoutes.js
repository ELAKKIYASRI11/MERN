import { Router } from 'express';
import {
  getAllAppointments,
  getDashboardOverview,
  getEscalations,
  getFacultyStatistics,
  resolveEscalation,
  triggerEscalationCheck
} from '../controllers/adminController.js';
import { authorize, protect } from '../middleware/auth.js';

const router = Router();

router.use(protect, authorize('admin'));

router.get('/overview', getDashboardOverview);
router.get('/faculty-stats', getFacultyStatistics);
router.get('/appointments', getAllAppointments);
router.get('/escalations', getEscalations);
router.post('/escalations/check', triggerEscalationCheck);
router.patch('/escalations/:id/resolve', resolveEscalation);

export default router;
