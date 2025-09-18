import { Router } from 'express';
import { verifyFirebaseToken, refreshUserData } from '../controller/authController';
import { authenticate } from '../middleware/auth';
import { Router as ExpressRouter } from 'express';
import { authLimiter } from '../middleware/rateLimiter';
import { authValidators } from '../validators';

const router = Router();

// Apply rate limiting to auth routes
router.use(authLimiter);

router.post('/verify-token', verifyFirebaseToken);
router.get('/refresh-user', authenticate, refreshUserData);

export default router;


