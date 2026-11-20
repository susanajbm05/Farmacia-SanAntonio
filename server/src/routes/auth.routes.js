import { Router } from 'express';
import { login, register, me } from '../controllers/auth.controller.js';
import { protect, authorize } from '../middleware/auth.js';
import { asyncHandler } from '../middleware/error.js';

const router = Router();

router.post('/login', asyncHandler(login));
router.post('/register', protect, authorize('admin'), asyncHandler(register));
router.get('/me', protect, me);

export default router;
