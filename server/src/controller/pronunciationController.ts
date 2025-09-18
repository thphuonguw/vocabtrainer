import { Request, Response } from "express";
import { PronunciationScore } from "../models/PronunciationScore";
import { scorePronunciation } from "../services/pronunciationScoring";
import { generatePronunciationPrompt } from "../services/pronunciationPromptService";
import { AuthedRequest } from "../middleware/auth";
import { generateWithGroq } from "../config/groq";
import { generateWithGemini } from "../config/gemini";

/**
 * Chấm điểm phát âm cho một từ
 */
export const scoreWordPronunciation = async (req: AuthedRequest, res: Response): Promise<void> => {
	try {
		const { word } = req.body;
		const userId = req.user?.id;
		const firebaseUid = req.user?.uid;

		if (!word) {
			res.status(400).json({
				success: false,
				message: "Vui lòng cung cấp từ cần chấm điểm"
			});
			return;
		}

		if (!userId || !firebaseUid) {
			res.status(401).json({
				success: false,
				message: "Chưa đăng nhập"
			});
			return;
		}

		// Kiểm tra file audio
		if (!req.file) {
			res.status(400).json({
				success: false,
				message: "Vui lòng cung cấp file audio"
			});
			return;
		}

		// Chấm điểm phát âm
		let pronunciationResult;
		try {
			pronunciationResult = await scorePronunciation(word, req.file.buffer);
		} catch (error: any) {
			console.error("Pronunciation scoring error:", error);
			res.status(400).json({
				success: false,
				message: error.message || "Không thể nhận diện giọng nói. Vui lòng thử lại với âm thanh rõ ràng hơn."
			});
			return;
		}

		// Transcript đã được validate trong service, không cần kiểm tra lại

		// Tìm kiếm kết quả cũ (nếu có)
		const existingScore = await PronunciationScore.findOne({
			userId,
			word: word.toLowerCase()
		});

		let attempts = 1;
		let bestScore = pronunciationResult.accuracy;

		if (existingScore) {
			attempts = existingScore.attempts + 1;
			bestScore = Math.max(existingScore.bestScore, pronunciationResult.accuracy);
		}

		// Lưu hoặc cập nhật kết quả
		const scoreData = {
			userId,
			firebaseUid,
			word: word.toLowerCase(),
			accuracy: pronunciationResult.accuracy,
			transcript: pronunciationResult.transcript,
			confidence: pronunciationResult.confidence,
			feedback: pronunciationResult.feedback,
			overallRating: pronunciationResult.overallRating,
			pronunciationDetails: pronunciationResult.pronunciationDetails,
			attempts,
			bestScore
		};

		const savedScore = existingScore 
			? await PronunciationScore.findByIdAndUpdate(existingScore._id, scoreData, { new: true })
			: await PronunciationScore.create(scoreData);

		if (!savedScore) {
			res.status(500).json({
				success: false,
				message: "Lỗi khi lưu kết quả chấm điểm"
			});
			return;
		}

		res.json({
			success: true,
			data: {
				scoreId: savedScore._id,
				word: savedScore.word,
				accuracy: savedScore.accuracy,
				transcript: savedScore.transcript,
				confidence: savedScore.confidence,
				feedback: savedScore.feedback,
				overallRating: savedScore.overallRating,
				pronunciationDetails: savedScore.pronunciationDetails,
				attempts: savedScore.attempts,
				bestScore: savedScore.bestScore,
				createdAt: savedScore.createdAt
			}
		});

	} catch (error: any) {
		console.error("Score pronunciation error:", error);
		res.status(500).json({
			success: false,
			message: error.message || "Lỗi server khi chấm điểm phát âm"
		});
	}
};

/**
 * Lấy thông tin phát âm nâng cao cho một từ
 */
export const getPronunciationTips = async (req: AuthedRequest, res: Response): Promise<void> => {
	try {
		const { word, phonetic, level } = req.query;
		const userId = req.user?.id;

		if (!word) {
			res.status(400).json({
				success: false,
				message: "Vui lòng cung cấp từ cần lấy thông tin phát âm"
			});
			return;
		}

		if (!userId) {
			res.status(401).json({
				success: false,
				message: "Chưa đăng nhập"
			});
			return;
		}

		// Tạo prompt nâng cao cho phát âm
		const pronunciationTips = await generatePronunciationPrompt(
			word as string,
			phonetic as string,
			level as string
		);

		res.json({
			success: true,
			data: pronunciationTips
		});

	} catch (error: any) {
		console.error("Get pronunciation tips error:", error);
		res.status(500).json({
			success: false,
			message: error.message || "Lỗi server khi lấy thông tin phát âm"
		});
	}
};

/**
 * Lấy lịch sử chấm điểm phát âm của người dùng
 */
export const getPronunciationHistory = async (req: AuthedRequest, res: Response): Promise<void> => {
	try {
		const userId = req.user?.id;
		const firebaseUid = req.user?.uid;
		const { page = 1, limit = 10, word } = req.query;

		if (!userId || !firebaseUid) {
			res.status(401).json({
				success: false,
				message: "Chưa đăng nhập"
			});
			return;
		}

		const query: any = { userId };
		if (word) {
			query.word = { $regex: word, $options: 'i' };
		}

		const skip = (Number(page) - 1) * Number(limit);
		
		const [scores, total] = await Promise.all([
			PronunciationScore.find(query)
				.sort({ createdAt: -1 })
				.skip(skip)
				.limit(Number(limit))
				.select('-__v'),
			PronunciationScore.countDocuments(query)
		]);

		res.json({
			success: true,
			data: {
				scores,
				pagination: {
					page: Number(page),
					limit: Number(limit),
					total,
					pages: Math.ceil(total / Number(limit))
				}
			}
		});

	} catch (error: any) {
		console.error("Get pronunciation history error:", error);
		res.status(500).json({
			success: false,
			message: error.message || "Lỗi server khi lấy lịch sử phát âm"
		});
	}
};

/**
 * Lấy thống kê phát âm của người dùng
 */
export const getPronunciationStats = async (req: AuthedRequest, res: Response): Promise<void> => {
	try {
		const userId = req.user?.id;
		const firebaseUid = req.user?.uid;

		if (!userId || !firebaseUid) {
			res.status(401).json({
				success: false,
				message: "Chưa đăng nhập"
			});
			return;
		}

        // Thống kê tổng quan
        // Tổng lần luyện = tổng trường attempts của tất cả bản ghi
        const sumAttemptsAgg = await PronunciationScore.aggregate([
            { $match: { userId } },
            { $group: { _id: null, total: { $sum: "$attempts" } } }
        ]);
        const totalAttempts = sumAttemptsAgg?.[0]?.total || 0;
		const avgAccuracy = await PronunciationScore.aggregate([
			{ $match: { userId } },
			{ $group: { _id: null, avgAccuracy: { $avg: "$accuracy" } } }
		]);

		// Thống kê theo rating
		const ratingStats = await PronunciationScore.aggregate([
			{ $match: { userId } },
			{ $group: { _id: "$overallRating", count: { $sum: 1 } } }
		]);

		// Từ được luyện nhiều nhất (loại bỏ thực hành đoạn văn)
		const mostPracticed = await PronunciationScore.aggregate([
			{ $match: { userId } },
			{ $match: { word: { $ne: 'paragraph_practice' } } },
			{ $group: { _id: "$word", attempts: { $sum: 1 }, bestScore: { $max: "$bestScore" } } },
			{ $sort: { attempts: -1 } },
			{ $limit: 10 }
		]);

		// Số từ đã luyện (distinct)
		const distinctWordsAgg = await PronunciationScore.aggregate([
			{ $match: { userId, word: { $ne: 'paragraph_practice' } } },
			{ $group: { _id: "$word" } },
			{ $count: "distinct" }
		]);
		const distinctWords = distinctWordsAgg?.[0]?.distinct || 0;

		// Tiến bộ theo thời gian (7 ngày gần nhất)
		const sevenDaysAgo = new Date();
		sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

		const recentProgress = await PronunciationScore.aggregate([
			{ $match: { userId, createdAt: { $gte: sevenDaysAgo } } },
			{
				$group: {
					_id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
					avgAccuracy: { $avg: "$accuracy" },
					count: { $sum: 1 }
				}
			},
			{ $sort: { _id: 1 } }
		]);

		// Ngăn trình duyệt cache 304 để luôn lấy số mới
		res.setHeader('Cache-Control', 'no-store');
		res.json({
			success: true,
			data: {
				totalAttempts,
				averageAccuracy: avgAccuracy[0]?.avgAccuracy || 0,
				ratingDistribution: ratingStats.reduce((acc, item) => {
					acc[item._id] = item.count;
					return acc;
				}, {} as Record<string, number>),
				mostPracticedWords: mostPracticed,
				distinctWords,
				recentProgress
			}
		});

	} catch (error: any) {
		console.error("Get pronunciation stats error:", error);
		res.status(500).json({
			success: false,
			message: error.message || "Lỗi server khi lấy thống kê phát âm"
		});
	}
};

/**
 * Lấy kết quả chấm điểm phát âm cho một từ cụ thể
 */
export const getWordPronunciationScore = async (req: AuthedRequest, res: Response): Promise<void> => {
	try {
		const { word } = req.params;
		const userId = req.user?.id;

		if (!userId) {
			res.status(401).json({
				success: false,
				message: "Chưa đăng nhập"
			});
			return;
		}

		const score = await PronunciationScore.findOne({
			userId,
			word: word.toLowerCase()
		}).sort({ createdAt: -1 });

		if (!score) {
			res.status(404).json({
				success: false,
				message: "Chưa có kết quả phát âm cho từ này"
			});
			return;
		}

		res.json({
			success: true,
			data: score
		});

	} catch (error: any) {
		console.error("Get word pronunciation score error:", error);
		res.status(500).json({
			success: false,
			message: error.message || "Lỗi server khi lấy kết quả phát âm"
		});
	}
};

/**
 * Tạo đoạn văn ngắn bằng AI cho luyện phát âm
 */
export const generatePracticeParagraph = async (req: AuthedRequest, res: Response): Promise<void> => {
	try {
		const { topic, difficulty = 'intermediate', length = 'short' } = req.body;
		const userId = req.user?.id;
		const firebaseUid = req.user?.uid;

		if (!userId || !firebaseUid) {
			res.status(401).json({
				success: false,
				message: "Chưa đăng nhập"
			});
			return;
		}

		// Tạo prompt cho AI
		const prompt = `Tạo một đoạn văn ngắn bằng tiếng Anh để luyện phát âm với các yêu cầu sau:
- Chủ đề: ${topic || 'cuộc sống hàng ngày'}
- Độ khó: ${difficulty}
- Độ dài: ${length === 'short' ? '2-3 câu' : length === 'medium' ? '4-5 câu' : '6-8 câu'}
- Bao gồm các từ thông dụng, dễ phát âm
- Phù hợp cho người học tiếng Anh
- Có cấu trúc ngữ pháp đơn giản

Chỉ trả về đoạn văn, không cần giải thích thêm.`;

		let paragraph = await generateWithGroq(prompt);
		if (!paragraph) {
			paragraph = await generateWithGemini(prompt);
		}

		res.json({
			success: true,
			data: {
				paragraph,
				topic: topic || 'cuộc sống hàng ngày',
				difficulty,
				length,
				wordCount: paragraph.split(' ').length
			}
		});

	} catch (error: any) {
		console.error("Generate practice paragraph error:", error);
		res.status(500).json({
			success: false,
			message: error.message || "Lỗi server khi tạo đoạn văn luyện tập"
		});
	}
};

/**
 * Chấm điểm phát âm cho đoạn văn dài
 */
export const scoreParagraphPronunciationController = async (req: AuthedRequest, res: Response): Promise<void> => {
	try {
		const { paragraph } = req.body;
		const userId = req.user?.id;
		const firebaseUid = req.user?.uid;

		if (!paragraph) {
			res.status(400).json({
				success: false,
				message: "Vui lòng cung cấp đoạn văn cần chấm điểm"
			});
			return;
		}

		if (!userId || !firebaseUid) {
			res.status(401).json({
				success: false,
				message: "Chưa đăng nhập"
			});
			return;
		}

		// Kiểm tra file audio
		if (!req.file) {
			res.status(400).json({
				success: false,
				message: "Vui lòng cung cấp file audio"
			});
			return;
		}

		// Chấm điểm phát âm cho đoạn văn
		const pronunciationResult = await scorePronunciation(paragraph, req.file.buffer);

		// Lưu kết quả vào database
		const scoreData = {
			userId,
			firebaseUid,
			word: 'paragraph_practice', // Đánh dấu đây là luyện đoạn văn
			accuracy: pronunciationResult.accuracy,
			transcript: pronunciationResult.transcript,
			confidence: pronunciationResult.confidence,
			feedback: pronunciationResult.feedback,
			overallRating: pronunciationResult.overallRating,
			pronunciationDetails: pronunciationResult.pronunciationDetails,
			attempts: 1,
			bestScore: pronunciationResult.accuracy
		};

		const savedScore = await PronunciationScore.create(scoreData);

		res.json({
			success: true,
			data: {
				scoreId: savedScore._id,
				paragraph,
				accuracy: pronunciationResult.accuracy,
				transcript: pronunciationResult.transcript,
				confidence: pronunciationResult.confidence,
				feedback: pronunciationResult.feedback,
				overallRating: pronunciationResult.overallRating,
				pronunciationDetails: pronunciationResult.pronunciationDetails,
				wordTimestamps: pronunciationResult.pronunciationDetails.wordTimestamps,
				createdAt: savedScore.createdAt
			}
		});

	} catch (error: any) {
		console.error("Score paragraph pronunciation error:", error);
		res.status(500).json({
			success: false,
			message: error.message || "Lỗi server khi chấm điểm phát âm đoạn văn"
		});
	}
};
