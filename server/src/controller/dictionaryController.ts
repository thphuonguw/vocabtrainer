import { Request, Response } from 'express';
import axios from 'axios';
import { DictionaryHistory } from '../models/DictionaryHistory';
import { catchAsync } from '../middleware/errorHandler';
import { ResponseHandler, AppError } from '../utils/response';
import { translateBatchWithDeepL, getDeepLLangCode } from '../config/deepl';
import { generateWithGroq } from '../config/groq';

// Language detection function
const detectLanguage = (text: string): 'en' | 'vi' => {
  // Simple regex-based detection
  const vietnameseRegex = /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i;
  const englishRegex = /^[a-zA-Z\s\-']+$/;
  
  if (vietnameseRegex.test(text)) {
    return 'vi';
  } else if (englishRegex.test(text)) {
    return 'en';
  } else {
    // Default to English if unclear
    return 'en';
  }
};

// Generate audio URL using Google Translate TTS (lightweight public endpoint)
const generateAudioUrl = (word: string, language: 'en' | 'vi'): string => {
  const encodedWord = encodeURIComponent(word.toLowerCase());
  const langCode = language === 'en' ? 'en' : 'vi';
  // Note: Endpoint returns short MP3 audio suitable for quick preview
  return `https://translate.google.com/translate_tts?ie=UTF-8&tl=${langCode}&client=tw-ob&q=${encodedWord}`;
};

// Fallback: fetch IPA/pronunciation from dictionaryapi.dev
const fetchIpaFromOpenDict = async (word: string): Promise<{ ipa?: string; audio?: string }> => {
  try {
    const r = await axios.get(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word)}`, { timeout: 8000 });
    const entry = Array.isArray(r.data) ? r.data[0] : null;
    const phonetics = entry?.phonetics || [];
    const ipa: string | undefined = phonetics.find((p: any) => p?.text)?.text || phonetics[0]?.text;
    const audio: string | undefined = phonetics.find((p: any) => p?.audio)?.audio || phonetics[0]?.audio;
    return { ipa, audio };
  } catch {
    return {};
  }
};

// Fetch the first example sentence from dictionaryapi.dev (if available)
const fetchFirstExampleFromOpenDict = async (word: string): Promise<string | undefined> => {
  try {
    const r = await axios.get(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word)}`, { timeout: 8000 });
    const entry = Array.isArray(r.data) ? r.data[0] : null;
    const meanings = entry?.meanings || [];
    for (const m of meanings) {
      const defs = Array.isArray(m?.definitions) ? m.definitions : [];
      const defWithEx = defs.find((d: any) => typeof d?.example === 'string' && d.example.trim());
      if (defWithEx?.example) return String(defWithEx.example);
    }
    return undefined;
  } catch {
    return undefined;
  }
};

// Enhanced dictionary lookup with smart system
const enrichDictionaryData = async (word: string, language: 'en' | 'vi'): Promise<any> => {
  try {
    const prompt = `
Tạo thông tin từ điển chi tiết cho từ "${word}" (${language === 'en' ? 'tiếng Anh' : 'tiếng Việt'}).

YÊU CẦU:
1. Phiên âm: Sử dụng ký hiệu IPA chuẩn
2. Loại từ: Danh từ, động từ, tính từ, trạng từ, v.v.
3. Ví dụ: 2-3 câu ví dụ ngắn gọn, dễ hiểu
4. Từ đồng nghĩa: CHỈ 2-3 từ cùng nghĩa (lowercase)
5. Từ trái nghĩa: CHỈ 2-3 từ trái nghĩa (lowercase)
6. Từ liên quan: 2-3 từ cùng chủ đề
7. CEFR Level: A1, A2, B1, B2, C1, C2
8. Độ khó: easy, medium, hard

ĐỊNH DẠNG JSON:
{
  "word": "${word}",
  "pronunciation": "/phiên âm IPA/",
  "partOfSpeech": "loại từ",
  "examples": ["ví dụ 1", "ví dụ 2", "ví dụ 3"],
  "synonyms": ["từ đồng nghĩa 1", "từ đồng nghĩa 2"],
  "antonyms": ["từ trái nghĩa 1", "từ trái nghĩa 2"],
  "relatedWords": ["từ liên quan 1", "từ liên quan 2"],
  "cefrLevel": "A1",
  "difficulty": "easy",
  "definition": "định nghĩa ngắn gọn",
  "etymology": "nguồn gốc từ (nếu có)"
}

Chỉ trả về JSON hợp lệ, không có text thừa.
`;

    const response = await generateWithGroq(prompt);
    if (!response) {
      throw new Error('No response from Groq');
    }

    // Parse JSON response
    const jsonMatch = response.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error('Invalid JSON response');
    }

    const parsed = JSON.parse(jsonMatch[0]);
    // Giới hạn kích thước mảng phòng trường hợp model trả vượt yêu cầu
    if (Array.isArray(parsed.synonyms)) parsed.synonyms = parsed.synonyms.slice(0, 3);
    if (Array.isArray(parsed.antonyms)) parsed.antonyms = parsed.antonyms.slice(0, 3);
    if (Array.isArray(parsed.examples)) parsed.examples = parsed.examples.slice(0, 3);
    if (Array.isArray(parsed.relatedWords)) parsed.relatedWords = parsed.relatedWords.slice(0, 3);
    return parsed;
  } catch (error) {
    console.error('Groq enrichment failed:', error);
    // Return fallback data based on word
    const fallbackData = {
      word: word,
      pronunciation: '',
      partOfSpeech: 'noun',
      examples: [`This is a ${word}.`, `I like ${word}.`],
      synonyms: ['similar', 'related'],
      antonyms: ['opposite', 'different'],
      relatedWords: ['associated', 'connected'],
      cefrLevel: 'A1',
      difficulty: 'easy' as 'easy' | 'medium' | 'hard',
      definition: `A ${word} is something important.`,
      etymology: ''
    };
    
    // Simple word-based fallback
    if (word.length > 6) {
      fallbackData.cefrLevel = 'B1';
      fallbackData.difficulty = 'medium';
    }
    if (word.length > 10) {
      fallbackData.cefrLevel = 'B2';
      fallbackData.difficulty = 'hard';
    }
    
    return fallbackData;
  }
};

// Main dictionary lookup function
export const dictionaryLookup = catchAsync(async (req: Request, res: Response) => {
  const { word, format } = req.query as { word?: string; format?: string };
  
  if (!word || typeof word !== 'string' || word.trim().length === 0) {
    throw new AppError('Word parameter is required', 400);
  }

  const inputWord = word.trim();
  console.log(`🔍 Dictionary lookup for: "${inputWord}"`);

  // Step 1: Detect language
  const detectedLanguage = detectLanguage(inputWord);
  console.log(`🌐 Detected language: ${detectedLanguage}`);

  // Step 2: Translate using DeepL
  let translation = '';
  try {
    const targetLang = detectedLanguage === 'en' ? 'vi' : 'en';
    const translations = await translateBatchWithDeepL(
      [inputWord], 
      getDeepLLangCode(targetLang === 'vi' ? 'Vietnamese' : 'English'),
      getDeepLLangCode(detectedLanguage === 'vi' ? 'Vietnamese' : 'English')
    );
    translation = translations[0] || inputWord;
    console.log(`🌍 Translation: "${inputWord}" → "${translation}"`);
  } catch (error) {
    console.error('DeepL translation failed:', error);
    translation = inputWord; // Fallback
  }

  // Step 3: Enrich with smart system
  const enrichedData = await enrichDictionaryData(inputWord, detectedLanguage);
  console.log(`🤖 Groq enrichment completed for: "${inputWord}"`);

  // Step 4: Pronunciation & audio
  let pronunciation: string = enrichedData.pronunciation || '';
  let audioUrl: string = '';
  try {
    const { ipa, audio } = await fetchIpaFromOpenDict(inputWord);
    pronunciation = pronunciation || ipa || '';
    audioUrl = audio || '';
  } catch {}
  if (!audioUrl) {
    audioUrl = generateAudioUrl(inputWord, detectedLanguage);
  }

  // Prefer one example from dictionaryapi.dev if available
  const exampleFromOpenDict = await fetchFirstExampleFromOpenDict(inputWord);

  // Step 5: Combine results (rich format)
  const result = {
    input: {
      word: inputWord,
      language: detectedLanguage,
      translation: translation
    },
    dictionary: {
      word: enrichedData.word || inputWord,
      pronunciation,
      partOfSpeech: enrichedData.partOfSpeech || 'noun',
      definition: enrichedData.definition || translation,
      examples: exampleFromOpenDict ? [exampleFromOpenDict] : (enrichedData.examples || []).slice(0, 1),
      synonyms: (enrichedData.synonyms || []).slice(0, 3),
      antonyms: (enrichedData.antonyms || []).slice(0, 3),
      relatedWords: (enrichedData.relatedWords || []).slice(0, 3),
      cefrLevel: enrichedData.cefrLevel || 'A1',
      difficulty: enrichedData.difficulty || 'easy',
      etymology: enrichedData.etymology || ''
    },
    audio: {
      url: audioUrl,
      language: detectedLanguage
    },
    metadata: {
      source: 'Smart Dictionary',
      timestamp: new Date().toISOString(),
      confidence: 0.95
    }
  };

  console.log(`✅ Dictionary lookup completed for: "${inputWord}"`);

  // Save user search history (non-blocking)
  try {
    const userId = (req as any).user?.id;
    if (userId) {
      await DictionaryHistory.create({ userId, word: inputWord, language: detectedLanguage });
    }
  } catch (e) {
    // ignore
  }

  // Support simplified dictionary-like format
  if ((format || '').toLowerCase() === 'simple') {
    const dict = result.dictionary;
    const simple = {
      word: result.input.word,
      language: result.input.language,
      meaningVi: result.input.translation,
      definition: dict.definition,
      examples: Array.isArray(dict.examples) ? dict.examples.slice(0, 1) : [],
      synonyms: Array.isArray(dict.synonyms)
        ? Array.from(new Set(dict.synonyms.map((s: string) => String(s).toLowerCase()))).slice(0, 3)
        : [],
      antonyms: Array.isArray(dict.antonyms)
        ? Array.from(new Set(dict.antonyms.map((s: string) => String(s).toLowerCase()))).slice(0, 3)
        : [],
      related: Array.isArray(dict.relatedWords)
        ? Array.from(new Set(dict.relatedWords.map((s: string) => String(s).toLowerCase()))).slice(0, 3)
        : [],
      pronunciation: dict.pronunciation,
      partOfSpeech: dict.partOfSpeech,
      cefrLevel: dict.cefrLevel
    };
    return res.json({ success: true, data: simple });
  }

  return ResponseHandler.success(res, result, 'Dictionary lookup successful');
});

// Batch dictionary lookup
export const batchDictionaryLookup = catchAsync(async (req: Request, res: Response) => {
  const { words } = req.body as { words?: string[] };
  
  if (!words || !Array.isArray(words) || words.length === 0) {
    throw new AppError('Words array is required', 400);
  }

  if (words.length > 10) {
    throw new AppError('Maximum 10 words allowed per batch', 400);
  }

  console.log(`🔍 Batch dictionary lookup for ${words.length} words`);

  const results = await Promise.all(
    words.map(async (word) => {
      try {
        const detectedLanguage = detectLanguage(word);
        const translations = await translateBatchWithDeepL(
          [word], 
          getDeepLLangCode(detectedLanguage === 'en' ? 'Vietnamese' : 'English'),
          getDeepLLangCode(detectedLanguage === 'vi' ? 'Vietnamese' : 'English')
        );
        const enrichedData = await enrichDictionaryData(word, detectedLanguage);
        
        return {
          input: {
            word: word,
            language: detectedLanguage,
            translation: translations[0] || word
          },
          dictionary: {
            word: enrichedData.word || word,
            pronunciation: enrichedData.pronunciation || '',
            partOfSpeech: enrichedData.partOfSpeech || 'noun',
            definition: enrichedData.definition || translations[0] || word,
            examples: enrichedData.examples || [],
            synonyms: enrichedData.synonyms || [],
            antonyms: enrichedData.antonyms || [],
            relatedWords: enrichedData.relatedWords || [],
            cefrLevel: enrichedData.cefrLevel || 'A1',
            difficulty: enrichedData.difficulty || 'easy'
          },
          audio: {
            url: generateAudioUrl(word, detectedLanguage),
            language: detectedLanguage
          }
        };
      } catch (error) {
        console.error(`Error processing word "${word}":`, error);
        return {
          input: { word, language: 'en', translation: word },
          dictionary: { word, pronunciation: '', partOfSpeech: 'noun', definition: word, examples: [], synonyms: [], antonyms: [], relatedWords: [], cefrLevel: 'A1', difficulty: 'easy' },
          audio: { url: generateAudioUrl(word, 'en'), language: 'en' },
          error: 'Processing failed'
        };
      }
    })
  );

  console.log(`✅ Batch dictionary lookup completed`);
  
  return ResponseHandler.success(res, { results }, 'Batch dictionary lookup successful');
});
