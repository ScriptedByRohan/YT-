import express from 'express';
import {
  connectUrl,
  youtubeCallback,
  status,
  preview,
  refresh,
  disconnect,
} from '../controllers/youtubeController.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();

router.get('/connect', requireAuth, connectUrl);
router.get('/callback', youtubeCallback);
router.get('/status', requireAuth, status);
router.get('/preview', requireAuth, preview);
router.post('/refresh', requireAuth, refresh);
router.post('/disconnect', requireAuth, disconnect);

export default router;
