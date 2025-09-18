/**
 * Service để tạo prompt nâng cao cho phát âm từ vựng
 */

export interface PronunciationPromptResult {
  word: string;
  phonetic: string;
  pronunciationTips: string[];
  commonMistakes: string[];
  practiceSentences: string[];
  difficultyLevel: 'beginner' | 'intermediate' | 'advanced';
  audioTips: string;
}

/**
 * Tạo prompt nâng cao cho phát âm từ vựng
 */
export const generatePronunciationPrompt = async (
  word: string,
  phonetic?: string,
  level?: string
): Promise<PronunciationPromptResult> => {
  try {
    // Xác định độ khó dựa trên level
    const difficultyLevel = determineDifficultyLevel(level);
    
    // Tạo prompt chi tiết cho AI
    const prompt = createDetailedPrompt(word, difficultyLevel, phonetic);
    
    // Gọi AI để tạo nội dung nâng cao
    const aiResponse = await callAIForPronunciationTips(prompt);
    
    return {
      word,
      phonetic: phonetic || '',
      pronunciationTips: aiResponse.pronunciationTips || [],
      commonMistakes: aiResponse.commonMistakes || [],
      practiceSentences: aiResponse.practiceSentences || [],
      difficultyLevel,
      audioTips: aiResponse.audioTips || ''
    };
  } catch (error) {
    console.error('Error generating pronunciation prompt:', error);
    return getDefaultPronunciationPrompt(word, phonetic, level);
  }
};

/**
 * Xác định độ khó phát âm
 */
const determineDifficultyLevel = (level?: string): 'beginner' | 'intermediate' | 'advanced' => {
  if (!level) return 'intermediate';
  
  const levelMap: { [key: string]: 'beginner' | 'intermediate' | 'advanced' } = {
    'A1': 'beginner',
    'A2': 'beginner',
    'B1': 'intermediate',
    'B2': 'intermediate',
    'C1': 'advanced',
    'C2': 'advanced'
  };
  
  return levelMap[level.toUpperCase()] || 'intermediate';
};

/**
 * Tạo prompt chi tiết cho AI
 */
const createDetailedPrompt = (word: string, difficultyLevel: string, phonetic?: string): string => {
  return `
Bạn là một chuyên gia phát âm tiếng Anh với 20 năm kinh nghiệm. Hãy tạo hướng dẫn phát âm chi tiết cho từ "${word}".

Thông tin từ vựng:
- Từ: ${word}
- Phiên âm: ${phonetic || 'Chưa có'}
- Độ khó: ${difficultyLevel}

Yêu cầu tạo nội dung:

1. **Mẹo phát âm** (3-5 mẹo):
   - Hướng dẫn cách đặt lưỡi, môi, răng
   - Cách phát âm từng âm tiết
   - Lưu ý về trọng âm
   - Cách luyện tập hiệu quả

2. **Lỗi phát âm thường gặp** (2-3 lỗi):
   - Lỗi phổ biến của người Việt
   - Cách khắc phục từng lỗi
   - Ví dụ so sánh đúng/sai

3. **Câu luyện tập** (3-5 câu):
   - Câu đơn giản cho người mới
   - Câu phức tạp cho người nâng cao
   - Câu có ngữ cảnh thực tế

4. **Mẹo ghi âm**:
   - Cách ghi âm để có kết quả tốt nhất
   - Tốc độ nói phù hợp
   - Môi trường ghi âm lý tưởng

Trả về kết quả dưới dạng JSON:
{
  "pronunciationTips": ["mẹo 1", "mẹo 2", "mẹo 3"],
  "commonMistakes": ["lỗi 1", "lỗi 2", "lỗi 3"],
  "practiceSentences": ["câu 1", "câu 2", "câu 3"],
  "audioTips": "mẹo ghi âm chi tiết"
}

Lưu ý:
- Sử dụng tiếng Việt cho tất cả nội dung
- Giải thích đơn giản, dễ hiểu
- Phù hợp với trình độ ${difficultyLevel}
- Tập trung vào từ "${word}" cụ thể
`;
};

/**
 * Gọi AI để tạo nội dung nâng cao
 */
const callAIForPronunciationTips = async (prompt: string): Promise<any> => {
  try {
    // Sử dụng Groq AI (nhanh và miễn phí)
    const { generateWithGroq } = await import('../config/groq');
    
    const fullPrompt = `Bạn là chuyên gia phát âm tiếng Anh với 20 năm kinh nghiệm. Trả về kết quả dưới dạng JSON hợp lệ.

${prompt}`;
    
    const response = await generateWithGroq(fullPrompt);

    // Parse JSON response
    const jsonMatch = response.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    }
    
    throw new Error('Invalid JSON response from AI');
  } catch (error) {
    console.error('Error calling AI for pronunciation tips:', error);
    throw error;
  }
};

/**
 * Tạo prompt mặc định khi AI lỗi
 */
const getDefaultPronunciationPrompt = (word: string, phonetic?: string, level?: string): PronunciationPromptResult => {
  const difficultyLevel = determineDifficultyLevel(level);
  
  return {
    word,
    phonetic: phonetic || '',
    pronunciationTips: [
      `Phát âm từ "${word}" một cách rõ ràng và chậm rãi`,
      'Chú ý đến trọng âm của từ',
      'Luyện tập nhiều lần để quen với âm thanh'
    ],
    commonMistakes: [
      'Phát âm không rõ ràng',
      'Bỏ qua trọng âm',
      'Nói quá nhanh'
    ],
    practiceSentences: [
      `Please repeat the word "${word}"`,
      `Can you say "${word}" again?`,
      `The word "${word}" is important`
    ],
    difficultyLevel,
    audioTips: 'Ghi âm trong môi trường yên tĩnh, nói rõ ràng và với tốc độ vừa phải'
  };
};

/**
 * Tạo prompt ngắn gọn cho từ vựng đơn giản
 */
export const generateSimplePronunciationPrompt = (word: string, phonetic?: string): string => {
  return `
Hướng dẫn phát âm từ "${word}":
- Phiên âm: /${phonetic || 'chưa có'}/
- Cách phát âm: Phát âm rõ ràng từng âm tiết
- Lưu ý: Chú ý đến trọng âm và ngữ điệu
- Luyện tập: Đọc to và rõ ràng nhiều lần
`;
};

/**
 * Tạo prompt cho câu luyện tập
 */
export const generatePracticeSentencePrompt = (word: string, level: string): string => {
  const difficultyLevel = determineDifficultyLevel(level);
  
  const sentenceTemplates = {
    beginner: [
      `I like the word "${word}"`,
      `Can you say "${word}"?`,
      `The word "${word}" is nice`
    ],
    intermediate: [
      `Please use the word "${word}" in a sentence`,
      `I need to practice pronouncing "${word}" correctly`,
      `The pronunciation of "${word}" is important`
    ],
    advanced: [
      `The nuanced pronunciation of "${word}" requires careful attention`,
      `Mastering the pronunciation of "${word}" will improve your fluency`,
      `The phonetic transcription of "${word}" shows its complexity`
    ]
  };
  
  const templates = sentenceTemplates[difficultyLevel];
  return templates[Math.floor(Math.random() * templates.length)];
};
