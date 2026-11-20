import { Router } from 'express';
import { createSale, listSales, voidSale } from '../controllers/sale.controller.js';
import { protect, authorize } from '../middleware/auth.js';
import { asyncHandler as h } from '../middleware/error.js';

const router = Router();
router.use(protect);

router.get('/', h(listSales));
router.post('/', h(createSale));
router.post('/:id/void', authorize('admin'), h(voidSale));

export default router;
