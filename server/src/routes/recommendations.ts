import { Router } from 'express';
import { 
  getRecommendations, 
  updateTopicProgress, 
  getUserLearningStats 
} from '../controller/recommendationsController';
import { authenticate } from '../middleware/auth';
import { generalLimiter } from '../middleware/rateLimiter';

const router = Router();

// Apply authentication and rate limiting
router.use(authenticate);
router.use(generalLimiter);

// Get personalized topic recommendations
router.get('/', getRecommendations);

// Update user learning progress
router.post('/progress', updateTopicProgress);

// Get user learning statistics
router.get('/stats', getUserLearningStats);

export default router;
