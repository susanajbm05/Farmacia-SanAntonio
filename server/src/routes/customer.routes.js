import { Router } from 'express';
import {
  listCustomers, getCustomer, createCustomer, updateCustomer, addPayment,
} from '../controllers/customer.controller.js';
import { protect, authorize } from '../middleware/auth.js';
import { asyncHandler as h } from '../middleware/error.js';

const router = Router();
router.use(protect);

router.get('/', h(listCustomers));
router.get('/:id', h(getCustomer));
router.post('/', authorize('admin'), h(createCustomer));
router.put('/:id', authorize('admin'), h(updateCustomer));
router.post('/:id/payments', h(addPayment));

export default router;
