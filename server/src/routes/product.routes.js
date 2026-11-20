import { Router } from 'express';
import {
  listProducts, getProduct, createProduct, updateProduct,
  deleteProduct, lowStock, expiringSoon, setImage, removeImage,
} from '../controllers/product.controller.js';
import { protect, authorize } from '../middleware/auth.js';
import { asyncHandler as h } from '../middleware/error.js';

const router = Router();
router.use(protect);

// Rutas fijas antes de /:id
router.get('/alerts/low-stock', h(lowStock));
router.get('/alerts/expiring', h(expiringSoon));

router.get('/', h(listProducts));
router.get('/:id', h(getProduct));
router.post('/', authorize('admin'), h(createProduct));
router.put('/:id', authorize('admin'), h(updateProduct));
router.delete('/:id', authorize('admin'), h(deleteProduct));
router.put('/:id/image', authorize('admin'), h(setImage));
router.delete('/:id/image', authorize('admin'), h(removeImage));

export default router;
