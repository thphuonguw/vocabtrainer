import { Request, Response } from "express";
import axios from "axios";
import { Vocabulary } from "../models/Vocabulary";
import { TextUpload } from "../models/TextUpload";
// TTS bằng Google Cloud
import { synthesizeWithGoogleTts } from "../config/googleTts";
// LibreTranslate cho việc dịch nghĩa
import { translateWithLibreTranslate } from "../config/libreTranslate";

type CEFR = "A1"|"A2"|"B1"|"B2"|"C1"|"C2";
type Difficulty = "easy"|"medium"|"hard";

// Bộ stop words để loại bỏ các từ chức năng
const STOP_WORDS = new Set<string>([
	"the","and","for","are","but","not","you","your","yours","their","theirs","our","ours","this","that","those","these",
	"with","from","have","has","had","was","were","been","being","into","onto","over","under","above","below","about",
	"after","before","because","as","than","then","very","much","many","some","any","each","other","more","most","such",
	"there","here","where","when","while","who","whom","whose","which","what","why","how","can","could","should","would",
	"will","shall","do","does","did","done","to","too","off","on","in","out","at","by","of","if","or","nor","so",
	"is","am","be","it","its","a","an","also"
]);

// Ước lượng CEFR và độ khó từ độ dài và tần suất (đơn giản hoá)
const estimateLevel = (word: string): CEFR => {
	if (word.length <= 4) return "A1";
	if (word.length <= 5) return "A2";
	if (word.length <= 7) return "B1";
	if (word.length <= 9) return "B2";
	if (word.length <= 12) return "C1";
	return "C2";
};

const levelToDifficulty = (level: CEFR): Difficulty => {
	if (level === "C1" || level === "C2") return "hard";
	if (level === "B1" || level === "B2") return "medium";
	return "easy";
};

const normalizeText = (text: string) =>
	text
		.toLowerCase()
		.replace(/[^a-z\s]/g, " ")
		.split(/\s+/)
		.filter((w) => w && w.length > 2 && !STOP_WORDS.has(w));

const pickPhonetic = (entry: any): string => {
	if (entry?.phonetic) return entry.phonetic;
	const p = entry?.phonetics?.find((x: any) => x.text) || entry?.phonetics?.[0];
	return p?.text || "";
};

const pickAudio = (entry: any): string | undefined => {
	const p = entry?.phonetics?.find((x: any) => x.audio);
	return p?.audio;
};

// Tạo câu ví dụ đơn giản nếu API không trả về
const generateExample = (word: string, pos: string): string => {
	const w = word;
	const p = (pos || '').toLowerCase();
	if (p.includes('verb')) return `I ${w} every day.`;
	if (p.includes('adjective')) return `It is very ${w}.`;
	if (p.includes('adverb')) return `She speaks ${w}.`;
	// noun hoặc mặc định
	return `This is a ${w}.`;
};

// Caches trong tiến trình để giảm số lần gọi API
const dictCache = new Map<string, any>();
const translateCache = new Map<string, string>();

// Chuẩn hoá kết quả tiếng Việt: loại ký tự thừa, chuẩn dấu cách trước dấu câu
const cleanVi = (s: string): string => {
	return s.replace(/[\s\n]+/g, ' ').replace(/\s+([,.!?;:])/g, '$1').replace(/^"|"$/g, '').trim();
};

const extractFromDictionaryApi = async (word: string) => {
	try {
		let data = dictCache.get(word);
		if (!data) {
			const response = await axios.get(`https://api.dictionaryapi.dev/api/v2/entries/en/${word}`);
			data = response.data[0];
			dictCache.set(word, data);
		}

		if (data) {
			const meanings = data.meanings || [];
			let meaning = 'No meaning found';
			let example = '';
			let pronunciation = data.phonetic || '';
			let level = 'Unknown';
			let partOfSpeech = '';
			let synonyms: string[] = [];
			let antonyms: string[] = [];
			let difficulty = 'Medium';

			if (meanings.length > 0) {
				const firstMeaning = meanings[0];
				meaning = firstMeaning.definitions?.[0]?.definition || 'No definition found';
				
				// Dịch nghĩa sang tiếng Việt sử dụng LibreTranslate
				try {
					const meaningVi = await translateWithLibreTranslate(meaning, 'vi', 'en');
					if (meaningVi && meaningVi !== meaning) {
						meaning = meaningVi;
					}
				} catch (error) {
					console.log(`Translation failed for "${word}":`, error);
				}
				
				// Thu thập nhiều câu ví dụ
				const examplesCollected: string[] = [];
				for (const m of meanings) {
					const defs = m?.definitions || [];
					for (const def of defs) {
						if (def.example && examplesCollected.length < 2) {
							examplesCollected.push(def.example);
						}
					}
				}
				example = examplesCollected.length > 0 ? examplesCollected.join(' ') : generateExample(word, firstMeaning.partOfSpeech || '');
				partOfSpeech = firstMeaning.partOfSpeech || '';
				level = estimateLevel(word);
				difficulty = levelToDifficulty(level as CEFR);
				
				// Thu thập synonyms và antonyms
				for (const m of meanings) {
					if (m.synonyms && m.synonyms.length > 0) {
						synonyms.push(...m.synonyms.slice(0, 5));
					}
					if (m.antonyms && m.antonyms.length > 0) {
						antonyms.push(...m.antonyms.slice(0, 5));
					}
				}
				synonyms = [...new Set(synonyms)].slice(0, 5);
				antonyms = [...new Set(antonyms)].slice(0, 5);

				// Dịch synonyms sang tiếng Việt
				try {
					const synonymsVi = await Promise.all(
						synonyms.slice(0, 3).map(async (syn) => {
							try {
								return await translateWithLibreTranslate(syn, 'vi', 'en');
							} catch (error) {
								return syn;
							}
						})
					);
					(word as any).synonymsVi = synonymsVi;
				} catch (error) {
					console.log(`Synonyms translation failed for "${word}":`, error);
				}
			}

			pronunciation = pickPhonetic(data) || pronunciation;

			return {
				word,
				meaning,
				englishMeaning: meaning,
				example,
				pronunciation,
				level,
				partOfSpeech,
				synonyms,
				antonyms,
				difficulty,
			};
		}
	} catch (error: any) {
		console.error(`Error fetching word "${word}":`, error.message);
		return null;
	}
};

// Delay để tránh rate limit
const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

// Chạy song song có giới hạn
const runWithConcurrency = async <T>(items: T[], concurrency: number, fn: (item: T) => Promise<any>): Promise<any[]> => {
	const results: any[] = [];
	const chunks = [];
	for (let i = 0; i < items.length; i += concurrency) {
		chunks.push(items.slice(i, i + concurrency));
	}

	for (const chunk of chunks) {
		const chunkResults = await Promise.all(chunk.map(fn));
		results.push(...chunkResults.filter(Boolean));
		// Delay giữa các chunk để tránh rate limit
		if (chunks.indexOf(chunk) < chunks.length - 1) {
			await delay(900);
		}
	}
	return results;
};

// Dịch toàn bộ đoạn văn - Chỉ sử dụng LibreTranslate
const translateFullText = async (text: string): Promise<string> => {
	const key = `t:${text}`;
	if (translateCache.has(key)) return translateCache.get(key) as string;
	
	try {
		const translated = await translateWithLibreTranslate(text, 'vi', 'en');
		console.log(`✅ LibreTranslate full text: "${text.substring(0, 50)}..." → "${translated.substring(0, 50)}..."`);
		translateCache.set(key, translated);
		return translated;
	} catch (error: any) {
		console.log("⚠️ LibreTranslate full text error:", error?.message || error);
		// Fallback to original text if translation fails
		translateCache.set(key, text);
		return text;
	}
};

export const extractVocabularyFromText = async (req: Request, res: Response): Promise<void> => {
	try {
		const { text, textUploadId } = req.body as { text?: string; textUploadId?: string };
		const user = (req as any).user;

		if (!text && !textUploadId) {
			res.status(400).json({ success: false, message: "Vui lòng cung cấp text hoặc textUploadId" });
			return;
		}

		let content = text || "";
		let source = "";

		if (textUploadId) {
			const tu = await TextUpload.findOne({ _id: textUploadId, userId: user.id });
			if (!tu) {
				res.status(404).json({ success: false, message: "Không tìm thấy text upload" });
				return;
			}
			content = tu.content;
			source = tu.fileName || "";
		}

		// Normalized text để trích xuất từ vựng
		const words = normalizeText(content);
		const uniqueWords = [...new Set(words)].slice(0, 50); // Giới hạn 50 từ

		// Trích xuất thông tin từ vựng song song
		const vocabularies = await runWithConcurrency(
			uniqueWords,
			3, // Số lượng request đồng thời
			extractFromDictionaryApi
		);

		// Lưu từ vựng vào database
		const savedCount = vocabularies.length;
		for (const vocab of vocabularies) {
			try {
				const existed = await Vocabulary.findOne({ userId: user.id, word: vocab.word });
				if (!existed) {
					await Vocabulary.create({
						userId: user.id,
						word: vocab.word,
						meaning: vocab.meaning,
						englishMeaning: vocab.englishMeaning,
						example: vocab.example,
						pronunciation: vocab.pronunciation,
						level: vocab.level,
						partOfSpeech: vocab.partOfSpeech,
						synonyms: vocab.synonyms,
						antonyms: vocab.antonyms,
						difficulty: vocab.difficulty,
						isSaved: false,
						fromText: true,
						source: source
					});
				}
			} catch (error) {
				console.error(`Error saving vocabulary "${vocab.word}":`, error);
			}
		}

		// Dịch toàn bộ đoạn văn
		let translatedText = '';
		try {
			translatedText = await translateFullText(content);
		} catch {}

		res.json({
			success: true,
			message: `Đã trích xuất và lưu ${savedCount} từ vựng`,
			data: {
				vocabulariesCount: savedCount,
				vocabularies: vocabularies,
				translatedText: translatedText,
				originalText: content,
				source: source
			}
		});
	} catch (e: any) {
		console.error("extractVocabularyFromText error:", e);
		res.status(500).json({ success: false, message: e.message || "Lỗi server khi trích xuất từ vựng" });
	}
};

export const getUserVocabularies = async (req: Request, res: Response): Promise<void> => {
	try {
		const user = (req as any).user;
		const vocabularies = await Vocabulary.find({ userId: user.id }).sort({ createdAt: -1 }).limit(50);
		res.json({ success: true, data: { vocabularies, total: vocabularies.length } });
	} catch (e: any) {
		console.error("getUserVocabularies error:", e);
		res.status(500).json({ success: false, message: e.message || "Lỗi server khi lấy danh sách từ vựng" });
	}
};

export const saveVocabulary = async (req: Request, res: Response): Promise<void> => {
	try {
		const { vocabularyId } = req.params;
		const user = (req as any).user;
		const vocabulary = await Vocabulary.findOneAndUpdate({ _id: vocabularyId, userId: user.id }, { isSaved: true }, { new: true });
		if (!vocabulary) {
			res.status(404).json({ success: false, message: "Không tìm thấy từ vựng" });
			return;
		}
		res.json({ success: true, message: "Đã lưu từ vựng", data: vocabulary });
	} catch (e: any) {
		console.error("saveVocabulary error:", e);
		res.status(500).json({ success: false, message: e.message || "Lỗi server khi lưu từ vựng" });
	}
};

export const removeVocabulary = async (req: Request, res: Response): Promise<void> => {
	try {
		const { vocabularyId } = req.params;
		const user = (req as any).user;
		const vocabulary = await Vocabulary.findOneAndUpdate({ _id: vocabularyId, userId: user.id }, { isSaved: false }, { new: true });
		if (!vocabulary) {
			res.status(404).json({ success: false, message: "Không tìm thấy từ vựng" });
			return;
		}
		res.json({ success: true, message: "Đã xóa từ vựng khỏi danh sách đã lưu", data: vocabulary });
	} catch (e: any) {
		console.error("removeVocabulary error:", e);
		res.status(500).json({ success: false, message: e.message || "Lỗi server khi xóa từ vựng" });
	}
};

export const getTtsAudio = async (req: Request, res: Response): Promise<void> => {
	try {
		const { word } = req.query as { word?: string };
		if (!word) {
			res.status(400).json({ success: false, message: "Vui lòng cung cấp từ cần phát âm" });
			return;
		}

		// Thử Google TTS
		try {
			const audioContent = await synthesizeWithGoogleTts(word, { languageCode: 'en-US', name: 'en-US-Standard-A' });
			if (audioContent) {
				res.set({
					'Content-Type': 'audio/mpeg',
					'Content-Length': audioContent.length.toString(),
				});
				res.send(audioContent);
				return;
			}
		} catch (error) {
			console.log("Google TTS failed:", error);
		}

		res.status(404).json({ success: false, message: "Không thể tạo audio cho từ này" });
	} catch (e: any) {
		console.error("getTtsAudio error:", e);
		res.status(500).json({ success: false, message: e.message || "Lỗi server khi phát âm" });
	}
};
