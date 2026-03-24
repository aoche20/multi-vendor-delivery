import { Router } from 'express';
import authController from '../controllers/authController';
import { protect } from '../middleware/auth';

const router = Router();

// Routes publiques
router.post('/register', authController.register.bind(authController));
router.post('/login', authController.login.bind(authController));
router.post('/forgot-password', authController.forgotPassword.bind(authController));
router.post('/reset-password', authController.resetPassword.bind(authController));

// Routes protégées
router.use(protect);
router.get('/me', authController.getMe.bind(authController));
router.post('/logout', authController.logout.bind(authController));
router.put('/change-password', authController.changePassword.bind(authController));
router.put('/profile', authController.updateProfile.bind(authController));

export default router;