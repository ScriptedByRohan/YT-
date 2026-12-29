import express from 'express';
import {
  generate,
  history,
  getOne,
  remove,
  deleteAllData,
} from '../controllers/roastController.js';
import { requireAuth } from '../middleware/auth.js';
import { aiLimiter } from '../middleware/rateLimiter.js';

const router = express.Router();

router.post('/generate', requireAuth, aiLimiter, generate);
router.get('/history', requireAuth, history);
router.get('/:id', requireAuth, getOne);
router.delete('/:id', requireAuth, remove);
router.delete('/user/data', requireAuth, deleteAllData);

export default router;
