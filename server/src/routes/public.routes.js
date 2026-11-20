import { Router } from 'express';
import { publicCatalog, publicImage } from '../controllers/product.controller.js';
import { asyncHandler } from '../middleware/error.js';

const router = Router();

router.get('/products', asyncHandler(publicCatalog));
router.get('/products/:id/image', asyncHandler(publicImage));

export default router;
