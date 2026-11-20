import { Router } from 'express';
import { dashboard } from '../controllers/report.controller.js';
import { protect, authorize } from '../middleware/auth.js';
import { asyncHandler as h } from '../middleware/error.js';

const router = Router();
router.use(protect, authorize('admin'));

router.get('/dashboard', h(dashboard));

export default router;
