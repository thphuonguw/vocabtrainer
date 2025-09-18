import { Request, Response } from "express";
import axios from "axios";
import { Vocabulary } from "../models/Vocabulary";
import { TextUpload } from "../models/TextUpload";
// TTS bằng Google Cloud
import { synthesizeWithGoogleTts } from "../config/googleTts";
import { translateWithGroq, enrichVocabularyGroq } from "../config/groq";
import { enrichWordsWithGroq } from "../services/groqEnrichmentService";
import { translateWithGemini } from "../config/gemini";
import { translateWithDeepL, translateBatchWithDeepL, getDeepLLangCode } from "../config/deepl";
import { LRUCache } from "lru-cache";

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
	
	// Kiểm tra từ bắt đầu bằng nguyên âm để dùng "an" thay vì "a"
	const startsWithVowel = /^[aeiou]/i.test(w);
	const article = startsWithVowel ? 'an' : 'a';
	
	if (p.includes('verb')) {
		// Động từ - tạo câu có chủ ngữ và tân ngữ
		return `I will ${w} the project tomorrow.`;
	}
	if (p.includes('adjective')) {
		// Tính từ - tạo câu có danh từ
		return `This is a ${w} opportunity.`;
	}
	if (p.includes('adverb')) {
		// Trạng từ - tạo câu có động từ
		return `She works ${w} every day.`;
	}
	if (p.includes('noun')) {
		// Danh từ - tạo câu có động từ
		return `The ${w} is very important.`;
	}
	// Mặc định - tạo câu đơn giản nhưng đúng ngữ pháp
	return `This is ${article} ${w}.`;
};

// Tạo từ đồng nghĩa thông minh dựa trên loại từ
const generateSmartSynonyms = (word: string, pos: string): string[] => {
	const p = (pos || '').toLowerCase();
	const w = word.toLowerCase();
	
	// Từ điển synonyms đơn giản dựa trên loại từ
	const synonymMap: { [key: string]: string[] } = {
		// Adjectives
		'good': ['excellent', 'great', 'wonderful', 'fantastic', 'amazing'],
		'bad': ['terrible', 'awful', 'horrible', 'dreadful', 'poor'],
		'big': ['large', 'huge', 'enormous', 'massive', 'giant'],
		'small': ['tiny', 'little', 'miniature', 'petite', 'compact'],
		'beautiful': ['gorgeous', 'stunning', 'lovely', 'attractive', 'pretty'],
		'ugly': ['hideous', 'unattractive', 'repulsive', 'disgusting', 'grotesque'],
		'fast': ['quick', 'rapid', 'swift', 'speedy', 'brisk'],
		'slow': ['sluggish', 'leisurely', 'gradual', 'delayed', 'tardy'],
		'hot': ['warm', 'heated', 'scorching', 'burning', 'sizzling'],
		'cold': ['cool', 'chilly', 'freezing', 'frigid', 'icy'],
		'new': ['fresh', 'recent', 'modern', 'contemporary', 'latest'],
		'old': ['ancient', 'aged', 'vintage', 'antique', 'elderly'],
		'young': ['youthful', 'juvenile', 'adolescent', 'immature', 'tender'],
		'strong': ['powerful', 'mighty', 'robust', 'sturdy', 'tough'],
		'weak': ['feeble', 'fragile', 'delicate', 'frail', 'powerless'],
		'rich': ['wealthy', 'affluent', 'prosperous', 'opulent', 'well-off'],
		'poor': ['destitute', 'impoverished', 'needy', 'broke', 'penniless'],
		'happy': ['joyful', 'cheerful', 'glad', 'pleased', 'delighted'],
		'sad': ['unhappy', 'sorrowful', 'melancholy', 'depressed', 'gloomy'],
		'smart': ['intelligent', 'clever', 'bright', 'brilliant', 'wise'],
		'stupid': ['foolish', 'silly', 'dumb', 'unintelligent', 'ignorant'],
		
		// Verbs
		'run': ['sprint', 'jog', 'dash', 'race', 'hurry'],
		'walk': ['stroll', 'saunter', 'amble', 'march', 'pace'],
		'jump': ['leap', 'hop', 'bounce', 'spring', 'vault'],
		'sit': ['rest', 'settle', 'perch', 'position', 'place'],
		'stand': ['rise', 'upright', 'erect', 'position', 'place'],
		'sleep': ['rest', 'slumber', 'nap', 'doze', 'snooze'],
		'eat': ['consume', 'devour', 'ingest', 'dine', 'feast'],
		'drink': ['sip', 'gulp', 'swallow', 'quench', 'imbibe'],
		'see': ['look', 'observe', 'watch', 'view', 'notice'],
		'hear': ['listen', 'audit', 'perceive', 'detect', 'sense'],
		'speak': ['talk', 'say', 'tell', 'utter', 'express'],
		'think': ['consider', 'ponder', 'reflect', 'contemplate', 'meditate'],
		'know': ['understand', 'comprehend', 'realize', 'recognize', 'perceive'],
		'learn': ['study', 'acquire', 'master', 'grasp', 'absorb'],
		'teach': ['instruct', 'educate', 'train', 'coach', 'guide'],
		'help': ['assist', 'aid', 'support', 'serve', 'facilitate'],
		'work': ['labor', 'toil', 'strive', 'exert', 'endeavor'],
		'play': ['game', 'sport', 'recreation', 'amusement', 'entertainment'],
		'love': ['adore', 'cherish', 'treasure', 'worship', 'admire'],
		'hate': ['despise', 'loathe', 'detest', 'abhor', 'dislike'],
		
		// Nouns
		'house': ['home', 'residence', 'dwelling', 'abode', 'habitat'],
		'car': ['vehicle', 'automobile', 'auto', 'motor', 'wheels'],
		'book': ['novel', 'publication', 'volume', 'tome', 'text'],
		'food': ['meal', 'cuisine', 'nourishment', 'sustenance', 'fare'],
		'water': ['liquid', 'beverage', 'drink', 'fluid', 'aqua'],
		'money': ['cash', 'currency', 'funds', 'wealth', 'capital'],
		'friend': ['companion', 'buddy', 'pal', 'acquaintance', 'ally'],
		'family': ['relatives', 'kin', 'clan', 'household', 'lineage'],
		'job': ['work', 'career', 'profession', 'occupation', 'employment'],
		'school': ['institution', 'academy', 'college', 'university', 'education'],
		'city': ['metropolis', 'urban', 'municipality', 'town', 'settlement'],
		'country': ['nation', 'state', 'republic', 'kingdom', 'land'],
		'world': ['earth', 'globe', 'planet', 'universe', 'cosmos'],
		'life': ['existence', 'being', 'living', 'survival', 'lifetime'],
		'time': ['duration', 'period', 'moment', 'instant', 'occasion'],
		'day': ['date', 'daytime', 'sunlight', 'morning', 'afternoon'],
		'night': ['evening', 'darkness', 'midnight', 'dusk', 'twilight'],
		'year': ['annual', 'calendar', 'season', 'period', 'cycle'],
		'person': ['individual', 'human', 'being', 'person', 'character'],
		'child': ['kid', 'youth', 'minor', 'offspring', 'youngster']
	};
	
	// Tìm synonyms từ từ điển
	const directSynonyms = synonymMap[w] || [];
	
	// Nếu không tìm thấy, tạo synonyms dựa trên loại từ
	if (directSynonyms.length === 0) {
		if (p.includes('adjective')) {
			return ['similar', 'alike', 'comparable', 'equivalent', 'matching'];
		} else if (p.includes('verb')) {
			return ['perform', 'execute', 'carry out', 'do', 'accomplish'];
		} else if (p.includes('noun')) {
			return ['item', 'object', 'thing', 'element', 'component'];
		} else {
			return ['similar', 'alike', 'comparable', 'equivalent', 'matching'];
		}
	}
	
	return directSynonyms.slice(0, 5);
};

// Tạo từ trái nghĩa thông minh dựa trên loại từ
const generateSmartAntonyms = (word: string, pos: string): string[] => {
	const p = (pos || '').toLowerCase();
	const w = word.toLowerCase();
	
	// Từ điển antonyms đơn giản
	const antonymMap: { [key: string]: string[] } = {
		// Adjectives
		'good': ['bad', 'terrible', 'awful', 'horrible', 'poor'],
		'bad': ['good', 'excellent', 'great', 'wonderful', 'fantastic'],
		'big': ['small', 'tiny', 'little', 'miniature', 'compact'],
		'small': ['big', 'large', 'huge', 'enormous', 'massive'],
		'beautiful': ['ugly', 'hideous', 'unattractive', 'repulsive', 'disgusting'],
		'ugly': ['beautiful', 'gorgeous', 'stunning', 'lovely', 'attractive'],
		'fast': ['slow', 'sluggish', 'leisurely', 'gradual', 'delayed'],
		'slow': ['fast', 'quick', 'rapid', 'swift', 'speedy'],
		'hot': ['cold', 'cool', 'chilly', 'freezing', 'frigid'],
		'cold': ['hot', 'warm', 'heated', 'scorching', 'burning'],
		'new': ['old', 'ancient', 'aged', 'vintage', 'antique'],
		'old': ['new', 'fresh', 'recent', 'modern', 'contemporary'],
		'young': ['old', 'ancient', 'aged', 'elderly', 'mature'],
		'strong': ['weak', 'feeble', 'fragile', 'delicate', 'frail'],
		'weak': ['strong', 'powerful', 'mighty', 'robust', 'sturdy'],
		'rich': ['poor', 'destitute', 'impoverished', 'needy', 'broke'],
		'poor': ['rich', 'wealthy', 'affluent', 'prosperous', 'opulent'],
		'happy': ['sad', 'unhappy', 'sorrowful', 'melancholy', 'depressed'],
		'sad': ['happy', 'joyful', 'cheerful', 'glad', 'pleased'],
		'smart': ['stupid', 'foolish', 'silly', 'dumb', 'unintelligent'],
		'stupid': ['smart', 'intelligent', 'clever', 'bright', 'brilliant'],
		
		// Verbs
		'run': ['walk', 'stroll', 'saunter', 'amble', 'crawl'],
		'walk': ['run', 'sprint', 'jog', 'dash', 'race'],
		'jump': ['fall', 'drop', 'descend', 'sink', 'plunge'],
		'sit': ['stand', 'rise', 'upright', 'erect', 'position'],
		'stand': ['sit', 'rest', 'settle', 'perch', 'position'],
		'sleep': ['wake', 'awake', 'arise', 'stir', 'alert'],
		'eat': ['fast', 'starve', 'hunger', 'abstain', 'refrain'],
		'drink': ['spit', 'expel', 'eject', 'vomit', 'regurgitate'],
		'see': ['blind', 'ignore', 'overlook', 'miss', 'neglect'],
		'hear': ['deaf', 'ignore', 'overlook', 'miss', 'neglect'],
		'speak': ['silent', 'quiet', 'mute', 'hush', 'still'],
		'think': ['ignore', 'neglect', 'overlook', 'forget', 'disregard'],
		'know': ['ignore', 'forget', 'overlook', 'miss', 'neglect'],
		'learn': ['forget', 'unlearn', 'ignore', 'neglect', 'overlook'],
		'teach': ['learn', 'study', 'acquire', 'master', 'grasp'],
		'help': ['hinder', 'obstruct', 'impede', 'block', 'prevent'],
		'work': ['rest', 'relax', 'idle', 'lazy', 'leisure'],
		'play': ['work', 'labor', 'toil', 'strive', 'exert'],
		'love': ['hate', 'despise', 'loathe', 'detest', 'abhor'],
		'hate': ['love', 'adore', 'cherish', 'treasure', 'worship'],
		
		// Nouns
		'house': ['outdoor', 'street', 'wilderness', 'nature', 'open'],
		'car': ['walk', 'foot', 'pedestrian', 'bicycle', 'public transport'],
		'book': ['ignorance', 'illiteracy', 'uneducated', 'uninformed', 'naive'],
		'food': ['hunger', 'starvation', 'fasting', 'abstinence', 'deprivation'],
		'water': ['thirst', 'dehydration', 'dryness', 'arid', 'parched'],
		'money': ['poverty', 'destitution', 'bankruptcy', 'debt', 'indigence'],
		'friend': ['enemy', 'foe', 'rival', 'adversary', 'opponent'],
		'family': ['stranger', 'outsider', 'foreigner', 'alien', 'unknown'],
		'job': ['unemployment', 'idleness', 'leisure', 'vacation', 'retirement'],
		'school': ['ignorance', 'illiteracy', 'uneducated', 'uninformed', 'naive'],
		'city': ['countryside', 'rural', 'village', 'farm', 'wilderness'],
		'country': ['foreign', 'alien', 'strange', 'unknown', 'distant'],
		'world': ['local', 'regional', 'limited', 'restricted', 'confined'],
		'life': ['death', 'mortality', 'extinction', 'end', 'termination'],
		'time': ['eternity', 'infinity', 'timeless', 'permanent', 'endless'],
		'day': ['night', 'darkness', 'midnight', 'dusk', 'twilight'],
		'night': ['day', 'daytime', 'sunlight', 'morning', 'afternoon'],
		'year': ['moment', 'instant', 'second', 'minute', 'hour'],
		'person': ['object', 'thing', 'item', 'inanimate', 'lifeless'],
		'child': ['adult', 'grown-up', 'mature', 'elderly', 'senior']
	};
	
	// Tìm antonyms từ từ điển
	const directAntonyms = antonymMap[w] || [];
	
	// Nếu không tìm thấy, tạo antonyms dựa trên loại từ
	if (directAntonyms.length === 0) {
		if (p.includes('adjective')) {
			return ['opposite', 'different', 'contrary', 'reverse', 'inverse'];
		} else if (p.includes('verb')) {
			return ['stop', 'cease', 'halt', 'end', 'finish'];
		} else if (p.includes('noun')) {
			return ['opposite', 'different', 'contrary', 'reverse', 'inverse'];
		} else {
			return ['opposite', 'different', 'contrary', 'reverse', 'inverse'];
		}
	}
	
	return directAntonyms.slice(0, 5);
};

// Caches trong tiến trình để giảm số lần gọi API
const dictCache = new Map<string, any>();
const translateCache = new Map<string, string>();

// Memory cache tối ưu với LRU eviction
interface CachedVocabulary {
  data: any;
  timestamp: number;
  ttl: number;
}

const vocabularyCache = new LRUCache<string, CachedVocabulary>({
  max: 1000, // Tối đa 1000 từ trong cache
  ttl: 1000 * 60 * 30, // 30 phút TTL
});

// Cache cho từ vựng đã có trong database
const dbVocabularyCache = new LRUCache<string, any>({
  max: 2000, // Tối đa 2000 từ từ DB
  ttl: 1000 * 60 * 60, // 1 giờ TTL
});

// Chuẩn hoá kết quả tiếng Việt: loại ký tự thừa, chuẩn dấu cách trước dấu câu
const cleanVi = (s: string): string => {
	return s.replace(/[\s\n]+/g, ' ').replace(/\s+([,.!?;:])/g, '$1').replace(/^"|"$/g, '').trim();
};

// Helper functions cho cache
const getCacheKey = (word: string, userId: string): string => {
	return `${userId}:${word.toLowerCase()}`;
};

const isCacheValid = (cached: CachedVocabulary): boolean => {
	return Date.now() - cached.timestamp < cached.ttl;
};

// Lấy từ vựng từ cache hoặc database
const getVocabularyFromCache = async (word: string, userId: string): Promise<any | null> => {
	const cacheKey = getCacheKey(word, userId);
	
	// Kiểm tra memory cache trước
	const memoryCached = vocabularyCache.get(cacheKey);
	if (memoryCached && isCacheValid(memoryCached)) {
		console.log(`✅ [CACHE] Memory hit for "${word}"`);
		return memoryCached.data;
	}
	
	// Kiểm tra DB cache
	const dbCached = dbVocabularyCache.get(cacheKey);
	if (dbCached) {
		console.log(`✅ [CACHE] DB cache hit for "${word}"`);
		// Cập nhật memory cache
		vocabularyCache.set(cacheKey, {
			data: dbCached,
			timestamp: Date.now(),
			ttl: 1000 * 60 * 30
		});
		return dbCached;
	}
	
	// Kiểm tra database
	try {
		const dbData = await Vocabulary.findOne({ 
			userId, 
			word: word.toLowerCase() 
		}).lean();
		
		if (dbData) {
			console.log(`✅ [DB] Database hit for "${word}"`);
			// Cache kết quả
			dbVocabularyCache.set(cacheKey, dbData);
			vocabularyCache.set(cacheKey, {
				data: dbData,
				timestamp: Date.now(),
				ttl: 1000 * 60 * 30
			});
			return dbData;
		}
	} catch (error) {
		console.error(`❌ [DB] Error querying database for "${word}":`, error);
	}
	
	return null;
};

// Cache từ vựng sau khi xử lý
const cacheVocabulary = (word: string, userId: string, data: any): void => {
	const cacheKey = getCacheKey(word, userId);
	
	// Cache trong memory
	vocabularyCache.set(cacheKey, {
		data,
		timestamp: Date.now(),
		ttl: 1000 * 60 * 30
	});
	
	// Cache trong DB cache
	dbVocabularyCache.set(cacheKey, data);
	
	console.log(`💾 [CACHE] Cached vocabulary for "${word}"`);
};

// Xóa cache cho một từ
const invalidateVocabularyCache = (word: string, userId: string): void => {
	const cacheKey = getCacheKey(word, userId);
	vocabularyCache.delete(cacheKey);
	dbVocabularyCache.delete(cacheKey);
	console.log(`🗑️ [CACHE] Invalidated cache for "${word}"`);
};

export const extractFromDictionaryApi = async (word: string) => {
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
			let englishMeaning = 'No definition found';
			let example = '';
			let pronunciation = data.phonetic || '';
			let level = 'Unknown';
			let partOfSpeech = '';
			let synonyms: string[] = [];
			let antonyms: string[] = [];
			let difficulty = 'Medium';

			if (meanings.length > 0) {
				const firstMeaning = meanings[0];
				englishMeaning = firstMeaning.definitions?.[0]?.definition || 'No definition found';
				meaning = englishMeaning;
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
				
				// Dịch meaning sang tiếng Việt (Groq trước, fallback Gemini)
				try {
					const viaGroq = await translateWithGroq(englishMeaning, 'Vietnamese', 'English');
					const vi = viaGroq && viaGroq !== englishMeaning
						? viaGroq
						: await translateWithGemini(englishMeaning, 'Vietnamese', 'English');
					if (vi && vi !== englishMeaning) meaning = vi;
				} catch (error) {
					console.log(`⚠️ Translation failed for "${word}":`, error);
				}
				
				// Thu thập synonyms và antonyms
				for (const m of meanings) {
                    if (m.synonyms && m.synonyms.length > 0) {
                        synonyms.push(...m.synonyms.slice(0, 3));
                    }
                    if (m.antonyms && m.antonyms.length > 0) {
                        antonyms.push(...m.antonyms.slice(0, 3));
                    }
				}
                synonyms = [...new Set(synonyms)].slice(0, 3);
                antonyms = [...new Set(antonyms)].slice(0, 3);
				
				// Nếu không có synonyms/antonyms từ API, tạo fallback thông minh
				if (synonyms.length === 0) {
					synonyms = generateSmartSynonyms(word, partOfSpeech);
				}
				if (antonyms.length === 0) {
					antonyms = generateSmartAntonyms(word, partOfSpeech);
				}
			}

			pronunciation = pickPhonetic(data) || pronunciation;

			return {
				word,
				meaning,
				englishMeaning,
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

// Dịch mảng từ sang tiếng Việt
const translateArrayToVi = async (words: string[]): Promise<string[]> => {
	const out: string[] = [];
	for (const w of words) {
		const key = `t:${w}`;
		if (translateCache.has(key)) {
			out.push(translateCache.get(key) as string);
			continue;
		}
		let vi = '';
		try {
			const r = await axios.post('https://libretranslate.de/translate', { 
				q: w, 
				source: 'en', 
				target: 'vi', 
				format: 'text' 
			}, { 
				timeout: 15000,
				headers: { 'Content-Type': 'application/json' }
			});
			vi = (r.data?.translatedText || '').trim();
		} catch {}
		if (!vi) vi = w;
		translateCache.set(key, vi);
		out.push(vi);
	}
	return out;
};

// Dịch toàn bộ đoạn văn: Groq trước, fallback Gemini, sau cùng fallback đơn giản
const translateFullText = async (text: string): Promise<string> => {
	const key = `t:${text}`;
	if (translateCache.has(key)) return translateCache.get(key) as string;

	// DeepL first (best quality)
	try {
		console.log(`🌍 [TRANSLATE] Using DeepL for full text translation`);
		const viaDeepL = await translateWithDeepL(text, getDeepLLangCode('Vietnamese'), getDeepLLangCode('English'));
		if (viaDeepL && viaDeepL !== text) {
			translateCache.set(key, viaDeepL);
			return viaDeepL;
		}
	} catch (error: any) {
		console.log(`⚠️ [TRANSLATE] DeepL failed, trying Groq: ${error.message}`);
	}

	// Groq fallback
	try {
		console.log(`🌍 [TRANSLATE] Using Groq for full text translation`);
		const viaGroq = await translateWithGroq(text, 'Vietnamese', 'English');
		if (viaGroq && viaGroq !== text) {
			translateCache.set(key, viaGroq);
			return viaGroq;
		}
	} catch (error: any) {
		console.log(`⚠️ [TRANSLATE] Groq failed, trying Gemini: ${error.message}`);
	}

	// Gemini fallback
	try {
		console.log(`🌍 [TRANSLATE] Using Gemini for full text translation`);
		const viaGemini = await translateWithGemini(text, 'Vietnamese', 'English');
		if (viaGemini) {
			translateCache.set(key, viaGemini);
			return viaGemini;
		}
	} catch (error: any) {
		console.log(`⚠️ [TRANSLATE] Gemini failed: ${error.message}`);
	}

	// Fallback đơn giản từng câu
	const sentences = text.split(/(?<=[.!?])\s+/).filter(s => s.trim());
	const translatedSentences = sentences.map(sentence => fallbackTranslation(sentence.trim()));
	const result = translatedSentences.join(' ');
	translateCache.set(key, result);
	return result;
};

// Function dịch nghĩa sang tiếng Việt: chỉ sử dụng LibreTranslate (không cần key, dịch tốt nhất)
const translateToVietnamese = async (englishText: string): Promise<string> => {

	// Chỉ sử dụng LibreTranslate (không cần key, dịch tốt nhất)
	try {
		const response = await axios.post('https://libretranslate.de/translate', {
			q: englishText,
			source: 'en',
			target: 'vi',
			format: 'text'
		}, {
			timeout: 20000,
			headers: { 'Content-Type': 'application/json' }
		});
		if (response.data && response.data.translatedText) {
			const out = cleanVi(response.data.translatedText)
				.replace(/mộti|mộtr|mộtl|mộtt/gi, 'một')
				.replace(/[vw]một/gi, 'một')
				.replace(/(\w)một(\w)/gi, (m, p1, p2) => `${p1}một${p2}`);
			console.log(`✅ LibreTranslate: "${englishText}" → "${out}"`);
			return out;
		}
	} catch (error: any) {
		console.log(`⚠️ LibreTranslate error: ${error.message}`);
	}

	// Fallback translation
	console.log(`🔄 Using fallback translation for: "${englishText}"`);
	return fallbackTranslation(englishText);
};

// Fallback translation an toàn – chỉ thay thế theo từ/cụm từ nguyên vẹn
const fallbackTranslation = (englishText: string): string => {
  const definitionTranslations: { [key: string]: string } = {
    // Common word definitions - Basic
    'hello': 'xin chào',
    'world': 'thế giới',
    
    // Verb definitions - Common
    'to look at': 'nhìn vào',
    'look at': 'nhìn vào',
    'to see': 'nhìn thấy',
    'see': 'nhìn thấy',
    'to view': 'xem',
    'view': 'xem',
    'for a period of time': 'trong một khoảng thời gian',
    'period of time': 'khoảng thời gian',
    'to look at, see, or view for a period of time': 'nhìn, xem hoặc quan sát trong một khoảng thời gian',
    'good': 'tốt',
    'morning': 'buổi sáng',
    'beautiful': 'đẹp',
    'day': 'ngày',
    'today': 'hôm nay',
    'time': 'thời gian',
    'people': 'con người',
    'way': 'cách',
    'year': 'năm',
    'work': 'công việc',
    'thing': 'vật',
    'man': 'người đàn ông',
    'woman': 'người phụ nữ',
    'life': 'cuộc sống',
    'child': 'đứa trẻ',
    'eye': 'mắt',
    'hand': 'bàn tay',
    'head': 'đầu',
    'face': 'khuôn mặt',
    'place': 'nơi',
    'night': 'đêm',
    'water': 'nước',
    'food': 'thức ăn',
    'house': 'nhà',
    'car': 'xe hơi',
    'book': 'sách',
    'school': 'trường học',
    'friend': 'bạn bè',
    'family': 'gia đình',
    'love': 'tình yêu',
    'soul': 'linh hồn',
    'spirit': 'tinh thần',
    'hope': 'hy vọng',
    'dream': 'giấc mơ',
    'future': 'tương lai',
    'past': 'quá khứ',
    'present': 'hiện tại',
    'memory': 'kỷ niệm',
    'thought': 'suy nghĩ',
    'idea': 'ý tưởng',
    'plan': 'kế hoạch',
    'goal': 'mục tiêu',
    'success': 'thành công',
    'failure': 'thất bại',
    'happiness': 'hạnh phúc',
    'sadness': 'nỗi buồn',
    'anger': 'sự giận dữ',
    'fear': 'nỗi sợ hãi',
    'joy': 'niềm vui',
    'war': 'chiến tranh',
    'freedom': 'tự do',
    'justice': 'công lý',
    'lie': 'lời nói dối',
    'honesty': 'sự trung thực',
    'courage': 'lòng dũng cảm',
    'wisdom': 'sự khôn ngoan',
    'knowledge': 'kiến thức',
    'education': 'giáo dục',
    'teacher': 'giáo viên',
    'student': 'học sinh',
    'doctor': 'bác sĩ',
    'nurse': 'y tá',
    'engineer': 'kỹ sư',
    'artist': 'nghệ sĩ',
    'writer': 'nhà văn',
    'singer': 'ca sĩ',
    'dancer': 'vũ công',
    'actor': 'diễn viên',
    'director': 'đạo diễn',
    'manager': 'người quản lý',
    'leader': 'người lãnh đạo',
    'follower': 'người theo dõi',
    'partner': 'đối tác',
    'team': 'đội nhóm',
    'company': 'công ty',
    'business': 'kinh doanh',
    'money': 'tiền',
    'wealth': 'sự giàu có',
    'poverty': 'sự nghèo đói',
    'rich': 'giàu',
    'poor': 'nghèo',
    'expensive': 'đắt',
    'cheap': 'rẻ',
    'big': 'lớn',
    'small': 'nhỏ',
    'tall': 'cao',
    'short': 'thấp',
    'long': 'dài',
    'wide': 'rộng',
    'narrow': 'hẹp',
    'high': 'cao',
    'low': 'thấp',
    'deep': 'sâu',
    'shallow': 'nông',
    'strong': 'mạnh mẽ',
    'weak': 'yếu',
    'hard': 'cứng',
    'soft': 'mềm',
    'hot': 'nóng',
    'cold': 'lạnh',
    'warm': 'ấm',
    'cool': 'mát',
    'light': 'ánh sáng',
    'dark': 'bóng tối',
    'bright': 'sáng',
    'dull': 'mờ',
    'color': 'màu sắc',
    'red': 'đỏ',
    'blue': 'xanh dương',
    'green': 'xanh lá',
    'yellow': 'vàng',
    'black': 'đen',
    'white': 'trắng',
    'brown': 'nâu',
    'purple': 'tím',
    'orange': 'cam',
    'pink': 'hồng',
    'gray': 'xám',
    
    // Academic/Technical terms
    'definition': 'định nghĩa',
    'meaning': 'ý nghĩa',
    'concept': 'khái niệm',
    'theory': 'lý thuyết',
    'principle': 'nguyên tắc',
    'method': 'phương pháp',
    'technique': 'kỹ thuật',
    'strategy': 'chiến lược',
    'approach': 'cách tiếp cận',
    'solution': 'giải pháp',
    'problem': 'vấn đề',
    'issue': 'vấn đề',
    'challenge': 'thách thức',
    'opportunity': 'cơ hội',
    'advantage': 'lợi thế',
    'disadvantage': 'bất lợi',
    'benefit': 'lợi ích',
    'cost': 'chi phí',
    'price': 'giá',
    'value': 'giá trị',
    'quality': 'chất lượng',
    'quantity': 'số lượng',
    'amount': 'số lượng',
    'number': 'số',
    'count': 'đếm',
    'measure': 'đo lường',
    'size': 'kích thước',
    'weight': 'trọng lượng',
    'length': 'chiều dài',
    'width': 'chiều rộng',
    'height': 'chiều cao',
    'depth': 'chiều sâu',
    'area': 'diện tích',
    'volume': 'thể tích',
    'speed': 'tốc độ',
    'distance': 'khoảng cách',
    'direction': 'hướng',
    'position': 'vị trí',
    'location': 'vị trí',
    'space': 'không gian',
    'moment': 'khoảnh khắc',
    'second': 'giây',
    'minute': 'phút',
    'hour': 'giờ',
    'week': 'tuần',
    'month': 'tháng',
    'season': 'mùa',
    'spring': 'mùa xuân',
    'summer': 'mùa hè',
    'autumn': 'mùa thu',
    'winter': 'mùa đông',
    
    // Philosophical/abstract concepts
    'there is a saying that goes': 'có câu nói rằng',
    'the only constant in life is change': 'điều duy nhất không đổi trong cuộc sống là sự thay đổi',
    'it is a simple phrase': 'đó là một cụm từ đơn giản',
    'yet it holds a profound truth': 'nhưng nó chứa đựng một sự thật sâu sắc',
    'everything around us is in a perpetual state of flux': 'mọi thứ xung quanh chúng ta đều ở trạng thái thay đổi liên tục',
    'the seasons': 'các mùa',
    'our relationships': 'các mối quan hệ của chúng ta',
    'our own thoughts and feelings': 'suy nghĩ và cảm xúc của chính chúng ta',
    'learning to embrace this change': 'học cách chấp nhận sự thay đổi này',
    'rather than resisting it': 'thay vì chống lại nó',
    'is a fundamental part of growth': 'là một phần cơ bản của sự phát triển',
    'finding peace': 'tìm thấy sự bình yên',
    'it allows us to adapt': 'nó cho phép chúng ta thích nghi',
    'to learn from new experiences': 'học hỏi từ những trải nghiệm mới',
    'to discover strengths we never knew we had': 'khám phá ra những điểm mạnh mà chúng ta không biết mình có',
    'the journey of life is not about reaching a fixed destination': 'hành trình cuộc sống không phải là đạt đến một đích đến cố định',
    'but about navigating the ever-changing landscape': 'mà là điều hướng qua cảnh quan luôn thay đổi',
    'with an open heart and a curious mind': 'với một trái tim rộng mở và một tâm trí tò mò',
    
    // Individual words with better context
    'there': 'ở đó',
    'is': 'là',
    'saying': 'câu nói',
    'that': 'điều đó',
    'goes': 'đi',
    'only': 'chỉ',
    'constant': 'không đổi',
    'change': 'thay đổi',
    'simple': 'đơn giản',
    'phrase': 'cụm từ',
    'yet': 'tuy nhiên',
    'holds': 'giữ',
    'profound': 'sâu sắc',
    'truth': 'sự thật',
    'around': 'xung quanh',
    'perpetual': 'vĩnh viễn',
    'state': 'trạng thái',
    'flux': 'thay đổi liên tục',
    'seasons': 'các mùa',
    'relationships': 'các mối quan hệ',
    'own': 'riêng',
    'thoughts': 'suy nghĩ',
    'feelings': 'cảm xúc',
    'learning': 'học tập',
    'embrace': 'chấp nhận',
    'rather': 'thay vì',
    'resisting': 'chống lại',
    'fundamental': 'cơ bản',
    'growth': 'tăng trưởng',
    'peace': 'hòa bình',
    'allows': 'cho phép',
    'adapt': 'thích nghi',
    'experiences': 'kinh nghiệm',
    'discover': 'khám phá',
    'strengths': 'điểm mạnh',
    'journey': 'hành trình',
    'reaching': 'đạt được',
    'fixed': 'cố định',
    'destination': 'điểm đến',
    'navigating': 'điều hướng',
    'landscape': 'cảnh quan',
    'heart': 'trái tim',
    'curious': 'tò mò',
    'mind': 'tâm trí',
    
    // Additional common words
    'can': 'có thể',
    'will': 'sẽ',
    'should': 'nên',
    'must': 'phải',
    'may': 'có thể',
    'might': 'có thể',
    'could': 'có thể',
    'would': 'sẽ',
    'do': 'làm',
    'does': 'làm',
    'did': 'đã làm',
    'have': 'có',
    'has': 'có',
    'had': 'đã có',
    'be': 'là',
    'am': 'là',
    'are': 'là',
    'was': 'đã là',
    'were': 'đã là',
    'been': 'đã là',
    'being': 'đang là',
    'get': 'nhận được',
    'gets': 'nhận được',
    'got': 'đã nhận được',
    'gotten': 'đã nhận được',
    'make': 'làm',
    'makes': 'làm',
    'made': 'đã làm',
    'take': 'lấy',
    'takes': 'lấy',
    'took': 'đã lấy',
    'taken': 'đã lấy',
    'sees': 'nhìn thấy',
    'saw': 'đã nhìn thấy',
    'seen': 'đã nhìn thấy',
    'come': 'đến',
    'comes': 'đến',
    'came': 'đã đến',
    'go': 'đi',
    'went': 'đã đi',
    'gone': 'đã đi',
    'know': 'biết',
    'knows': 'biết',
    'knew': 'đã biết',
    'known': 'đã biết',
    'think': 'nghĩ',
    'thinks': 'nghĩ',
    'feel': 'cảm thấy',
    'feels': 'cảm thấy',
    'felt': 'đã cảm thấy',
    'say': 'nói',
    'says': 'nói',
    'said': 'đã nói',
    'tell': 'nói',
    'tells': 'nói',
    'told': 'đã nói',
    'ask': 'hỏi',
    'asks': 'hỏi',
    'asked': 'đã hỏi',
    'give': 'cho',
    'gives': 'cho',
    'gave': 'đã cho',
    'given': 'đã cho',
    'find': 'tìm thấy',
    'finds': 'tìm thấy',
    'found': 'đã tìm thấy',
    'look': 'nhìn',
    'looks': 'nhìn',
    'looked': 'đã nhìn',
    'want': 'muốn',
    'wants': 'muốn',
    'wanted': 'đã muốn',
    'need': 'cần',
    'needs': 'cần',
    'needed': 'đã cần',
    'use': 'sử dụng',
    'uses': 'sử dụng',
    'used': 'đã sử dụng',
    'try': 'thử',
    'tries': 'thử',
    'tried': 'đã thử',
    'help': 'giúp đỡ',
    'helps': 'giúp đỡ',
    'helped': 'đã giúp đỡ',
    'call': 'gọi',
    'calls': 'gọi',
    'called': 'đã gọi',
    'play': 'chơi',
    'plays': 'chơi',
    'played': 'đã chơi',
    'study': 'học',
    'studies': 'học',
    'studied': 'đã học',
    'learn': 'học',
    'learns': 'học',
    'learned': 'đã học',
    'teach': 'dạy',
    'teaches': 'dạy',
    'taught': 'đã dạy',
    'write': 'viết',
    'writes': 'viết',
    'wrote': 'đã viết',
    'written': 'đã viết',
    'read': 'đọc',
    'reads': 'đọc',
    'listen': 'nghe',
    'listens': 'nghe',
    'listened': 'đã nghe',
    'speak': 'nói',
    'speaks': 'nói',
    'spoke': 'đã nói',
    'spoken': 'đã nói',
    'hear': 'nghe',
    'hears': 'nghe',
    'heard': 'đã nghe',
    'watch': 'xem',
    'watches': 'xem',
    'watched': 'đã xem',
    'move': 'di chuyển',
    'moves': 'di chuyển',
    'moved': 'đã di chuyển',
    'run': 'chạy',
    'runs': 'chạy',
    'ran': 'đã chạy',
    'walk': 'đi bộ',
    'walks': 'đi bộ',
    'walked': 'đã đi bộ',
    'sit': 'ngồi',
    'sits': 'ngồi',
    'sat': 'đã ngồi',
    'stand': 'đứng',
    'stands': 'đứng',
    'stood': 'đã đứng',
    'lies': 'nằm',
    'lay': 'đã nằm',
    'sleep': 'ngủ',
    'sleeps': 'ngủ',
    'slept': 'đã ngủ',
    'wake': 'thức dậy',
    'wakes': 'thức dậy',
    'woke': 'đã thức dậy',
    'woken': 'đã thức dậy',
    'eat': 'ăn',
    'eats': 'ăn',
    'ate': 'đã ăn',
    'eaten': 'đã ăn',
    'drink': 'uống',
    'drinks': 'uống',
    'drank': 'đã uống',
    'drunk': 'đã uống',
    'buy': 'mua',
    'buys': 'mua',
    'bought': 'đã mua',
    'sell': 'bán',
    'sells': 'bán',
    'sold': 'đã bán',
    'pay': 'trả tiền',
    'pays': 'trả tiền',
    'paid': 'đã trả tiền',
    'spend': 'tiêu',
    'spends': 'tiêu',
    'spent': 'đã tiêu',
    'save': 'tiết kiệm',
    'saves': 'tiết kiệm',
    'saved': 'đã tiết kiệm',
    'open': 'mở',
    'opens': 'mở',
    'opened': 'đã mở',
    'close': 'đóng',
    'closes': 'đóng',
    'closed': 'đã đóng',
    'start': 'bắt đầu',
    'starts': 'bắt đầu',
    'started': 'đã bắt đầu',
    'stop': 'dừng',
    'stops': 'dừng',
    'stopped': 'đã dừng',
    'begin': 'bắt đầu',
    'begins': 'bắt đầu',
    'began': 'đã bắt đầu',
    'begun': 'đã bắt đầu',
    'end': 'kết thúc',
    'ends': 'kết thúc',
    'ended': 'đã kết thúc',
    'finish': 'hoàn thành',
    'finishes': 'hoàn thành',
    'finished': 'đã hoàn thành',
    'complete': 'hoàn thành',
    'completes': 'hoàn thành',
    'completed': 'đã hoàn thành',
    'create': 'tạo ra',
    'creates': 'tạo ra',
    'created': 'đã tạo ra',
    'build': 'xây dựng',
    'builds': 'xây dựng',
    'built': 'đã xây dựng',
    'break': 'làm vỡ',
    'breaks': 'làm vỡ',
    'broke': 'đã làm vỡ',
    'broken': 'đã làm vỡ',
    'fix': 'sửa chữa',
    'fixes': 'sửa chữa',
    'clean': 'làm sạch',
    'cleans': 'làm sạch',
    'cleaned': 'đã làm sạch',
    'wash': 'rửa',
    'washes': 'rửa',
    'washed': 'đã rửa',
    'cut': 'cắt',
    'cuts': 'cắt',
    'hit': 'đánh',
    'hits': 'đánh',
    'kill': 'giết',
    'kills': 'giết',
    'killed': 'đã giết',
    'die': 'chết',
    'dies': 'chết',
    'died': 'đã chết',
    'live': 'sống',
    'lives': 'sống',
    'lived': 'đã sống',
    'born': 'sinh ra',
    'grow': 'lớn lên',
    'grows': 'lớn lên',
    'grew': 'đã lớn lên',
    'grown': 'đã lớn lên',
    'become': 'trở thành',
    'becomes': 'trở thành',
    'became': 'đã trở thành',
    'seem': 'có vẻ',
    'seems': 'có vẻ',
    'seemed': 'đã có vẻ',
    'appear': 'xuất hiện',
    'appears': 'xuất hiện',
    'appeared': 'đã xuất hiện',
    'sound': 'nghe',
    'sounds': 'nghe',
    'sounded': 'đã nghe',
    'taste': 'nếm',
    'tastes': 'nếm',
    'tasted': 'đã nếm',
    'smell': 'ngửi',
    'smells': 'ngửi',
    'smelled': 'đã ngửi',
    'touch': 'chạm',
    'touches': 'chạm',
    'touched': 'đã chạm',
    
    // Train and transportation vocabulary
    'train': 'tàu hỏa',
    'platform': 'sân ga',
    'station': 'nhà ga',
    'metal': 'kim loại',
    'snake': 'con rắn',
    'disappearing': 'biến mất',
    'shimmering': 'lấp lánh',
    'heat': 'nhiệt',
    'haze': 'sương mù',
    'horizon': 'đường chân trời',
    'silent': 'im lặng',
    'empty': 'trống rỗng',
    'stray': 'lạc',
    'pigeons': 'chim bồ câu',
    'pecking': 'mổ',
    'forgotten': 'bị quên lãng',
    'crumbs': 'vụn bánh',
    'finality': 'tính chất cuối cùng',
    'hung': 'treo',
    'quiet': 'yên lặng',
    'heavy': 'nặng nề',
    'unsaid': 'không nói ra',
    'moments': 'những khoảnh khắc',
    'memories': 'kỷ niệm',
    'clock': 'đồng hồ',
    'ticked': 'tích tắc',
    'indifferent': 'thờ ơ',
    'stories': 'câu chuyện',
    'witnessed': 'chứng kiến',
    'pull': 'kéo',
    'away': 'xa',
    'left': 'để lại',
    'few': 'một vài',
    'air': 'không khí',
    'feeling': 'cảm giác',
    'things': 'những thứ',
    'now': 'bây giờ',
    'on': 'tiếp tục',
    'just': 'vừa'
  };
  
  // 1) Thay thế cụm từ (>= 2 từ) với ranh giới từ, tránh chèn vào giữa chữ
  let out = englishText;
  const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const phraseEntries = Object.entries(definitionTranslations).filter(([k]) => k.includes(' '));
  for (const [phrase, translation] of phraseEntries) {
    const re = new RegExp(`\\b${escape(phrase)}\\b`, 'gi');
    out = out.replace(re, translation);
  }

  // 2) Thay thế từ đơn: chỉ các chuỗi chữ cái nguyên vẹn, bỏ qua token 1 ký tự (a, I)
  out = out.replace(/[A-Za-z]+/g, (w) => {
    if (w.length <= 1) return w;
    const mapped = definitionTranslations[w.toLowerCase()];
    return mapped ? mapped : w;
  });

  // 3) Chuẩn hoá tiếng Việt
  return cleanVi(out);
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
			source = tu.source === 'file' ? tu.fileName || 'File upload' : 'Text input';
		} else {
			source = 'Direct input';
		}

		const tokens = normalizeText(content);
		// MAX_WORDS: -1 hoặc 0 => không giới hạn; mặc định 50 nếu không cấu hình
		const RAW_MAX = Number(process.env.MAX_WORDS ?? 50);
		const MAX_WORDS = (!isFinite(RAW_MAX) || RAW_MAX <= 0) ? -1 : RAW_MAX;
		// Chọn từ quan trọng qua NLP nhẹ + fallback tần suất/độ dài
		const top = await (async () => {
			try {
				let nlp: any = null;
				try {
					// eslint-disable-next-line @typescript-eslint/no-var-requires
					const mod = require('compromise');
					nlp = mod?.default || mod;
				} catch {}
				if (!nlp) throw new Error('compromise not available');
				const doc = nlp(content);
				const importantSet = new Set<string>();
				[doc.nouns(), doc.verbs(), doc.adjectives(), doc.adverbs()].forEach((p: any) => {
					const arr: string[] = (p?.out('array') as string[]) || [];
					for (const w of arr) {
						const normalized = w.toLowerCase().replace(/[^a-z]/g, '');
						if (normalized && !STOP_WORDS.has(normalized)) importantSet.add(normalized);
					}
				});
				// Tính điểm theo tần suất + độ dài
				const freq = new Map<string, number>();
				for (const t of tokens) freq.set(t, (freq.get(t) || 0) + 1);
				const scored = Array.from(new Set(tokens))
					.filter((w) => importantSet.has(w))
					.map((w) => ({ w, score: (freq.get(w) || 0) * 2 + Math.min(w.length, 8) }))
					.sort((a, b) => b.score - a.score)
					.slice(0, MAX_WORDS === -1 ? undefined : MAX_WORDS)
					.map((x) => x.w);
				if (scored.length > 0) return scored;
			} catch {}
			// Fallback theo tần suất/độ dài
			const freq2 = new Map<string, number>();
			for (const t of tokens) freq2.set(t, (freq2.get(t) || 0) + 1);
			const unique = Array.from(new Set(tokens));
			const candidates = unique.filter((w) => w.length >= 6 || (freq2.get(w) || 0) >= 2);
			return candidates.slice(0, MAX_WORDS === -1 ? undefined : MAX_WORDS);
		})();

		// Tối ưu hóa: Kiểm tra cache trước khi query database
		console.log(`🎯 [OPTIMIZE] Processing ${top.length} words with cache optimization`);
		
		const existingWords: any[] = [];
		const wordsToFetch: string[] = [];
		
		// Kiểm tra từng từ trong cache trước
		for (const word of top) {
			const cached = await getVocabularyFromCache(word, user.id);
			if (cached) {
				existingWords.push(cached);
			} else {
				wordsToFetch.push(word);
			}
		}
		
		console.log(`📊 [CACHE] Found ${existingWords.length} cached words, ${wordsToFetch.length} new words to fetch`);


		// Gọi song song có giới hạn
		const fetched = await runWithConcurrency(wordsToFetch, 4, extractFromDictionaryApi);
		const cleaned = fetched.filter(Boolean) as any[];

		// Enrich bằng DeepL cho cả meaning và definition
		let enrichMap: Record<string, any> = {};
		
		// 1. Dịch từ trực tiếp bằng DeepL (book → sách)
		try {
			const wordsToTranslate = cleaned.map((v: any) => v.word).filter(Boolean);
			if (wordsToTranslate.length > 0) {
				console.log(`🌍 [DEEPL] Using DeepL for direct word translation: ${wordsToTranslate.length} words`);
				const translatedWords = await translateBatchWithDeepL(wordsToTranslate, getDeepLLangCode('Vietnamese'), getDeepLLangCode('English'));
				
				cleaned.forEach((v: any, index: number) => {
					if (v.word && translatedWords[index]) {
						const key = v.word.toLowerCase();
						enrichMap[key] = {
							...enrichMap[key],
							meaningVi: translatedWords[index] // Dịch trực tiếp: book → sách
						};
						console.log(`✅ [DEEPL] "${v.word}" → "${translatedWords[index]}"`);
					}
				});
			}
		} catch (error: any) {
			console.log(`⚠️ [DEEPL] DeepL word translation failed: ${error.message}`);
		}
		
		// 2. Dịch meaning từ dictionary API bằng DeepL (definition)
		try {
			const meaningsToTranslate = cleaned.map((v: any) => v.englishMeaning).filter(Boolean);
			if (meaningsToTranslate.length > 0) {
				console.log(`🌍 [DEEPL] Using DeepL for dictionary meanings: ${meaningsToTranslate.length} meanings`);
				const translatedMeanings = await translateBatchWithDeepL(meaningsToTranslate, getDeepLLangCode('Vietnamese'), getDeepLLangCode('English'));
				
				cleaned.forEach((v: any, index: number) => {
					if (v.englishMeaning && translatedMeanings[index]) {
						const key = v.word?.toLowerCase?.();
						if (key) {
							enrichMap[key] = {
								...enrichMap[key],
								definitionVi: translatedMeanings[index] // Dịch meaning từ dictionary: "A written work" → "Một tác phẩm viết"
							};
							console.log(`✅ [DEEPL] Dictionary meaning: "${v.englishMeaning.substring(0, 30)}..." → "${translatedMeanings[index].substring(0, 30)}..."`);
						}
					}
				});
			}
		} catch (error: any) {
			console.log(`⚠️ [DEEPL] DeepL dictionary meaning translation failed: ${error.message}`);
		}


		// Fallback cuối cùng: đảm bảo tất cả từ đều có nghĩa tiếng Việt
		cleaned.forEach((v: any) => {
			const key = v.word?.toLowerCase?.();
			if (key && !enrichMap[key]?.meaningVi) {
				// Tạo nghĩa đơn giản từ từ gốc nếu không có
				const simpleMeaning = `Nghĩa của từ "${v.word}"`;
				enrichMap[key] = {
					...enrichMap[key],
					meaningVi: simpleMeaning
				};
				console.log(`⚠️ [FALLBACK] Created simple meaning for "${v.word}": "${simpleMeaning}"`);
			}
			// Fallback cho definition nếu không có - sử dụng englishMeaning
			if (key && !enrichMap[key]?.definitionVi && v.englishMeaning) {
				enrichMap[key] = {
					...enrichMap[key],
					definitionVi: v.englishMeaning // Sử dụng meaning tiếng Anh làm fallback
				};
				console.log(`⚠️ [FALLBACK] Using English meaning as definition fallback for "${v.word}"`);
			}
		});

		// Enrichment bằng Groq (theo batch) nếu có context dài
        let aiMap: Record<string, any> = {};
        let aiLimited = false;
		try {
			// Enrich TẤT CẢ các từ đã chọn (bao gồm từ đã có trong DB) để đảm bảo UI luôn có gợi ý
			const allWordsForAi = Array.from(new Set(top.map(w => w.toLowerCase())));
			if (allWordsForAi.length > 0) {
				const ai = await enrichWordsWithGroq(allWordsForAi, content);
				aiMap = ai;
            if (allWordsForAi.length > 0 && Object.keys(ai).length === 0) {
              aiLimited = true; // Suy luận: Groq thất bại/ bị rate limit → không có enrich
            }
			}
        } catch {
          aiLimited = true;
        }

		// Lưu/đồng bộ vào MongoDB, đồng thời giữ nguyên thứ tự hiển thị
		const finalList = [] as any[];
		
		// Thêm các từ đã có trong cache trước (từ database)
		for (const existing of existingWords) {
			const keyLower = String(existing.word).toLowerCase();
			const ai = aiMap[keyLower] || {};
			const respItem: any = existing;
			
			// Gắn AI + audioUrl cho từ đã có trong DB
			respItem.topic = ai?.topic || respItem.topic;
			respItem.sense = ai?.sense || respItem.sense;
			respItem.gloss = ai?.gloss || respItem.gloss;
			respItem.collocations = ai?.collocations || respItem.collocations;
			respItem.exampleAi = ai?.exampleAi || respItem.exampleAi;
			respItem.exampleAiVi = ai?.exampleAiVi || respItem.exampleAiVi;
			respItem.cefrAi = ai?.cefrAi || respItem.cefrAi;
			respItem.usefulness = ai?.usefulness ?? respItem.usefulness;
			respItem.audioUrl = `https://translate.google.com/translate_tts?ie=UTF-8&tl=en&client=tw-ob&q=${encodeURIComponent(existing.word)}`;
			
			finalList.push(respItem);
		}
		for (const vocab of cleaned) {
			const keyLower = vocab.word?.toLowerCase?.();
			const enrich = enrichMap[keyLower] || {};
			const ai = aiMap[keyLower] || {};
			if (enrich) {
				// 1. Meaning: Dịch trực tiếp từ bằng DeepL (book → sách) - giữ nguyên field cũ
				if (enrich.meaningVi && typeof enrich.meaningVi === 'string') {
					vocab.meaning = cleanVi(enrich.meaningVi);
					console.log(`✅ [VOCAB] "${vocab.word}" meaning: "${vocab.meaning}"`);
				}
				// 2. Definition: Dịch meaning từ dictionary API bằng DeepL (A written work → Một tác phẩm viết) - tạo field mới
				if (enrich.definitionVi && typeof enrich.definitionVi === 'string') {
					vocab.definition = cleanVi(enrich.definitionVi);
					console.log(`✅ [VOCAB] "${vocab.word}" definition: "${vocab.definition}"`);
				}
				// 3. Explanation: Giữ nguyên định nghĩa tiếng Anh từ dictionary API
				if (vocab.englishMeaning && typeof vocab.englishMeaning === 'string') {
					vocab.explanation = vocab.englishMeaning;
					console.log(`✅ [VOCAB] "${vocab.word}" explanation: "${vocab.explanation.substring(0, 50)}..."`);
				}
				
				// Debug: Kiểm tra dữ liệu cuối cùng
				console.log(`🔍 [FINAL] "${vocab.word}" final data:`, {
					meaning: vocab.meaning,
					definition: vocab.definition,
					explanation: vocab.explanation?.substring(0, 50) + '...'
				});
				if (enrich.exampleEn && typeof enrich.exampleEn === 'string') {
					vocab.example = enrich.exampleEn;
				}
				if (enrich.exampleVi && typeof enrich.exampleVi === 'string') {
					vocab.exampleVi = cleanVi(enrich.exampleVi);
				}

				if (enrich.pronunciation && typeof enrich.pronunciation === 'string') {
					vocab.pronunciation = enrich.pronunciation;
				}
				if (enrich.cefr && typeof enrich.cefr === 'string') {
					vocab.level = enrich.cefr;
					vocab.difficulty = levelToDifficulty((enrich.cefr as any) || 'A1');
				}
				if (enrich.posVi && typeof enrich.posVi === 'string') {
					vocab.partOfSpeechVi = cleanVi(enrich.posVi.toUpperCase());
				}
                if (Array.isArray(enrich.synonyms) && enrich.synonyms.length > 0) {
                    const merged = Array.from(new Set([...(vocab.synonyms || []), ...enrich.synonyms])).slice(0, 3);
                    vocab.synonyms = merged;
                }
				// Fallbacks đảm bảo không trống
				if (!vocab.meaning || String(vocab.meaning).trim().length === 0) {
					if (vocab.definition && String(vocab.definition).trim()) {
						vocab.meaning = vocab.definition;
					} else if (vocab.englishMeaning) {
						try { vocab.meaning = await fallbackTranslation(vocab.englishMeaning); } catch {}
					}
				}
				if (!vocab.definition || String(vocab.definition).trim().length === 0) {
					if (vocab.englishMeaning) {
						try { vocab.definition = await fallbackTranslation(vocab.englishMeaning); } catch {}
					} else if (vocab.meaning) {
						vocab.definition = vocab.meaning;
					}
				}
				if (!vocab.example) vocab.example = '';
				if (!vocab.exampleVi) vocab.exampleVi = '';
			}
			// Merge AI fields
			if (ai) {
				if (ai.topic) (vocab as any).topic = ai.topic;
				if (ai.sense) (vocab as any).sense = cleanVi(ai.sense);
				if (ai.gloss) (vocab as any).gloss = ai.gloss;
				if (ai.exampleAi) (vocab as any).exampleAi = ai.exampleAi;
				if (ai.exampleAiVi) (vocab as any).exampleAiVi = cleanVi(ai.exampleAiVi);
				if (Array.isArray(ai.collocations)) (vocab as any).collocations = ai.collocations.slice(0,6);
				if (ai.cefrAi) (vocab as any).cefrAi = ai.cefrAi;
				if (typeof ai.usefulness === 'number') (vocab as any).usefulness = ai.usefulness;
			}

			// Keep meaning from Groq enrich; no Google priority per request
			try {
				const doc = await Vocabulary.findOneAndUpdate(
					{ userId: user.id, word: vocab.word },
					{
						userId: user.id,
						firebaseUid: user.uid,
						word: vocab.word,
						meaning: vocab.meaning || 'No meaning found',
						englishMeaning: vocab.englishMeaning || vocab.meaning || 'No English meaning found',
						example: vocab.example || '',
						exampleVi: vocab.exampleVi || '',
						pronunciation: vocab.pronunciation || '',
						level: vocab.level || 'Unknown',
						partOfSpeech: vocab.partOfSpeech || '',
						synonyms: vocab.synonyms || [],
						antonyms: vocab.antonyms || [],
						difficulty: vocab.difficulty || 'Medium',
						source: content.substring(0, 100) + (content.length > 100 ? '...' : ''),
						isSaved: false,
					},
					{ upsert: true, new: true }
				);
				
				// Gắn trường AI + audioUrl vào item trả về
				const respItem: any = doc.toObject ? doc.toObject() : doc;
				respItem.topic = ai?.topic || respItem.topic;
				respItem.sense = ai?.sense || respItem.sense;
				respItem.gloss = ai?.gloss || respItem.gloss;
				respItem.collocations = ai?.collocations || respItem.collocations;
				respItem.exampleAi = ai?.exampleAi || respItem.exampleAi;
				respItem.exampleAiVi = ai?.exampleAiVi || respItem.exampleAiVi;
				respItem.cefrAi = ai?.cefrAi || respItem.cefrAi;
				respItem.usefulness = ai?.usefulness ?? respItem.usefulness;
				respItem.audioUrl = `https://translate.google.com/translate_tts?ie=UTF-8&tl=en&client=tw-ob&q=${encodeURIComponent(vocab.word)}`;
				
				// Cache từ vựng mới
				cacheVocabulary(vocab.word, user.id, respItem);
				
				finalList.push(respItem);
				console.log(`✅ Saved/Updated vocabulary for word "${vocab.word}"`);
			} catch (error: any) {
				console.error(`❌ Error processing word "${vocab.word}":`, error.message);
				// Bỏ qua từ bị lỗi, tiếp tục với từ khác
			}
		}

		// Dịch toàn bộ đoạn văn để trả về kèm kết quả
		let translatedText = '';
		try {
			translatedText = await translateFullText(content);
		} catch {}

		// CEFR distribution
		const dist = finalList.reduce((acc: any, v: any) => { const lv = (v.level || 'Unknown').toString(); acc[lv] = (acc[lv]||0)+1; return acc; }, {});

		// Thống kê cache
		const cacheStats = {
			memoryCacheSize: vocabularyCache.size,
			memoryCacheMax: vocabularyCache.max,
			dbCacheSize: dbVocabularyCache.size,
			dbCacheMax: dbVocabularyCache.max,
			cachedWords: existingWords.length,
			newWords: cleaned.length
		};

        res.json({
			success: true,
			message: `Đã trích xuất ${finalList.length} từ vựng (${existingWords.length} từ cache, ${cleaned.length} từ mới)`,
			data: {
				vocabularies: finalList,
				totalWords: finalList.length,
				cachedWords: existingWords.length,
				newWords: cleaned.length,
				source,
				// Trả về đầy đủ bản gốc theo yêu cầu UI
				originalText: content,
				translatedText,
				cefrDistribution: dist,
            cacheStats,
            aiLimited
			}
		});
	} catch (e: any) {
		console.error("Extract vocabulary error:", e);
		res.status(500).json({ success: false, message: e.message || "Lỗi server khi trích xuất từ vựng" });
	}
};

export const getUserVocabularies = async (req: Request, res: Response): Promise<void> => {
	try {
		const user = (req as any).user;
		const vocabularies = await Vocabulary.find({ userId: user.id }).sort({ createdAt: -1 }).limit(50);
		res.json({ success: true, data: { vocabularies, total: vocabularies.length } });
	} catch (e: any) {
		console.error("Get user vocabularies error:", e);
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
		
		// Invalidate cache để cập nhật trạng thái isSaved
		invalidateVocabularyCache(vocabulary.word, user.id);
		
		res.json({ success: true, message: "Đã lưu từ vựng vào bộ từ cá nhân", data: vocabulary });
	} catch (e: any) {
		console.error("Save vocabulary error:", e);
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
		
		// Invalidate cache để cập nhật trạng thái isSaved
		invalidateVocabularyCache(vocabulary.word, user.id);
		
		res.json({ success: true, message: "Đã xóa từ vựng khỏi bộ từ cá nhân", data: vocabulary });
	} catch (e: any) {
		console.error("Remove vocabulary error:", e);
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

		// Thử Google TTS trước
		try {
			const audioContent = await synthesizeWithGoogleTts(word, { languageCode: 'en-US', name: 'en-US-Standard-A' });
			if (audioContent) {
				res.set({
					'Content-Type': 'audio/mp3',
					'Content-Length': audioContent.length.toString(),
				});
				res.send(Buffer.from(audioContent, 'base64'));
				return;
			}
		} catch (error: any) {
			console.log("Google TTS failed:", error.message);
		}

		// Fallback: trả về lỗi để frontend sử dụng Web Speech API
		res.status(404).json({ success: false, message: "TTS không khả dụng, sử dụng Web Speech API" });
	} catch (e: any) {
		console.error("TTS error:", e);
		res.status(500).json({ success: false, message: e.message || "Lỗi server khi phát âm" });
	}
};

// Thêm nhanh một từ vào bộ từ (dùng trong popup Ctrl+L)
export const addVocabularyQuick = async (req: Request, res: Response): Promise<void> => {
    try {
        const { word } = req.body as { word?: string };
        const user = (req as any).user;
        if (!word || !/^[a-zA-Z\-']{2,}$/.test(word)) {
            res.status(400).json({ success: false, message: 'Từ không hợp lệ' });
            return;
        }

        // Kiểm tra cache trước
        const cached = await getVocabularyFromCache(word, user.id);
        if (cached) {
            res.json({ success: true, message: 'Từ đã có trong bộ từ', data: cached });
            return;
        }

        // Sử dụng upsert để tránh duplicate key error
        const fetched = await extractFromDictionaryApi(word.toLowerCase());
        if (!fetched) {
            res.status(404).json({ success: false, message: 'Không tìm thấy dữ liệu cho từ này' });
            return;
        }
        
        const vocab = await Vocabulary.findOneAndUpdate(
            { userId: user.id, word: word.toLowerCase() },
            {
                userId: user.id,
                firebaseUid: user.uid,
                word: fetched.word,
                meaning: fetched.meaning || 'No meaning found',
                englishMeaning: fetched.englishMeaning || fetched.meaning || '',
                example: fetched.example || '',
                pronunciation: fetched.pronunciation || '',
                level: fetched.level || 'Unknown',
                partOfSpeech: fetched.partOfSpeech || '',
                synonyms: fetched.synonyms || [],
                antonyms: fetched.antonyms || [],
                difficulty: fetched.difficulty || 'Medium',
                source: 'popup-quick-add',
                isSaved: true,
            },
            { upsert: true, new: true }
        );

        // Cache từ vựng mới
        cacheVocabulary(word, user.id, vocab);

        res.json({ success: true, message: 'Đã thêm vào bộ từ', data: vocab });
    } catch (e: any) {
        console.error('addVocabularyQuick error:', e);
        res.status(500).json({ success: false, message: e.message || 'Lỗi server khi thêm từ' });
    }
};

// Thêm endpoint để xem thống kê cache
export const getCacheStats = async (req: Request, res: Response): Promise<void> => {
    try {
        const stats = {
            memoryCache: {
                size: vocabularyCache.size,
                max: vocabularyCache.max,
                ttl: vocabularyCache.ttl
            },
            dbCache: {
                size: dbVocabularyCache.size,
                max: dbVocabularyCache.max,
                ttl: dbVocabularyCache.ttl
            },
            dictionaryCache: {
                size: dictCache.size
            },
            translateCache: {
                size: translateCache.size
            }
        };

        res.json({ 
            success: true, 
            message: 'Cache statistics retrieved successfully',
            data: stats 
        });
    } catch (e: any) {
        console.error('Get cache stats error:', e);
        res.status(500).json({ 
            success: false, 
            message: e.message || 'Lỗi server khi lấy thống kê cache' 
        });
    }
};

// Thêm endpoint để xóa cache
export const clearCache = async (req: Request, res: Response): Promise<void> => {
    try {
        const { type } = req.query as { type?: string };
        
        if (type === 'memory') {
            vocabularyCache.clear();
            dbVocabularyCache.clear();
        } else if (type === 'dictionary') {
            dictCache.clear();
        } else if (type === 'translate') {
            translateCache.clear();
        } else {
            // Xóa tất cả
            vocabularyCache.clear();
            dbVocabularyCache.clear();
            dictCache.clear();
            translateCache.clear();
        }

        res.json({ 
            success: true, 
            message: `Đã xóa cache ${type || 'tất cả'}` 
        });
    } catch (e: any) {
        console.error('Clear cache error:', e);
        res.status(500).json({ 
            success: false, 
            message: e.message || 'Lỗi server khi xóa cache' 
        });
    }
};
