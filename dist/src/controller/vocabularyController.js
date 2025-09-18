"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getTtsAudio = exports.removeVocabulary = exports.saveVocabulary = exports.getUserVocabularies = exports.extractVocabularyFromText = void 0;
const axios_1 = __importDefault(require("axios"));
const Vocabulary_1 = require("../models/Vocabulary");
const TextUpload_1 = require("../models/TextUpload");
// TTS bằng Google Cloud
const googleTts_1 = require("../config/googleTts");
// LibreTranslate cho việc dịch nghĩa
const libreTranslate_1 = require("../config/libreTranslate");
// Bộ stop words để loại bỏ các từ chức năng
const STOP_WORDS = new Set([
    "the", "and", "for", "are", "but", "not", "you", "your", "yours", "their", "theirs", "our", "ours", "this", "that", "those", "these",
    "with", "from", "have", "has", "had", "was", "were", "been", "being", "into", "onto", "over", "under", "above", "below", "about",
    "after", "before", "because", "as", "than", "then", "very", "much", "many", "some", "any", "each", "other", "more", "most", "such",
    "there", "here", "where", "when", "while", "who", "whom", "whose", "which", "what", "why", "how", "can", "could", "should", "would",
    "will", "shall", "do", "does", "did", "done", "to", "too", "off", "on", "in", "out", "at", "by", "of", "if", "or", "nor", "so",
    "is", "am", "be", "it", "its", "a", "an", "also"
]);
// Ước lượng CEFR và độ khó từ độ dài và tần suất (đơn giản hoá)
const estimateLevel = (word) => {
    if (word.length <= 4)
        return "A1";
    if (word.length <= 5)
        return "A2";
    if (word.length <= 7)
        return "B1";
    if (word.length <= 9)
        return "B2";
    if (word.length <= 12)
        return "C1";
    return "C2";
};
const levelToDifficulty = (level) => {
    if (level === "C1" || level === "C2")
        return "hard";
    if (level === "B1" || level === "B2")
        return "medium";
    return "easy";
};
const normalizeText = (text) => text
    .toLowerCase()
    .replace(/[^a-z\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w && w.length > 2 && !STOP_WORDS.has(w));
const pickPhonetic = (entry) => {
    var _a, _b;
    if (entry === null || entry === void 0 ? void 0 : entry.phonetic)
        return entry.phonetic;
    const p = ((_a = entry === null || entry === void 0 ? void 0 : entry.phonetics) === null || _a === void 0 ? void 0 : _a.find((x) => x.text)) || ((_b = entry === null || entry === void 0 ? void 0 : entry.phonetics) === null || _b === void 0 ? void 0 : _b[0]);
    return (p === null || p === void 0 ? void 0 : p.text) || "";
};
const pickAudio = (entry) => {
    var _a;
    const p = (_a = entry === null || entry === void 0 ? void 0 : entry.phonetics) === null || _a === void 0 ? void 0 : _a.find((x) => x.audio);
    return p === null || p === void 0 ? void 0 : p.audio;
};
// Tạo câu ví dụ đơn giản nếu API không trả về
const generateExample = (word, pos) => {
    const w = word;
    const p = (pos || '').toLowerCase();
    if (p.includes('verb'))
        return `I ${w} every day.`;
    if (p.includes('adjective'))
        return `It is very ${w}.`;
    if (p.includes('adverb'))
        return `She speaks ${w}.`;
    // noun hoặc mặc định
    return `This is a ${w}.`;
};
// Caches trong tiến trình để giảm số lần gọi API
const dictCache = new Map();
const translateCache = new Map();
// Chuẩn hoá kết quả tiếng Việt: loại ký tự thừa, chuẩn dấu cách trước dấu câu
const cleanVi = (s) => {
    return s.replace(/[\s\n]+/g, ' ').replace(/\s+([,.!?;:])/g, '$1').replace(/^"|"$/g, '').trim();
};
const extractFromDictionaryApi = (word) => __awaiter(void 0, void 0, void 0, function* () {
    var _a, _b;
    try {
        let data = dictCache.get(word);
        if (!data) {
            const response = yield axios_1.default.get(`https://api.dictionaryapi.dev/api/v2/entries/en/${word}`);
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
            let synonyms = [];
            let antonyms = [];
            let difficulty = 'Medium';
            if (meanings.length > 0) {
                const firstMeaning = meanings[0];
                meaning = ((_b = (_a = firstMeaning.definitions) === null || _a === void 0 ? void 0 : _a[0]) === null || _b === void 0 ? void 0 : _b.definition) || 'No definition found';
                // Dịch nghĩa sang tiếng Việt sử dụng LibreTranslate
                let meaningVi = meaning;
                try {
                    meaningVi = yield (0, libreTranslate_1.translateWithLibreTranslate)(meaning, 'vi', 'en');
                }
                catch (error) {
                    console.log(`Translation failed for "${word}":`, error);
                    meaningVi = meaning; // Fallback to English
                }
                // Thu thập nhiều câu ví dụ
                const examplesCollected = [];
                for (const m of meanings) {
                    const defs = (m === null || m === void 0 ? void 0 : m.definitions) || [];
                    for (const def of defs) {
                        if (def.example && examplesCollected.length < 2) {
                            examplesCollected.push(def.example);
                        }
                    }
                }
                example = examplesCollected.length > 0 ? examplesCollected.join(' ') : generateExample(word, firstMeaning.partOfSpeech || '');
                partOfSpeech = firstMeaning.partOfSpeech || '';
                level = estimateLevel(word);
                difficulty = levelToDifficulty(level);
                // Dịch meaning sang tiếng Việt
                try {
                    if (meaningVi && meaningVi !== meaning) {
                        meaning = meaningVi;
                    }
                }
                catch (error) {
                    console.log(`⚠️ Translation failed for "${word}":`, error);
                }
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
                // Dịch synonyms và antonyms sang tiếng Việt
                try {
                    const synonymsVi = yield Promise.all(synonyms.slice(0, 3).map((syn) => __awaiter(void 0, void 0, void 0, function* () {
                        try {
                            return yield (0, libreTranslate_1.translateWithLibreTranslate)(syn, 'vi', 'en');
                        }
                        catch (error) {
                            return syn;
                        }
                    })));
                    // Lưu synonyms tiếng Việt vào object trả về
                    word.synonymsVi = synonymsVi;
                }
                catch (error) {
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
    }
    catch (error) {
        console.error(`Error fetching word "${word}":`, error.message);
        return null;
    }
});
// Delay để tránh rate limit
const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));
// Chạy song song có giới hạn
const runWithConcurrency = (items, concurrency, fn) => __awaiter(void 0, void 0, void 0, function* () {
    const results = [];
    const chunks = [];
    for (let i = 0; i < items.length; i += concurrency) {
        chunks.push(items.slice(i, i + concurrency));
    }
    for (const chunk of chunks) {
        const chunkResults = yield Promise.all(chunk.map(fn));
        results.push(...chunkResults.filter(Boolean));
        // Delay giữa các chunk để tránh rate limit
        if (chunks.indexOf(chunk) < chunks.length - 1) {
            yield delay(900);
        }
    }
    return results;
});
// Dịch mảng từ sang tiếng Việt
const translateArrayToVi = (words) => __awaiter(void 0, void 0, void 0, function* () {
    var _a;
    const out = [];
    for (const w of words) {
        const key = `t:${w}`;
        if (translateCache.has(key)) {
            out.push(translateCache.get(key));
            continue;
        }
        let vi = '';
        try {
            const r = yield axios_1.default.post('https://libretranslate.de/translate', {
                q: w,
                source: 'en',
                target: 'vi',
                format: 'text'
            }, {
                timeout: 15000,
                headers: { 'Content-Type': 'application/json' }
            });
            vi = (((_a = r.data) === null || _a === void 0 ? void 0 : _a.translatedText) || '').trim();
        }
        catch (_b) { }
        if (!vi)
            vi = w;
        translateCache.set(key, vi);
        out.push(vi);
    }
    return out;
});
// Dịch toàn bộ đoạn văn (không cắt câu)
const translateFullText = (text) => __awaiter(void 0, void 0, void 0, function* () {
    var _a;
    const key = `t:${text}`;
    if (translateCache.has(key))
        return translateCache.get(key);
    // Chỉ sử dụng LibreTranslate (không cần key, dịch tốt nhất)
    try {
        const r = yield axios_1.default.post('https://libretranslate.de/translate', {
            q: text,
            source: 'en',
            target: 'vi',
            format: 'text'
        }, {
            timeout: 25000
        });
        const vi = (((_a = r.data) === null || _a === void 0 ? void 0 : _a.translatedText) || '').trim();
        if (vi && vi !== text) {
            console.log(`✅ LibreTranslate full text: "${text.substring(0, 50)}..." → "${vi.substring(0, 50)}..."`);
            translateCache.set(key, vi);
            return vi;
        }
    }
    catch (e) {
        console.log("⚠️ LibreTranslate full text error:", (e === null || e === void 0 ? void 0 : e.message) || e);
    }
    // Fallback: sử dụng fallback translation cho từng câu
    console.log(`🔄 Using fallback translation for full text: "${text.substring(0, 50)}..."`);
    const sentences = text.split(/(?<=[.!?])\s+/).filter(s => s.trim());
    const translatedSentences = sentences.map(sentence => fallbackTranslation(sentence.trim()));
    const result = translatedSentences.join(' ');
    translateCache.set(key, result);
    return result;
});
// Function dịch nghĩa sang tiếng Việt: chỉ sử dụng LibreTranslate (không cần key, dịch tốt nhất)
const translateToVietnamese = (englishText) => __awaiter(void 0, void 0, void 0, function* () {
    // Chỉ sử dụng LibreTranslate (không cần key, dịch tốt nhất)
    try {
        const response = yield axios_1.default.post('https://libretranslate.de/translate', {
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
    }
    catch (error) {
        console.log(`⚠️ LibreTranslate error: ${error.message}`);
    }
    // Fallback translation
    console.log(`🔄 Using fallback translation for: "${englishText}"`);
    return fallbackTranslation(englishText);
});
// Fallback translation an toàn – chỉ thay thế theo từ/cụm từ nguyên vẹn
const fallbackTranslation = (englishText) => {
    const definitionTranslations = {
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
    const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const phraseEntries = Object.entries(definitionTranslations).filter(([k]) => k.includes(' '));
    for (const [phrase, translation] of phraseEntries) {
        const re = new RegExp(`\\b${escape(phrase)}\\b`, 'gi');
        out = out.replace(re, translation);
    }
    // 2) Thay thế từ đơn: chỉ các chuỗi chữ cái nguyên vẹn, bỏ qua token 1 ký tự (a, I)
    out = out.replace(/[A-Za-z]+/g, (w) => {
        if (w.length <= 1)
            return w;
        const mapped = definitionTranslations[w.toLowerCase()];
        return mapped ? mapped : w;
    });
    // 3) Chuẩn hoá tiếng Việt
    return cleanVi(out);
};
const extractVocabularyFromText = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { text, textUploadId } = req.body;
        const user = req.user;
        if (!text && !textUploadId) {
            res.status(400).json({ success: false, message: "Vui lòng cung cấp text hoặc textUploadId" });
            return;
        }
        let content = text || "";
        let source = "";
        if (textUploadId) {
            const tu = yield TextUpload_1.TextUpload.findOne({ _id: textUploadId, userId: user.id });
            if (!tu) {
                res.status(404).json({ success: false, message: "Không tìm thấy text upload" });
                return;
            }
            content = tu.content;
            source = tu.source === 'file' ? tu.fileName || 'File upload' : 'Text input';
        }
        else {
            source = 'Direct input';
        }
        const tokens = normalizeText(content);
        const MAX_WORDS = Number(process.env.MAX_WORDS || 12);
        // Chọn từ quan trọng qua NLP nhẹ + fallback tần suất/độ dài
        const top = yield (() => __awaiter(void 0, void 0, void 0, function* () {
            try {
                let nlp = null;
                try {
                    // eslint-disable-next-line @typescript-eslint/no-var-requires
                    const mod = require('compromise');
                    nlp = (mod === null || mod === void 0 ? void 0 : mod.default) || mod;
                }
                catch (_a) { }
                if (!nlp)
                    throw new Error('compromise not available');
                const doc = nlp(content);
                const importantSet = new Set();
                [doc.nouns(), doc.verbs(), doc.adjectives(), doc.adverbs()].forEach((p) => {
                    const arr = (p === null || p === void 0 ? void 0 : p.out('array')) || [];
                    for (const w of arr) {
                        const normalized = w.toLowerCase().replace(/[^a-z]/g, '');
                        if (normalized && !STOP_WORDS.has(normalized))
                            importantSet.add(normalized);
                    }
                });
                // Tính điểm theo tần suất + độ dài
                const freq = new Map();
                for (const t of tokens)
                    freq.set(t, (freq.get(t) || 0) + 1);
                const scored = Array.from(new Set(tokens))
                    .filter((w) => importantSet.has(w))
                    .map((w) => ({ w, score: (freq.get(w) || 0) * 2 + Math.min(w.length, 8) }))
                    .sort((a, b) => b.score - a.score)
                    .slice(0, MAX_WORDS)
                    .map((x) => x.w);
                if (scored.length > 0)
                    return scored;
            }
            catch (_b) { }
            // Fallback theo tần suất/độ dài
            const freq2 = new Map();
            for (const t of tokens)
                freq2.set(t, (freq2.get(t) || 0) + 1);
            const unique = Array.from(new Set(tokens));
            const candidates = unique.filter((w) => w.length >= 6 || (freq2.get(w) || 0) >= 2);
            return candidates.slice(0, MAX_WORDS);
        }))();
        // Bỏ qua từ đã tồn tại trong DB
        const existingDocs = yield Vocabulary_1.Vocabulary.find({ userId: user.id, word: { $in: top } });
        const existingMap = new Map();
        for (const d of existingDocs)
            existingMap.set(d.word, d);
        const wordsToFetch = top.filter((w) => !existingMap.has(w));
        // Gọi song song có giới hạn
        const fetched = yield runWithConcurrency(wordsToFetch, 4, extractFromDictionaryApi);
        const cleaned = fetched.filter(Boolean);
        // Lưu/đồng bộ vào MongoDB, đồng thời giữ nguyên thứ tự hiển thị
        const finalList = [];
        // Thêm các từ có sẵn trước, theo đúng thứ tự top
        for (const w of top) {
            if (existingMap.has(w))
                finalList.push(existingMap.get(w));
        }
        for (const vocab of cleaned) {
            try {
                const existed = yield Vocabulary_1.Vocabulary.findOne({ userId: user.id, word: vocab.word });
                if (!existed) {
                    const doc = yield Vocabulary_1.Vocabulary.create({
                        userId: user.id,
                        firebaseUid: user.uid,
                        word: vocab.word,
                        meaning: vocab.meaning || 'No meaning found',
                        englishMeaning: vocab.englishMeaning || vocab.meaning || 'No English meaning found',
                        example: vocab.example || '',
                        pronunciation: vocab.pronunciation || '',
                        level: vocab.level || 'Unknown',
                        partOfSpeech: vocab.partOfSpeech || '',
                        synonyms: vocab.synonyms || [],
                        antonyms: vocab.antonyms || [],
                        difficulty: vocab.difficulty || 'Medium',
                        source: content.substring(0, 100) + (content.length > 100 ? '...' : ''),
                        isSaved: false,
                    });
                    finalList.push(doc);
                    console.log(`✅ Saved vocabulary for word "${vocab.word}"`);
                }
                else {
                    finalList.push(existed);
                    console.log(`⚠️ Vocabulary for word "${vocab.word}" already exists`);
                }
            }
            catch (error) {
                console.error(`❌ Error processing word "${vocab.word}":`, error.message);
                // Bỏ qua từ bị lỗi, tiếp tục với từ khác
            }
        }
        // Dịch toàn bộ đoạn văn để trả về kèm kết quả
        let translatedText = '';
        try {
            translatedText = yield translateFullText(content);
        }
        catch (_a) { }
        res.json({
            success: true,
            message: `Đã trích xuất ${finalList.length} từ vựng`,
            data: {
                vocabularies: finalList,
                totalWords: finalList.length,
                source,
                originalText: content.substring(0, 200) + (content.length > 200 ? '...' : ''),
                translatedText,
            }
        });
    }
    catch (e) {
        console.error("Extract vocabulary error:", e);
        res.status(500).json({ success: false, message: e.message || "Lỗi server khi trích xuất từ vựng" });
    }
});
exports.extractVocabularyFromText = extractVocabularyFromText;
const getUserVocabularies = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const user = req.user;
        const vocabularies = yield Vocabulary_1.Vocabulary.find({ userId: user.id }).sort({ createdAt: -1 }).limit(50);
        res.json({ success: true, data: { vocabularies, total: vocabularies.length } });
    }
    catch (e) {
        console.error("Get user vocabularies error:", e);
        res.status(500).json({ success: false, message: e.message || "Lỗi server khi lấy danh sách từ vựng" });
    }
});
exports.getUserVocabularies = getUserVocabularies;
const saveVocabulary = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { vocabularyId } = req.params;
        const user = req.user;
        const vocabulary = yield Vocabulary_1.Vocabulary.findOneAndUpdate({ _id: vocabularyId, userId: user.id }, { isSaved: true }, { new: true });
        if (!vocabulary) {
            res.status(404).json({ success: false, message: "Không tìm thấy từ vựng" });
            return;
        }
        res.json({ success: true, message: "Đã lưu từ vựng vào bộ từ cá nhân", data: vocabulary });
    }
    catch (e) {
        console.error("Save vocabulary error:", e);
        res.status(500).json({ success: false, message: e.message || "Lỗi server khi lưu từ vựng" });
    }
});
exports.saveVocabulary = saveVocabulary;
const removeVocabulary = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { vocabularyId } = req.params;
        const user = req.user;
        const vocabulary = yield Vocabulary_1.Vocabulary.findOneAndUpdate({ _id: vocabularyId, userId: user.id }, { isSaved: false }, { new: true });
        if (!vocabulary) {
            res.status(404).json({ success: false, message: "Không tìm thấy từ vựng" });
            return;
        }
        res.json({ success: true, message: "Đã xóa từ vựng khỏi bộ từ cá nhân", data: vocabulary });
    }
    catch (e) {
        console.error("Remove vocabulary error:", e);
        res.status(500).json({ success: false, message: e.message || "Lỗi server khi xóa từ vựng" });
    }
});
exports.removeVocabulary = removeVocabulary;
const getTtsAudio = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { word } = req.query;
        if (!word) {
            res.status(400).json({ success: false, message: "Vui lòng cung cấp từ cần phát âm" });
            return;
        }
        // Thử Google TTS trước
        try {
            const audioContent = yield (0, googleTts_1.synthesizeWithGoogleTts)(word, { languageCode: 'en-US', name: 'en-US-Standard-A' });
            if (audioContent) {
                res.set({
                    'Content-Type': 'audio/mp3',
                    'Content-Length': audioContent.length.toString(),
                });
                res.send(Buffer.from(audioContent, 'base64'));
                return;
            }
        }
        catch (error) {
            console.log("Google TTS failed:", error.message);
        }
        // Fallback: trả về lỗi để frontend sử dụng Web Speech API
        res.status(404).json({ success: false, message: "TTS không khả dụng, sử dụng Web Speech API" });
    }
    catch (e) {
        console.error("TTS error:", e);
        res.status(500).json({ success: false, message: e.message || "Lỗi server khi phát âm" });
    }
});
exports.getTtsAudio = getTtsAudio;
