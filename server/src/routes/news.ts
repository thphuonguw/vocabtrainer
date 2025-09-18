import express from "express";
import { 
  getLatestNewsController,
  getNewsByTopicController,
  getNewsByCategoryController,
  searchNewsController,
  analyzeArticleVocabularyController,
  generateVocabularyQuizController,
  generateFlashcardsController,
  assessArticleDifficultyController,
  getAvailableSourcesController
} from "../controller/newsController";
import { authenticate } from "../middleware/auth";

const router = express.Router();

// Tất cả routes đều cần authentication
router.use(authenticate);

/**
 * @swagger
 * /api/news/latest:
 *   get:
 *     summary: Lấy tin tức mới nhất
 *     tags: [News]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: category
 *         schema:
 *           type: string
 *           enum: [business, entertainment, general, health, science, sports, technology]
 *         description: Danh mục tin tức
 *       - in: query
 *         name: country
 *         schema:
 *           type: string
 *           enum: [us, gb, ca, au, de, fr, it, es, in, jp, kr, cn, br, mx, ar, ru, sa, ae, eg, ng, za, ke, ma, tn, dz, ly, sd, et, ug, tz, gh, ci, sn, ml, bf, ne, td, cm, cf, cg, cd, ao, zm, zw, bw, na, sz, ls, mg, mu, sc, km, dj, so, er, ss, bi, rw, ug, tz, ke, et, sd, eg, ly, tn, dz, ma, sn, ml, bf, ne, td, cm, cf, cg, cd, ao, zm, zw, bw, na, sz, ls, mg, mu, sc, km, dj, so, er, ss, bi, rw]
 *         description: Quốc gia
 *       - in: query
 *         name: language
 *         schema:
 *           type: string
 *           enum: [en, ar, de, es, fr, he, it, nl, no, pt, ru, sv, ud, zh]
 *         description: Ngôn ngữ
 *       - in: query
 *         name: pageSize
 *         schema:
 *           type: integer
 *           default: 10
 *         description: Số lượng bài viết mỗi trang
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *         description: Trang hiện tại
 *       - in: query
 *         name: q
 *         schema:
 *           type: string
 *         description: Từ khóa tìm kiếm
 *     responses:
 *       200:
 *         description: Danh sách tin tức mới nhất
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
 *                     articles:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           id:
 *                             type: string
 *                           title:
 *                             type: string
 *                           description:
 *                             type: string
 *                           content:
 *                             type: string
 *                           source:
 *                             type: string
 *                           publishedAt:
 *                             type: string
 *                           url:
 *                             type: string
 *                           urlToImage:
 *                             type: string
 *                           wordCount:
 *                             type: number
 *                           difficulty:
 *                             type: string
 *                             enum: [beginner, intermediate, advanced]
 *                           estimatedReadTime:
 *                             type: number
 *                     pagination:
 *                       type: object
 *                       properties:
 *                         page:
 *                           type: number
 *                         pageSize:
 *                           type: number
 *                         total:
 *                           type: number
 *       401:
 *         description: Chưa đăng nhập
 *       500:
 *         description: Lỗi server
 */
router.get("/latest", getLatestNewsController);

/**
 * @swagger
 * /api/news/topic/{topic}:
 *   get:
 *     summary: Lấy tin tức theo chủ đề
 *     tags: [News]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: topic
 *         required: true
 *         schema:
 *           type: string
 *         description: Chủ đề tin tức
 *       - in: query
 *         name: pageSize
 *         schema:
 *           type: integer
 *           default: 10
 *         description: Số lượng bài viết
 *     responses:
 *       200:
 *         description: Danh sách tin tức theo chủ đề
 *       400:
 *         description: Thiếu chủ đề
 *       401:
 *         description: Chưa đăng nhập
 *       500:
 *         description: Lỗi server
 */
router.get("/topic/:topic", getNewsByTopicController);

/**
 * @swagger
 * /api/news/category/{category}:
 *   get:
 *     summary: Lấy tin tức theo danh mục
 *     tags: [News]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: category
 *         required: true
 *         schema:
 *           type: string
 *           enum: [business, entertainment, general, health, science, sports, technology]
 *         description: Danh mục tin tức
 *       - in: query
 *         name: pageSize
 *         schema:
 *           type: integer
 *           default: 10
 *         description: Số lượng bài viết
 *     responses:
 *       200:
 *         description: Danh sách tin tức theo danh mục
 *       400:
 *         description: Thiếu danh mục
 *       401:
 *         description: Chưa đăng nhập
 *       500:
 *         description: Lỗi server
 */
router.get("/category/:category", getNewsByCategoryController);

/**
 * @swagger
 * /api/news/search:
 *   get:
 *     summary: Tìm kiếm tin tức
 *     tags: [News]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: q
 *         required: true
 *         schema:
 *           type: string
 *         description: Từ khóa tìm kiếm
 *       - in: query
 *         name: pageSize
 *         schema:
 *           type: integer
 *           default: 10
 *         description: Số lượng bài viết
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *         description: Trang hiện tại
 *       - in: query
 *         name: from
 *         schema:
 *           type: string
 *           format: date
 *         description: Từ ngày (YYYY-MM-DD)
 *       - in: query
 *         name: to
 *         schema:
 *           type: string
 *           format: date
 *         description: Đến ngày (YYYY-MM-DD)
 *     responses:
 *       200:
 *         description: Kết quả tìm kiếm tin tức
 *       400:
 *         description: Thiếu từ khóa tìm kiếm
 *       401:
 *         description: Chưa đăng nhập
 *       500:
 *         description: Lỗi server
 */
router.get("/search", searchNewsController);

/**
 * @swagger
 * /api/news/analyze-vocabulary:
 *   post:
 *     summary: Phân tích từ vựng từ bài báo
 *     tags: [News]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - articleId
 *               - title
 *               - content
 *             properties:
 *               articleId:
 *                 type: string
 *                 description: ID bài báo
 *               title:
 *                 type: string
 *                 description: Tiêu đề bài báo
 *               content:
 *                 type: string
 *                 description: Nội dung bài báo
 *     responses:
 *       200:
 *         description: Kết quả phân tích từ vựng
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
 *                     articleId:
 *                       type: string
 *                     totalWords:
 *                       type: number
 *                     vocabularyItems:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           word:
 *                             type: string
 *                           definition:
 *                             type: string
 *                           pronunciation:
 *                             type: string
 *                           partOfSpeech:
 *                             type: string
 *                           cefrLevel:
 *                             type: string
 *                             enum: [A1, A2, B1, B2, C1, C2]
 *                           difficulty:
 *                             type: string
 *                             enum: [easy, medium, hard]
 *                           context:
 *                             type: string
 *                           example:
 *                             type: string
 *                           synonyms:
 *                             type: array
 *                             items:
 *                               type: string
 *                           antonyms:
 *                             type: array
 *                             items:
 *                               type: string
 *                           relatedWords:
 *                             type: array
 *                             items:
 *                               type: string
 *                           frequency:
 *                             type: number
 *                           position:
 *                             type: number
 *                     difficulty:
 *                       type: string
 *                       enum: [beginner, intermediate, advanced]
 *                     estimatedStudyTime:
 *                       type: number
 *                     topics:
 *                       type: array
 *                       items:
 *                         type: string
 *                     keyPhrases:
 *                       type: array
 *                       items:
 *                         type: string
 *       400:
 *         description: Dữ liệu đầu vào không hợp lệ
 *       401:
 *         description: Chưa đăng nhập
 *       500:
 *         description: Lỗi server
 */
router.post("/analyze-vocabulary", analyzeArticleVocabularyController);

/**
 * @swagger
 * /api/news/generate-quiz:
 *   post:
 *     summary: Tạo quiz từ danh sách từ vựng
 *     tags: [News]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - vocabularyItems
 *             properties:
 *               vocabularyItems:
 *                 type: array
 *                 items:
 *                   type: object
 *                   properties:
 *                     word:
 *                       type: string
 *                     definition:
 *                       type: string
 *                     cefrLevel:
 *                       type: string
 *                     difficulty:
 *                       type: string
 *     responses:
 *       200:
 *         description: Quiz được tạo thành công
 *       400:
 *         description: Dữ liệu đầu vào không hợp lệ
 *       401:
 *         description: Chưa đăng nhập
 *       500:
 *         description: Lỗi server
 */
router.post("/generate-quiz", generateVocabularyQuizController);

/**
 * @swagger
 * /api/news/generate-flashcards:
 *   post:
 *     summary: Tạo flashcards từ danh sách từ vựng
 *     tags: [News]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - vocabularyItems
 *             properties:
 *               vocabularyItems:
 *                 type: array
 *                 items:
 *                   type: object
 *                   properties:
 *                     word:
 *                       type: string
 *                     definition:
 *                       type: string
 *                     pronunciation:
 *                       type: string
 *                     partOfSpeech:
 *                       type: string
 *                     cefrLevel:
 *                       type: string
 *                     difficulty:
 *                       type: string
 *                     example:
 *                       type: string
 *     responses:
 *       200:
 *         description: Flashcards được tạo thành công
 *       400:
 *         description: Dữ liệu đầu vào không hợp lệ
 *       401:
 *         description: Chưa đăng nhập
 *       500:
 *         description: Lỗi server
 */
router.post("/generate-flashcards", generateFlashcardsController);

/**
 * @swagger
 * /api/news/assess-difficulty:
 *   post:
 *     summary: Đánh giá độ khó của bài báo
 *     tags: [News]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - vocabularyItems
 *             properties:
 *               vocabularyItems:
 *                 type: array
 *                 items:
 *                   type: object
 *                   properties:
 *                     word:
 *                       type: string
 *                     cefrLevel:
 *                       type: string
 *                     difficulty:
 *                       type: string
 *     responses:
 *       200:
 *         description: Đánh giá độ khó thành công
 *       400:
 *         description: Dữ liệu đầu vào không hợp lệ
 *       401:
 *         description: Chưa đăng nhập
 *       500:
 *         description: Lỗi server
 */
router.post("/assess-difficulty", assessArticleDifficultyController);

/**
 * @swagger
 * /api/news/sources:
 *   get:
 *     summary: Lấy danh sách nguồn tin có sẵn
 *     tags: [News]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Danh sách nguồn tin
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
 *                     sources:
 *                       type: array
 *                       items:
 *                         type: object
 *                         properties:
 *                           id:
 *                             type: string
 *                           name:
 *                             type: string
 *                           category:
 *                             type: string
 *       401:
 *         description: Chưa đăng nhập
 *       500:
 *         description: Lỗi server
 */
router.get("/sources", getAvailableSourcesController);

export default router;
