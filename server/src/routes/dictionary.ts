import { Router } from 'express';
import { dictionaryLookup, batchDictionaryLookup } from '../controller/dictionaryController';
import { DictionaryHistory } from '../models/DictionaryHistory';
import { authenticate } from '../middleware/auth';
import { generalLimiter } from '../middleware/rateLimiter';

const router = Router();

// Apply rate limiting
router.use(generalLimiter);

// Apply authentication
router.use(authenticate);

// Dictionary lookup routes
router.get('/lookup', dictionaryLookup);
router.post('/batch-lookup', batchDictionaryLookup);

// Get user dictionary history
router.get('/history', async (req, res) => {
  try {
    const userId = (req as any).user?.id;
    const { limit = 50 } = req.query as any;
    if (!userId) return res.status(401).json({ success: false, message: 'Unauthorized' });
    const items = await DictionaryHistory.find({ userId }).sort({ createdAt: -1 }).limit(Number(limit));
    res.json({ success: true, data: { items } });
  } catch (e: any) {
    res.status(500).json({ success: false, message: e.message || 'Server error' });
  }
});

export default router;

