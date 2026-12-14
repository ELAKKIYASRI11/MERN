import { Router } from 'express';
import {
  getDepartments,
  getFacultyById,
  listFaculty
} from '../controllers/facultyController.js';

const router = Router();

router.get('/', listFaculty);
router.get('/departments', getDepartments);
router.get('/:id', getFacultyById);

export default router;
