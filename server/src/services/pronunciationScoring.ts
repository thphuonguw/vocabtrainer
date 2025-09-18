import { AssemblyAI } from 'assemblyai';
import { generateWithGroq } from "../config/groq";
import { generateWithGemini } from "../config/gemini";

const ASSEMBLYAI_API_KEY = process.env.ASSEMBLYAI_API_KEY || "";

// Khởi tạo AssemblyAI client
const client = new AssemblyAI({
	apiKey: ASSEMBLYAI_API_KEY,
});

export interface PronunciationResult {
	accuracy: number;
	transcript: string;
	confidence: number;
	feedback: string;
	overallRating: "excellent" | "good" | "needs_improvement" | "poor";
	pronunciationDetails: {
		phonemes?: string[];
		stress?: string;
		rhythm?: string;
		intonation?: string;
		wordTimestamps?: Array<{
			word: string;
			start: number;
			end: number;
			confidence: number;
		}>;
	};
}

/**
 * Chuyển đổi audio thành text sử dụng AssemblyAI
 */
export const transcribeAudio = async (audioBuffer: Buffer): Promise<{
	transcript: string;
	confidence: number;
	wordTimestamps: Array<{
		word: string;
		start: number;
		end: number;
		confidence: number;
	}>;
}> => {
	if (!ASSEMBLYAI_API_KEY) {
		throw new Error("Dịch vụ nhận diện giọng nói chưa được cấu hình. Vui lòng liên hệ quản trị viên.");
	}

	try {
		console.log("🎤 [PRONUNCIATION] Starting audio transcription...");
		
		// Upload audio file lên AssemblyAI
		const uploadUrl = await client.files.upload(audioBuffer);
		console.log("📤 [PRONUNCIATION] Audio uploaded to AssemblyAI:", uploadUrl);
		
		// Cấu hình transcription với word timestamps
		const transcript = await client.transcripts.transcribe({
			audio: uploadUrl,
			language_code: 'en_us', // Chỉ định ngôn ngữ tiếng Anh Mỹ
			word_boost: ['pronunciation', 'speech', 'language'],
			boost_param: 'high',
			punctuate: false,
			format_text: false,
		});
		
		console.log("📝 [PRONUNCIATION] Transcription result:", {
			text: transcript.text,
			confidence: transcript.confidence,
			wordsCount: transcript.words?.length || 0
		});

		// Kiểm tra transcript có hợp lệ không
		if (!transcript.text || transcript.text.trim() === "") {
			throw new Error("Không thể nhận diện giọng nói từ audio. Vui lòng thử lại với âm thanh rõ ràng hơn.");
		}

		// Lấy word timestamps nếu có
		const wordTimestamps = transcript.words?.map(word => ({
			word: word.text,
			start: word.start,
			end: word.end,
			confidence: word.confidence || 0
		})) || [];

		return {
			transcript: transcript.text.trim(),
			confidence: transcript.confidence || 0,
			wordTimestamps
		};
	} catch (error: any) {
		console.error("AssemblyAI transcription error:", error);
		// Throw error để controller xử lý thay vì trả về transcript mặc định
		throw new Error(`Lỗi nhận diện giọng nói: ${error.message || 'Không thể kết nối đến dịch vụ nhận diện giọng nói'}`);
	}
};

/**
 * Tính toán độ chính xác phát âm dựa trên so sánh từ gốc và transcript
 */
export const calculateAccuracy = (originalWord: string, transcript: string, confidence: number): number => {
	const original = originalWord.toLowerCase().trim();
	const transcribed = transcript.toLowerCase().trim();
	
	// Nếu hoàn toàn giống nhau
	if (original === transcribed) {
		return Math.min(100, 95 + (confidence * 5)); // Thêm điểm thưởng cho confidence cao
	}

	// Sử dụng thuật toán Levenshtein distance để tính độ tương đồng
	const distance = levenshteinDistance(original, transcribed);
	const maxLength = Math.max(original.length, transcribed.length);
	
	if (maxLength === 0) return 0;
	
	const similarity = ((maxLength - distance) / maxLength) * 100;
	
	// Kết hợp với confidence score
	const finalAccuracy = (similarity * 0.7) + (confidence * 100 * 0.3);
	
	return Math.round(Math.max(0, Math.min(100, finalAccuracy)));
};

/**
 * Thuật toán Levenshtein distance để tính khoảng cách giữa 2 chuỗi
 */
function levenshteinDistance(str1: string, str2: string): number {
	const matrix = Array(str2.length + 1).fill(null).map(() => Array(str1.length + 1).fill(null));
	
	for (let i = 0; i <= str1.length; i++) {
		matrix[0][i] = i;
	}
	
	for (let j = 0; j <= str2.length; j++) {
		matrix[j][0] = j;
	}
	
	for (let j = 1; j <= str2.length; j++) {
		for (let i = 1; i <= str1.length; i++) {
			const indicator = str1[i - 1] === str2[j - 1] ? 0 : 1;
			matrix[j][i] = Math.min(
				matrix[j][i - 1] + 1,     // deletion
				matrix[j - 1][i] + 1,     // insertion
				matrix[j - 1][i - 1] + indicator // substitution
			);
		}
	}
	
	return matrix[str2.length][str1.length];
}

/**
 * Phân tích phát âm và đưa ra nhận xét bằng Groq (ưu tiên). Fallback: Gemini.
 */
export const analyzePronunciationWithAI = async (
	originalWord: string, 
	transcript: string, 
	accuracy: number,
	confidence: number,
	wordTimestamps: Array<{word: string; start: number; end: number; confidence: number}>
): Promise<{
	feedback: string;
	overallRating: "excellent" | "good" | "needs_improvement" | "poor";
	pronunciationDetails: {
		phonemes?: string[];
		stress?: string;
		rhythm?: string;
		intonation?: string;
	};
}> => {
	const prompt = `Bạn là chuyên gia huấn luyện phát âm tiếng Anh cho người Việt. Hãy đánh giá phát âm dựa trên thông tin sau và trả về JSON tuân thủ chặt chẽ schema bên dưới.

NGỮ LIỆU:
- Từ/đoạn gốc: "${originalWord}"
- Transcript nhận dạng: "${transcript}"
- Độ chính xác hệ thống: ${accuracy}%
- Độ tin cậy ASR: ${(confidence * 100).toFixed(1)}%
- Dấu thời gian theo từ:
${wordTimestamps.map(w => `  - ${w.word}: ${w.start}-${w.end}s (conf ${(w.confidence * 100).toFixed(1)}%)`).join('\n')}

YÊU CẦU ĐÁNH GIÁ (tiếng Việt, súc tích, hành động được ngay):
1) Chỉ rõ âm vị/nhóm âm sai (ví dụ: /θ/, /ð/, /ʃ/ vs /s/, nguyên âm dài-ngắn) và mô tả vị trí lưỡi/môi, luồng hơi.
2) Gợi ý tối đa 3 cặp minimal pairs để luyện nhanh.
3) Nhận xét trọng âm, nối âm, ngữ điệu cho toàn bộ cụm.
4) Chấm mức tổng quát theo thang: excellent|good|needs_improvement|poor (dựa gợi ý: >=90, >=70, >=50, còn lại).
5) Không giải thích lan man, không emoji.

TRẢ VỀ JSON DUY NHẤT THEO SCHEMA:
{
  "feedback": "đoạn nhận xét ngắn gọn, ưu tiên lỗi quan trọng và cách sửa",
  "overallRating": "excellent|good|needs_improvement|poor",
  "pronunciationDetails": {
    "phonemes": ["/θ/", "/æ/", "..."],
    "stress": "nhận xét trọng âm từ/cụm",
    "rhythm": "nhận xét nhịp điệu, nối âm",
    "intonation": "nhận xét ngữ điệu"
  }
}`;

	try {
		// Ưu tiên Groq
		let aiResponse = await generateWithGroq(prompt);
		if (!aiResponse) {
			aiResponse = await generateWithGemini(prompt);
		}
		
		// Parse JSON response từ AI
		const jsonMatch = aiResponse.match(/\{[\s\S]*\}/);
		if (!jsonMatch) {
			throw new Error("Không thể parse response từ AI");
		}
		
		const result = JSON.parse(jsonMatch[0]);
		
		// Validate và set default values
		return {
			feedback: result.feedback || "Cần luyện tập thêm để cải thiện phát âm.",
			overallRating: ["excellent", "good", "needs_improvement", "poor"].includes(result.overallRating) 
				? result.overallRating 
				: accuracy >= 90 ? "excellent" : accuracy >= 70 ? "good" : accuracy >= 50 ? "needs_improvement" : "poor",
			pronunciationDetails: {
				phonemes: result.pronunciationDetails?.phonemes || [],
				stress: result.pronunciationDetails?.stress || "",
				rhythm: result.pronunciationDetails?.rhythm || "",
				intonation: result.pronunciationDetails?.intonation || ""
			}
		};
	} catch (error: any) {
		console.error("AI pronunciation analysis error:", error);
		
		// Fallback analysis dựa trên accuracy
		const fallbackRating = accuracy >= 90 ? "excellent" : 
							  accuracy >= 70 ? "good" : 
							  accuracy >= 50 ? "needs_improvement" : "poor";
		
		return {
			feedback: `Độ chính xác phát âm: ${accuracy}%. ${accuracy < 70 ? 'Hãy luyện tập thêm để cải thiện phát âm.' : 'Phát âm khá tốt!'}`,
			overallRating: fallbackRating,
			pronunciationDetails: {
				phonemes: [],
				stress: "",
				rhythm: "",
				intonation: ""
			}
		};
	}
};

/**
 * Chấm điểm phát âm hoàn chỉnh
 */
export const scorePronunciation = async (
	originalWord: string,
	audioBuffer: Buffer
): Promise<PronunciationResult> => {
	try {
		// Bước 1: Chuyển đổi audio thành text
		const transcription = await transcribeAudio(audioBuffer);
		
		// Bước 2: Tính độ chính xác
		const accuracy = calculateAccuracy(originalWord, transcription.transcript, transcription.confidence);
		
		// Bước 3: Phân tích với AI
		const aiAnalysis = await analyzePronunciationWithAI(
			originalWord, 
			transcription.transcript, 
			accuracy,
			transcription.confidence,
			transcription.wordTimestamps
		);
		
		return {
			accuracy,
			transcript: transcription.transcript,
			confidence: transcription.confidence,
			feedback: aiAnalysis.feedback,
			overallRating: aiAnalysis.overallRating,
			pronunciationDetails: {
				...aiAnalysis.pronunciationDetails,
				wordTimestamps: transcription.wordTimestamps
			}
		};
	} catch (error: any) {
		console.error("Pronunciation scoring error:", error);
		throw new Error(`Lỗi chấm điểm phát âm: ${error.message}`);
	}
};
