import { Router } from 'express';
import { OptimizedVocabularyController } from '../controller/vocabularyControllerOptimized';
import { authenticateToken } from '../middleware/auth';

const router = Router();

// Tất cả routes đều cần authentication
router.use(authenticateToken);

/**
 * @route POST /api/vocabulary/optimized/extract
 * @desc Trích xuất từ vựng từ văn bản với tối ưu hóa
 * @access Private
 */
router.post('/extract', OptimizedVocabularyController.extractVocabularyFromText);

/**
 * @route GET /api/vocabulary/optimized/user
 * @desc Lấy danh sách từ vựng của user với cache
 * @access Private
 */
router.get('/user', OptimizedVocabularyController.getUserVocabularies);

/**
 * @route POST /api/vocabulary/optimized/save/:vocabularyId
 * @desc Lưu từ vựng vào bộ từ cá nhân
 * @access Private
 */
router.post('/save/:vocabularyId', OptimizedVocabularyController.saveVocabulary);

/**
 * @route DELETE /api/vocabulary/optimized/remove/:vocabularyId
 * @desc Xóa từ vựng khỏi bộ từ cá nhân
 * @access Private
 */
router.delete('/remove/:vocabularyId', OptimizedVocabularyController.removeVocabulary);

/**
 * @route POST /api/vocabulary/optimized/quick-add
 * @desc Thêm nhanh từ vựng (Ctrl+L popup)
 * @access Private
 */
router.post('/quick-add', OptimizedVocabularyController.addVocabularyQuick);

/**
 * @route GET /api/vocabulary/optimized/cache-stats
 * @desc Lấy thống kê cache
 * @access Private
 */
router.get('/cache-stats', OptimizedVocabularyController.getCacheStats);

/**
 * @route DELETE /api/vocabulary/optimized/clear-cache
 * @desc Xóa cache cho user
 * @access Private
 */
router.delete('/clear-cache', OptimizedVocabularyController.clearUserCache);

export default router;

