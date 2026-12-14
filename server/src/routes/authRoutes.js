import { Router } from 'express';
import {
  adminLogin,
  getMe,
  login,
  register,
  updateProfile
} from '../controllers/authController.js';
import { protect } from '../middleware/auth.js';

const router = Router();

router.post('/register', register);
router.post('/login', login);
router.post('/admin/login', adminLogin);
router.get('/me', protect, getMe);
router.patch('/me', protect, updateProfile);

export default router;
