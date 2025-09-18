import express from 'express';
import { authenticate } from '../middleware/auth';
import {
  getTopics,
  getVocabularyByTopic,
  updateVocabularyProgress,
  getTopicProgress,
  createTopic,
  generateTopicVocabulary,
  getWordsForReview,
  ingestVocabularyForUser
} from '../controller/topicController';

const router = express.Router();

/**
 * @swagger
 * components:
 *   schemas:
 *     Topic:
 *       type: object
 *       properties:
 *         _id:
 *           type: string
 *         name:
 *           type: string
 *         nameVi:
 *           type: string
 *         description:
 *           type: string
 *         descriptionVi:
 *           type: string
 *         icon:
 *           type: string
 *         color:
 *           type: string
 *         level:
 *           type: string
 *           enum: [A1, A2, B1, B2, C1, C2]
 *         difficulty:
 *           type: string
 *           enum: [beginner, intermediate, advanced]
 *         vocabularyCount:
 *           type: number
 *         userProgress:
 *           type: object
 *           properties:
 *             completionPercentage:
 *               type: number
 *             completionStatus:
 *               type: string
 *               enum: [not_started, in_progress, completed]
 *             masteredCount:
 *               type: number
 *             lastAccess:
 *               type: string
 *               format: date-time
 *     
 *     Vocabulary:
 *       type: object
 *       properties:
 *         _id:
 *           type: string
 *         word:
 *           type: string
 *         phonetic:
 *           type: string
 *         audioUrl:
 *           type: string
 *         meanings:
 *           type: array
 *           items:
 *             type: object
 *             properties:
 *               partOfSpeech:
 *                 type: string
 *               definition:
 *                 type: string
 *               example:
 *                 type: string
 *               vi:
 *                 type: object
 *                 properties:
 *                   definition:
 *                     type: string
 *                   example:
 *                     type: string
 *         synonyms:
 *           type: array
 *           items:
 *             type: string
 *         antonyms:
 *           type: array
 *           items:
 *             type: string
 *         level:
 *           type: string
 *         difficulty:
 *           type: string
 *         source:
 *           type: string
 */

/**
 * @swagger
 * /api/topics:
 *   get:
 *     summary: Lấy danh sách tất cả chủ đề
 *     tags: [Topics]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Danh sách chủ đề với tiến độ học tập
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: object
 *                   properties:
 *                     topics:
 *                       type: array
 *                       items:
 *                         $ref: '#/components/schemas/Topic'
 *                     total:
 *                       type: number
 *       401:
 *         description: Chưa đăng nhập
 *       500:
 *         description: Lỗi server
 */
router.get('/', authenticate, getTopics);

/**
 * @swagger
 * /api/topics/{topicId}/vocabulary:
 *   get:
 *     summary: Lấy từ vựng theo chủ đề
 *     tags: [Topics]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: topicId
 *         required: true
 *         schema:
 *           type: string
 *         description: ID của chủ đề
 *       - in: query
 *         name: level
 *         schema:
 *           type: string
 *           enum: [all, A1, A2, B1, B2, C1, C2]
 *         description: Lọc theo level
 *       - in: query
 *         name: difficulty
 *         schema:
 *           type: string
 *           enum: [all, beginner, intermediate, advanced]
 *         description: Lọc theo độ khó
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *         description: Trang hiện tại
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 20
 *         description: Số từ vựng mỗi trang
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Tìm kiếm từ vựng
 *       - in: query
 *         name: source
 *         schema:
 *           type: string
 *           enum: [all, dictionaryapi, groq, manual, seed]
 *         description: Lọc theo nguồn
 *     responses:
 *       200:
 *         description: Danh sách từ vựng theo chủ đề
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: object
 *                   properties:
 *                     topic:
 *                       $ref: '#/components/schemas/Topic'
 *                     vocabulary:
 *                       type: array
 *                       items:
 *                         $ref: '#/components/schemas/Vocabulary'
 *                     userProgress:
 *                       type: object
 *                     pagination:
 *                       type: object
 *                       properties:
 *                         page:
 *                           type: number
 *                         limit:
 *                           type: number
 *                         total:
 *                           type: number
 *                         totalPages:
 *                           type: number
 *       400:
 *         description: ID chủ đề không hợp lệ
 *       404:
 *         description: Không tìm thấy chủ đề
 *       401:
 *         description: Chưa đăng nhập
 *       500:
 *         description: Lỗi server
 */
router.get('/:topicId/vocabulary', authenticate, getVocabularyByTopic);

/**
 * @swagger
 * /api/topics/{topicId}/progress:
 *   get:
 *     summary: Lấy tiến độ học tập của user cho chủ đề
 *     tags: [Topics]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: topicId
 *         required: true
 *         schema:
 *           type: string
 *         description: ID của chủ đề
 *     responses:
 *       200:
 *         description: Tiến độ học tập
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: object
 *                   properties:
 *                     topicId:
 *                       type: string
 *                     topicName:
 *                       type: string
 *                     topicNameVi:
 *                       type: string
 *                     completionPercentage:
 *                       type: number
 *                     completionStatus:
 *                       type: string
 *                     masteredCount:
 *                       type: number
 *                     reviewCount:
 *                       type: number
 *                     learningCount:
 *                       type: number
 *                     totalVocabulary:
 *                       type: number
 *                     lastAccess:
 *                       type: string
 *                       format: date-time
 *                     studyTimeMinutes:
 *                       type: number
 *                     vocabularyProgress:
 *                       type: object
 *       400:
 *         description: ID chủ đề không hợp lệ
 *       404:
 *         description: Không tìm thấy chủ đề
 *       401:
 *         description: Chưa đăng nhập
 *       500:
 *         description: Lỗi server
 */
router.get('/:topicId/progress', authenticate, getTopicProgress);

/**
 * @swagger
 * /api/topics/{topicId}/review:
 *   get:
 *     summary: Lấy từ vựng cần ôn tập
 *     tags: [Topics]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: topicId
 *         required: true
 *         schema:
 *           type: string
 *         description: ID của chủ đề
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *         description: Số từ cần ôn tập
 *     responses:
 *       200:
 *         description: Danh sách từ cần ôn tập
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: object
 *                   properties:
 *                     wordsForReview:
 *                       type: array
 *                       items:
 *                         $ref: '#/components/schemas/Vocabulary'
 *                     total:
 *                       type: number
 *       400:
 *         description: ID chủ đề không hợp lệ
 *       401:
 *         description: Chưa đăng nhập
 *       500:
 *         description: Lỗi server
 */
router.get('/:topicId/review', authenticate, getWordsForReview);

/**
 * @swagger
 * /api/topics/progress/update:
 *   post:
 *     summary: Cập nhật tiến độ học từ vựng
 *     tags: [Topics]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - topicId
 *               - word
 *               - status
 *             properties:
 *               topicId:
 *                 type: string
 *                 description: ID của chủ đề
 *               word:
 *                 type: string
 *                 description: Từ vựng cần cập nhật
 *               status:
 *                 type: string
 *                 enum: [learning, review, mastered]
 *                 description: Trạng thái mới của từ vựng
 *               isCorrect:
 *                 type: boolean
 *                 description: Người dùng trả lời đúng hay sai (optional)
 *               studyTimeSeconds:
 *                 type: number
 *                 description: Thời gian học (giây) (optional)
 *     responses:
 *       200:
 *         description: Cập nhật thành công
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: object
 *                   properties:
 *                     word:
 *                       type: string
 *                     status:
 *                       type: string
 *                     progress:
 *                       type: object
 *                       properties:
 *                         completionPercentage:
 *                           type: number
 *                         completionStatus:
 *                           type: string
 *                         masteredCount:
 *                           type: number
 *                         reviewCount:
 *                           type: number
 *                         learningCount:
 *                           type: number
 *                         totalVocabulary:
 *                           type: number
 *       400:
 *         description: Dữ liệu không hợp lệ
 *       401:
 *         description: Chưa đăng nhập
 *       404:
 *         description: Không tìm thấy từ vựng
 *       500:
 *         description: Lỗi server
 */
router.post('/progress/update', authenticate, updateVocabularyProgress);

/**
 * @swagger
 * /api/topics:
 *   post:
 *     summary: Tạo chủ đề mới (Admin only)
 *     tags: [Topics]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *               - nameVi
 *             properties:
 *               name:
 *                 type: string
 *                 description: Tên chủ đề (tiếng Anh)
 *               nameVi:
 *                 type: string
 *                 description: Tên chủ đề (tiếng Việt)
 *               description:
 *                 type: string
 *                 description: Mô tả (tiếng Anh)
 *               descriptionVi:
 *                 type: string
 *                 description: Mô tả (tiếng Việt)
 *               icon:
 *                 type: string
 *                 description: Icon emoji
 *               color:
 *                 type: string
 *                 description: Màu hex code
 *               level:
 *                 type: string
 *                 enum: [A1, A2, B1, B2, C1, C2]
 *               difficulty:
 *                 type: string
 *                 enum: [beginner, intermediate, advanced]
 *               tags:
 *                 type: array
 *                 items:
 *                   type: string
 *               sortOrder:
 *                 type: number
 *     responses:
 *       201:
 *         description: Tạo chủ đề thành công
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   $ref: '#/components/schemas/Topic'
 *       400:
 *         description: Dữ liệu không hợp lệ hoặc chủ đề đã tồn tại
 *       401:
 *         description: Chưa đăng nhập
 *       500:
 *         description: Lỗi server
 */
router.post('/', authenticate, createTopic);

/**
 * @swagger
 * /api/topics/{topicId}/generate:
 *   post:
 *     summary: Tạo từ vựng cho chủ đề (Admin only)
 *     tags: [Topics]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: topicId
 *         required: true
 *         schema:
 *           type: string
 *         description: ID của chủ đề
 *     requestBody:
 *       required: false
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               targetCount:
 *                 type: number
 *                 default: 10
 *                 description: Số lượng từ vựng mục tiêu
 *               sourceWords:
 *                 type: array
 *                 items:
 *                   type: string
 *                 description: Danh sách từ vựng để thêm vào (optional)
 *     responses:
 *       200:
 *         description: Tạo từ vựng thành công
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: object
 *                   properties:
 *                     topicId:
 *                       type: string
 *                     wordsAdded:
 *                       type: number
 *                     wordsSkipped:
 *                       type: number
 *                     errors:
 *                       type: array
 *                       items:
 *                         type: string
 *       400:
 *         description: ID chủ đề không hợp lệ
 *       401:
 *         description: Chưa đăng nhập
 *       500:
 *         description: Lỗi server
 */
router.post('/:topicId/generate', authenticate, generateTopicVocabulary);

router.post('/ingest', authenticate, ingestVocabularyForUser);

export default router;
