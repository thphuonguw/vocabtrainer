import { generateWithGemini } from '../config/gemini';

/**
 * Trích JSON thuần từ câu trả lời của LLM (loại bỏ ```json ... ``` và text phụ)
 */
const extractJson = <T = any>(raw: string): T => {
  if (!raw) throw new Error('Phản hồi rỗng từ hệ thống');
  let text = String(raw).trim();

  // Lấy nội dung bên trong code fence nếu có
  const fenceMatch = text.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  if (fenceMatch && fenceMatch[1]) {
    text = fenceMatch[1].trim();
  }

  // Xóa ký tự fence còn sót
  text = text.replace(/^```(?:json)?/i, '').replace(/```$/i, '').trim();

  // Nếu không bắt đầu bằng { hoặc [, cố gắng cắt từ { đầu tiên đến } cuối cùng
  if (!/^[{\[]/.test(text)) {
    const first = text.indexOf('{');
    const last = text.lastIndexOf('}');
    if (first !== -1 && last !== -1 && last > first) {
      text = text.slice(first, last + 1);
    }
  }

  return JSON.parse(text) as T;
};

export interface VocabularyItem {
  word: string;
  definition: string;
  pronunciation: string;
  partOfSpeech: string;
  cefrLevel: 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';
  difficulty: 'easy' | 'medium' | 'hard';
  context: string;
  example: string;
  synonyms: string[];
  antonyms: string[];
  relatedWords: string[];
  frequency: number; // Tần suất xuất hiện trong bài
  position: number; // Vị trí đầu tiên xuất hiện
}

export interface ArticleAnalysis {
  articleId: string;
  totalWords: number;
  vocabularyItems: VocabularyItem[];
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  estimatedStudyTime: number; // in minutes
  topics: string[];
  keyPhrases: string[];
}

/**
 * Phân tích từ vựng từ nội dung bài báo
 */
export const analyzeArticleVocabulary = async (
  articleId: string,
  title: string,
  content: string
): Promise<ArticleAnalysis> => {
  try {
    const prompt = `Phân tích từ vựng tiếng Anh từ bài báo sau:

Tiêu đề: "${title}"
Nội dung: "${content}"

Hãy trích xuất các từ vựng quan trọng và cung cấp thông tin chi tiết cho mỗi từ. Trả về JSON với format sau:

{
  "vocabularyItems": [
    {
      "word": "từ vựng",
      "definition": "định nghĩa tiếng Việt",
      "pronunciation": "phiên âm IPA",
      "partOfSpeech": "loại từ (noun, verb, adjective, etc.)",
      "cefrLevel": "A1|A2|B1|B2|C1|C2",
      "difficulty": "easy|medium|hard",
      "context": "ngữ cảnh trong bài báo",
      "example": "ví dụ câu",
      "synonyms": ["từ đồng nghĩa"],
      "antonyms": ["từ trái nghĩa"],
      "relatedWords": ["từ liên quan"],
      "frequency": số_lần_xuất_hiện,
      "position": vị_trí_đầu_tiên
    }
  ],
  "difficulty": "beginner|intermediate|advanced",
  "topics": ["chủ đề 1", "chủ đề 2"],
  "keyPhrases": ["cụm từ quan trọng 1", "cụm từ quan trọng 2"]
}

Lưu ý:
- Chỉ lấy các từ có ý nghĩa, không lấy từ chức năng (a, the, is, etc.)
- Ưu tiên từ vựng mới, khó, hoặc quan trọng trong ngữ cảnh
- Đánh giá CEFR level chính xác
- Cung cấp định nghĩa rõ ràng, dễ hiểu
- Ví dụ phải phù hợp với ngữ cảnh bài báo

CHỈ TRẢ VỀ JSON THUẦN KHÔNG THÊM GIẢI THÍCH. KHÔNG DÙNG code fence (ví dụ: ba dấu backtick).`;

    const response = await generateWithGemini(prompt);
    const analysis = extractJson<any>(response);

    // Tính toán thời gian học ước tính
    const estimatedStudyTime = Math.ceil(analysis.vocabularyItems.length * 2); // 2 phút/từ

    return {
      articleId,
      totalWords: content.split(/\s+/).length,
      vocabularyItems: analysis.vocabularyItems,
      difficulty: analysis.difficulty,
      estimatedStudyTime,
      topics: analysis.topics || [],
      keyPhrases: analysis.keyPhrases || []
    };
  } catch (error: any) {
    const detail = error?.message || error;
    console.error('Vocabulary analysis error:', detail);
    throw new Error(`Lỗi phân tích từ vựng: ${detail}`);
  }
};

/**
 * Lấy định nghĩa chi tiết của một từ
 */
export const getWordDefinition = async (word: string): Promise<VocabularyItem | null> => {
  try {
    const prompt = `Cung cấp thông tin chi tiết về từ "${word}" trong tiếng Anh:

Trả về JSON với format:
{
  "word": "${word}",
  "definition": "định nghĩa tiếng Việt",
  "pronunciation": "phiên âm IPA",
  "partOfSpeech": "loại từ",
  "cefrLevel": "A1|A2|B1|B2|C1|C2",
  "difficulty": "easy|medium|hard",
  "context": "ngữ cảnh sử dụng",
  "example": "ví dụ câu",
  "synonyms": ["từ đồng nghĩa"],
  "antonyms": ["từ trái nghĩa"],
  "relatedWords": ["từ liên quan"],
  "frequency": 1,
  "position": 0
}

CHỈ TRẢ VỀ JSON THUẦN KHÔNG THÊM GIẢI THÍCH. KHÔNG DÙNG code fence (ví dụ: ba dấu backtick).`;

    const response = await generateWithGemini(prompt);
    return extractJson<VocabularyItem>(response);
  } catch (error: any) {
    console.error('Get word definition error:', error);
    return null;
  }
};

/**
 * Tạo quiz từ danh sách từ vựng
 */
export const generateVocabularyQuiz = async (vocabularyItems: VocabularyItem[]): Promise<{
  questions: Array<{
    id: string;
    question: string;
    options: string[];
    correctAnswer: number;
    explanation: string;
    word: string;
  }>;
  totalQuestions: number;
  estimatedTime: number;
}> => {
  try {
    const words = vocabularyItems.map(item => item.word).join(', ');
    
    const prompt = `Tạo quiz từ vựng cho các từ: ${words}

Trả về JSON với format:
{
  "questions": [
    {
      "id": "q1",
      "question": "Câu hỏi về nghĩa hoặc cách sử dụng",
      "options": ["Lựa chọn A", "Lựa chọn B", "Lựa chọn C", "Lựa chọn D"],
      "correctAnswer": 0,
      "explanation": "Giải thích tại sao đáp án đúng",
      "word": "từ_liên_quan"
    }
  ],
  "totalQuestions": số_câu_hỏi,
  "estimatedTime": thời_gian_ước_tính_phút
}

Tạo 10-15 câu hỏi đa dạng:
- Câu hỏi về nghĩa
- Câu hỏi về cách sử dụng trong câu
- Câu hỏi về từ đồng nghĩa/trái nghĩa
- Câu hỏi về ngữ cảnh

CHỈ TRẢ VỀ JSON THUẦN KHÔNG THÊM GIẢI THÍCH. KHÔNG DÙNG code fence (ví dụ: ba dấu backtick).`;

    const response = await generateWithGemini(prompt);
    return extractJson(response);
  } catch (error: any) {
    console.error('Generate quiz error:', error);
    throw new Error(`Lỗi tạo quiz: ${error.message}`);
  }
};

/**
 * Tạo flashcards từ danh sách từ vựng
 */
export const generateFlashcards = async (vocabularyItems: VocabularyItem[]): Promise<Array<{
  id: string;
  front: string;
  back: string;
  word: string;
  difficulty: string;
  cefrLevel: string;
}>> => {
  return vocabularyItems.map((item, index) => ({
    id: `flashcard_${item.word}_${index}`,
    front: item.word,
    back: `${item.definition}\n\nPhát âm: ${item.pronunciation}\nLoại từ: ${item.partOfSpeech}\nVí dụ: ${item.example}`,
    word: item.word,
    difficulty: item.difficulty,
    cefrLevel: item.cefrLevel
  }));
};

/**
 * Đánh giá độ khó của bài báo dựa trên từ vựng
 */
export const assessArticleDifficulty = (vocabularyItems: VocabularyItem[]): {
  overallDifficulty: 'beginner' | 'intermediate' | 'advanced';
  cefrDistribution: Record<string, number>;
  difficultWords: VocabularyItem[];
  easyWords: VocabularyItem[];
} => {
  const cefrDistribution: Record<string, number> = {};
  const difficultWords: VocabularyItem[] = [];
  const easyWords: VocabularyItem[] = [];

  vocabularyItems.forEach(item => {
    // Đếm phân bố CEFR
    cefrDistribution[item.cefrLevel] = (cefrDistribution[item.cefrLevel] || 0) + 1;

    // Phân loại từ khó/dễ
    if (['C1', 'C2'].includes(item.cefrLevel) || item.difficulty === 'hard') {
      difficultWords.push(item);
    } else if (['A1', 'A2'].includes(item.cefrLevel) || item.difficulty === 'easy') {
      easyWords.push(item);
    }
  });

  // Xác định độ khó tổng thể
  const totalWords = vocabularyItems.length;
  const difficultRatio = difficultWords.length / totalWords;
  const easyRatio = easyWords.length / totalWords;

  let overallDifficulty: 'beginner' | 'intermediate' | 'advanced';
  if (difficultRatio > 0.4) {
    overallDifficulty = 'advanced';
  } else if (easyRatio > 0.6) {
    overallDifficulty = 'beginner';
  } else {
    overallDifficulty = 'intermediate';
  }

  return {
    overallDifficulty,
    cefrDistribution,
    difficultWords,
    easyWords
  };
};
