import express from 'express';
import { loginUrl, googleCallback, me, logout } from '../controllers/authController.js';
import { requireAuth } from '../middleware/auth.js';
import { authLimiter } from '../middleware/rateLimiter.js';

const router = express.Router();

router.get('/google', authLimiter, loginUrl);
router.get('/google/callback', googleCallback);
router.get('/me', requireAuth, me);
router.post('/logout', requireAuth, logout);

export default router;
