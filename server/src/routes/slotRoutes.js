import { Router } from 'express';
import {
  createSlots,
  deleteSlot,
  getFacultyAvailableSlots,
  getMySlots
} from '../controllers/slotController.js';
import { authorize, protect } from '../middleware/auth.js';

const router = Router();

router.get('/faculty/:facultyId', getFacultyAvailableSlots);

router.use(protect, authorize('faculty'));
router.post('/', createSlots);
router.get('/me', getMySlots);
router.delete('/:id', deleteSlot);

export default router;
