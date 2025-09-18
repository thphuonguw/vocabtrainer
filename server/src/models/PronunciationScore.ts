import mongoose, { Document, Schema } from "mongoose";

export interface IPronunciationScore extends Document {
	userId: mongoose.Types.ObjectId;
	firebaseUid: string;
	word: string;
	audioUrl?: string; // URL của file audio đã ghi
	accuracy: number; // Tỷ lệ chính xác (0-100)
	transcript: string; // Văn bản được nhận diện từ audio
	confidence: number; // Độ tin cậy từ AssemblyAI (0-1)
	feedback: string; // Gợi ý phát âm từ AI
	overallRating: "excellent" | "good" | "needs_improvement" | "poor"; // Đánh giá tổng quan
	pronunciationDetails: {
		phonemes?: string[]; // Các âm vị được phát hiện
		stress?: string; // Trọng âm
		rhythm?: string; // Nhịp điệu
		intonation?: string; // Ngữ điệu
		wordTimestamps?: Array<{
			word: string;
			start: number;
			end: number;
			confidence: number;
		}>;
	};
	attempts: number; // Số lần thử
	bestScore: number; // Điểm cao nhất đạt được
	createdAt: Date;
	updatedAt: Date;
}

const pronunciationScoreSchema = new Schema<IPronunciationScore>(
	{
		userId: {
			type: Schema.Types.ObjectId,
			ref: "User",
			required: true,
			index: true,
		},
		firebaseUid: {
			type: String,
			required: true,
			index: true,
		},
		word: {
			type: String,
			required: true,
			trim: true,
			lowercase: true,
		},
		audioUrl: {
			type: String,
			required: false,
			trim: true,
		},
		accuracy: {
			type: Number,
			required: true,
			min: 0,
			max: 100,
		},
	transcript: {
		type: String,
		required: true,
		trim: true,
		minlength: 1,
	},
		confidence: {
			type: Number,
			required: true,
			min: 0,
			max: 1,
		},
		feedback: {
			type: String,
			required: true,
			trim: true,
		},
		overallRating: {
			type: String,
			enum: ["excellent", "good", "needs_improvement", "poor"],
			required: true,
			index: true,
		},
		pronunciationDetails: {
			phonemes: [String],
			stress: String,
			rhythm: String,
			intonation: String,
			wordTimestamps: [{
				word: String,
				start: Number,
				end: Number,
				confidence: Number
			}]
		},
		attempts: {
			type: Number,
			default: 1,
			min: 1,
		},
		bestScore: {
			type: Number,
			required: true,
			min: 0,
			max: 100,
		},
	},
	{
		timestamps: true,
		collection: "pronunciation_scores",
	}
);

// Index để tìm kiếm nhanh
pronunciationScoreSchema.index({ userId: 1, word: 1 });
pronunciationScoreSchema.index({ firebaseUid: 1, overallRating: 1 });
pronunciationScoreSchema.index({ word: 1, accuracy: -1 }); // Sắp xếp theo độ chính xác

export const PronunciationScore = mongoose.model<IPronunciationScore>(
	"PronunciationScore",
	pronunciationScoreSchema
);
