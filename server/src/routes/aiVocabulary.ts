import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import {
  generateVocabularyByLevel,
  generateFullVocabulary,
  getAIVocabularyStats,
  testAPIConnections
} from '../controller/aiVocabularyController';

const router = Router();

// Tất cả routes cần authentication
router.use(authenticate);

// Test API connections (Dictionary, Groq, DeepL)
router.get('/test-connections', testAPIConnections);

// Lấy thống kê AI vocabulary hiện tại
router.get('/stats', getAIVocabularyStats);

// Tạo từ vựng AI theo level cụ thể
router.post('/generate-by-level', generateVocabularyByLevel);

// Tạo từ vựng AI cho tất cả levels (full generation)
router.post('/generate-full', generateFullVocabulary);

export default router;
