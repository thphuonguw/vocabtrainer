import express from "express";
import multer from "multer";
import { 
	scoreWordPronunciation, 
	getPronunciationHistory, 
	getPronunciationStats, 
	getWordPronunciationScore,
	generatePracticeParagraph,
	scoreParagraphPronunciationController,
	getPronunciationTips
} from "../controller/pronunciationController";
import { authenticate } from "../middleware/auth";

const router = express.Router();

// Cấu hình multer cho upload audio files
const upload = multer({
	storage: multer.memoryStorage(),
	limits: {
		fileSize: 10 * 1024 * 1024, // 10MB limit
	},
	fileFilter: (req, file, cb) => {
		// Chỉ chấp nhận audio files
		if (file.mimetype.startsWith('audio/')) {
			cb(null, true);
		} else {
			cb(new Error('Chỉ chấp nhận file audio'));
		}
	}
});

// Tất cả routes đều cần authentication
router.use(authenticate);

/**
 * @swagger
 * /api/pronunciation/score:
 *   post:
 *     summary: Chấm điểm phát âm cho một từ
 *     tags: [Pronunciation]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required:
 *               - word
 *               - audio
 *             properties:
 *               word:
 *                 type: string
 *                 description: Từ cần chấm điểm phát âm
 *               audio:
 *                 type: string
 *                 format: binary
 *                 description: File audio (mp3, wav, webm, etc.)
 *     responses:
 *       200:
 *         description: Kết quả chấm điểm phát âm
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
 *                     scoreId:
 *                       type: string
 *                     word:
 *                       type: string
 *                     accuracy:
 *                       type: number
 *                     transcript:
 *                       type: string
 *                     confidence:
 *                       type: number
 *                     feedback:
 *                       type: string
 *                     overallRating:
 *                       type: string
 *                       enum: [excellent, good, needs_improvement, poor]
 *                     attempts:
 *                       type: number
 *                     bestScore:
 *                       type: number
 *       400:
 *         description: Dữ liệu đầu vào không hợp lệ
 *       401:
 *         description: Chưa đăng nhập
 *       500:
 *         description: Lỗi server
 */
router.post("/score", upload.single('audio'), scoreWordPronunciation);

/**
 * @swagger
 * /api/pronunciation/history:
 *   get:
 *     summary: Lấy lịch sử chấm điểm phát âm
 *     tags: [Pronunciation]
 *     security:
 *       - bearerAuth: []
 *     parameters:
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
 *           default: 10
 *         description: Số lượng kết quả mỗi trang
 *       - in: query
 *         name: word
 *         schema:
 *           type: string
 *         description: Lọc theo từ cụ thể
 *     responses:
 *       200:
 *         description: Danh sách lịch sử phát âm
 *       401:
 *         description: Chưa đăng nhập
 *       500:
 *         description: Lỗi server
 */
router.get("/history", getPronunciationHistory);

/**
 * @swagger
 * /api/pronunciation/stats:
 *   get:
 *     summary: Lấy thống kê phát âm của người dùng
 *     tags: [Pronunciation]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Thống kê phát âm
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
 *                     totalAttempts:
 *                       type: number
 *                     averageAccuracy:
 *                       type: number
 *                     ratingDistribution:
 *                       type: object
 *                     mostPracticedWords:
 *                       type: array
 *                     recentProgress:
 *                       type: array
 *       401:
 *         description: Chưa đăng nhập
 *       500:
 *         description: Lỗi server
 */
router.get("/stats", getPronunciationStats);

/**
 * @swagger
 * /api/pronunciation/word/{word}:
 *   get:
 *     summary: Lấy kết quả phát âm cho một từ cụ thể
 *     tags: [Pronunciation]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: word
 *         required: true
 *         schema:
 *           type: string
 *         description: Từ cần lấy kết quả
 *     responses:
 *       200:
 *         description: Kết quả phát âm của từ
 *       404:
 *         description: Chưa có kết quả phát âm cho từ này
 *       401:
 *         description: Chưa đăng nhập
 *       500:
 *         description: Lỗi server
 */
router.get("/word/:word", getWordPronunciationScore);

/**
 * @swagger
 * /api/pronunciation/generate-paragraph:
 *   post:
 *     summary: Tạo đoạn văn ngắn bằng AI cho luyện phát âm
 *     tags: [Pronunciation]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               topic:
 *                 type: string
 *                 description: Chủ đề đoạn văn
 *                 example: "cuộc sống hàng ngày"
 *               difficulty:
 *                 type: string
 *                 enum: [beginner, intermediate, advanced]
 *                 default: intermediate
 *                 description: Độ khó đoạn văn
 *               length:
 *                 type: string
 *                 enum: [short, medium, long]
 *                 default: short
 *                 description: Độ dài đoạn văn
 *     responses:
 *       200:
 *         description: Đoạn văn được tạo thành công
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
 *                     paragraph:
 *                       type: string
 *                     topic:
 *                       type: string
 *                     difficulty:
 *                       type: string
 *                     length:
 *                       type: string
 *                     wordCount:
 *                       type: number
 *       401:
 *         description: Chưa đăng nhập
 *       500:
 *         description: Lỗi server
 */
router.post("/generate-paragraph", generatePracticeParagraph);

/**
 * @swagger
 * /api/pronunciation/score-paragraph:
 *   post:
 *     summary: Chấm điểm phát âm cho đoạn văn dài
 *     tags: [Pronunciation]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required:
 *               - paragraph
 *               - audio
 *             properties:
 *               paragraph:
 *                 type: string
 *                 description: Đoạn văn cần chấm điểm phát âm
 *               audio:
 *                 type: string
 *                 format: binary
 *                 description: File audio (mp3, wav, webm, etc.)
 *     responses:
 *       200:
 *         description: Kết quả chấm điểm phát âm đoạn văn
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
 *                     scoreId:
 *                       type: string
 *                     paragraph:
 *                       type: string
 *                     accuracy:
 *                       type: number
 *                     transcript:
 *                       type: string
 *                     confidence:
 *                       type: number
 *                     feedback:
 *                       type: string
 *                     overallRating:
 *                       type: string
 *                       enum: [excellent, good, needs_improvement, poor]
 *                     pronunciationDetails:
 *                       type: object
 *                     wordTimestamps:
 *                       type: array
 *       400:
 *         description: Dữ liệu đầu vào không hợp lệ
 *       401:
 *         description: Chưa đăng nhập
 *       500:
 *         description: Lỗi server
 */
router.post("/score-paragraph", upload.single('audio'), scoreParagraphPronunciationController);

/**
 * @swagger
 * /api/pronunciation/tips:
 *   get:
 *     summary: Lấy thông tin phát âm nâng cao cho một từ
 *     tags: [Pronunciation]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: word
 *         required: true
 *         schema:
 *           type: string
 *         description: Từ cần lấy thông tin phát âm
 *       - in: query
 *         name: phonetic
 *         schema:
 *           type: string
 *         description: Phiên âm của từ (tùy chọn)
 *       - in: query
 *         name: level
 *         schema:
 *           type: string
 *           enum: [A1, A2, B1, B2, C1, C2]
 *         description: Trình độ của từ (tùy chọn)
 *     responses:
 *       200:
 *         description: Thông tin phát âm nâng cao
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
 *                     phonetic:
 *                       type: string
 *                     pronunciationTips:
 *                       type: array
 *                       items:
 *                         type: string
 *                     commonMistakes:
 *                       type: array
 *                       items:
 *                         type: string
 *                     practiceSentences:
 *                       type: array
 *                       items:
 *                         type: string
 *                     difficultyLevel:
 *                       type: string
 *                       enum: [beginner, intermediate, advanced]
 *                     audioTips:
 *                       type: string
 *       400:
 *         description: Dữ liệu đầu vào không hợp lệ
 *       401:
 *         description: Chưa đăng nhập
 *       500:
 *         description: Lỗi server
 */
router.get("/tips", getPronunciationTips);

export default router;
