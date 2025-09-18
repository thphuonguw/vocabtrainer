import api from './api';

export interface GeminiTranslationRequest {
  text: string;
  targetLang: string;
  sourceLang: string;
}

export interface GeminiTranslationResponse {
  success: boolean;
  data: {
    translatedText: string;
    originalText: string;
  };
  message?: string;
}

/**
 * Dịch văn bản thông minh thông qua server
 * @param text - Văn bản cần dịch
 * @param targetLang - Ngôn ngữ đích (mặc định: Vietnamese)
 * @param sourceLang - Ngôn ngữ nguồn (mặc định: English)
 * @returns Promise<string> - Văn bản đã được dịch
 */
export const translateWithGemini = async (
  text: string,
  targetLang: string = 'Vietnamese',
  sourceLang: string = 'English'
): Promise<string> => {
  try {
    if (!text || !text.trim()) {
      throw new Error('Văn bản không được để trống');
    }

    // Gọi API server để dịch
    const response = await api.post('/translate/gemini', {
      text: text.trim(),
      targetLang,
      sourceLang
    });

    if (response.data.success) {
      return response.data.data.translatedText;
    } else {
      throw new Error(response.data.message || 'Lỗi dịch thuật');
    }
  } catch (error: any) {
    console.error('Gemini translation error:', error);
    
    // Xử lý các loại lỗi cụ thể
    if (error.response?.status === 429) {
      throw new Error('Đã vượt quota API. Vui lòng đợi và thử lại.');
    } else if (error.response?.status === 401) {
      throw new Error('Chưa đăng nhập. Vui lòng đăng nhập để sử dụng tính năng dịch.');
    } else if (error.response?.status >= 500) {
      throw new Error('Lỗi server. Vui lòng thử lại sau.');
    } else if (error.code === 'NETWORK_ERROR') {
      throw new Error('Lỗi kết nối mạng. Vui lòng kiểm tra kết nối internet.');
    } else if (error.message) {
      throw new Error(error.message);
    } else {
      throw new Error('Lỗi dịch thuật không xác định');
    }
  }
};

/**
 * Dịch batch nhiều văn bản cùng lúc
 * @param texts - Mảng các văn bản cần dịch
 * @param targetLang - Ngôn ngữ đích
 * @param sourceLang - Ngôn ngữ nguồn
 * @returns Promise<string[]> - Mảng các văn bản đã được dịch
 */
export const translateBatchWithGemini = async (
  texts: string[],
  targetLang: string = 'Vietnamese',
  sourceLang: string = 'English'
): Promise<string[]> => {
  try {
    if (!texts || texts.length === 0) {
      return [];
    }

    if (texts.length === 1) {
      const result = await translateWithGemini(texts[0], targetLang, sourceLang);
      return [result];
    }

    // Gọi API server để dịch batch
    const response = await api.post('/translate/gemini/batch', {
      texts: texts.map(t => t.trim()).filter(t => t),
      targetLang,
      sourceLang
    });

    if (response.data.success) {
      return response.data.data.translations;
    } else {
      throw new Error(response.data.message || 'Lỗi dịch batch');
    }
  } catch (error: any) {
    console.error('Gemini batch translation error:', error);
    
    // Fallback: dịch từng văn bản một
    console.log('Falling back to individual translation...');
    const results: string[] = [];
    
    for (const text of texts) {
      try {
        const result = await translateWithGemini(text, targetLang, sourceLang);
        results.push(result);
      } catch (err) {
        console.error(`Failed to translate: "${text}"`, err);
        results.push(text); // Giữ nguyên văn bản gốc nếu dịch thất bại
      }
    }
    
    return results;
  }
};

/**
 * Phân tích từ vựng từ văn bản
 * @param text - Văn bản cần phân tích
 * @param targetLang - Ngôn ngữ đích
 * @param sourceLang - Ngôn ngữ nguồn
 * @returns Promise<object> - Kết quả phân tích từ vựng
 */
export const analyzeVocabularyWithGemini = async (
  text: string,
  targetLang: string = 'Vietnamese',
  sourceLang: string = 'English'
): Promise<any> => {
  try {
    if (!text || !text.trim()) {
      throw new Error('Văn bản không được để trống');
    }

    // Gọi API server để phân tích từ vựng
    const response = await api.post('/translate/gemini/analyze', {
      text: text.trim(),
      targetLang,
      sourceLang
    });

    if (response.data.success) {
      return response.data.data;
    } else {
      throw new Error(response.data.message || 'Lỗi phân tích từ vựng');
    }
  } catch (error: any) {
    console.error('Gemini vocabulary analysis error:', error);
    throw error;
  }
};

/**
 * Kiểm tra trạng thái API Gemini
 * @returns Promise<boolean> - True nếu API hoạt động
 */
export const checkGeminiAPIStatus = async (): Promise<boolean> => {
  try {
    const response = await api.get('/translate/gemini/status');
    return response.data.success;
  } catch (error) {
    console.error('Gemini API status check failed:', error);
    return false;
  }
};