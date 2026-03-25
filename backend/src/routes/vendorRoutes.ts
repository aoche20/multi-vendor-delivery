import { Router } from 'express';
import vendorController from '../controllers/vendorController';
import { protect, restrictTo } from '../middleware/auth';

const router = Router();

// Routes publiques
router.get('/', vendorController.getAllVendors.bind(vendorController));
router.get('/pending', protect, restrictTo('admin'), vendorController.getPendingVendors.bind(vendorController));
router.get('/:id', vendorController.getVendorById.bind(vendorController));

// Routes protégées
router.use(protect);

router.post('/', vendorController.createVendor.bind(vendorController));
router.put('/:id', vendorController.updateVendor.bind(vendorController));
router.get('/me/profile', vendorController.getMyVendor.bind(vendorController));
router.put('/:id/approve', restrictTo('admin'), vendorController.approveVendor.bind(vendorController));

export default router;