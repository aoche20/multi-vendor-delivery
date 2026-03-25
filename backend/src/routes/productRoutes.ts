import { Router } from 'express';
import productController from '../controllers/productController';
import { protect, restrictTo } from '../middleware/auth';

const router = Router();

// Routes publiques
router.get('/', productController.getAllProducts.bind(productController));
router.get('/categories', productController.getCategories.bind(productController));
router.get('/vendor/:vendorId', productController.getProductsByVendor.bind(productController));
router.get('/:id', productController.getProductById.bind(productController));

// Routes protégées
router.use(protect);

router.post('/', restrictTo('vendor', 'admin'), productController.createProduct.bind(productController));
router.put('/:id', restrictTo('vendor', 'admin'), productController.updateProduct.bind(productController));
router.delete('/:id', restrictTo('vendor', 'admin'), productController.deleteProduct.bind(productController));

export default router;