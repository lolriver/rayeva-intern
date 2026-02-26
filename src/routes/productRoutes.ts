import { Router } from 'express';
import { categorizeProduct, getAllProducts } from '../controllers/categoryController';

const router = Router();

/**
 * POST /api/products/categorize
 * Body: { productName, description, materials?, brand? }
 */
router.post('/categorize', categorizeProduct);

/**
 * GET /api/products
 * Returns all products stored in the DB.
 */
router.get('/', getAllProducts);

export default router;
