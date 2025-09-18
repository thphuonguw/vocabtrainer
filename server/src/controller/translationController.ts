import { Request, Response } from "express";
import { translateWithGemini, translateBatchKeywords } from "../config/gemini";
import { translateWithGroq, translateBatchKeywordsGroq } from "../config/groq";
import { deeplTranslationService } from "../services/deeplTranslationService";

/**
 * Dịch văn bản đơn lẻ (ưu tiên Groq, fallback Gemini)
 */
export const translateText = async (req: Request, res: Response): Promise<void> => {
  try {
    const { text, targetLang = 'Vietnamese', sourceLang = 'English' } = req.body;

    if (!text || typeof text !== 'string' || text.trim().length === 0) {
      res.status(400).json({ 
        success: false, 
        message: "Văn bản không được để trống" 
      });
      return;
    }

    if (text.length > 2000) {
      res.status(400).json({ 
        success: false, 
        message: "Văn bản quá dài (tối đa 2000 ký tự)" 
      });
      return;
    }

    // Try Groq first, then fall back to Gemini
    const viaGroq = await translateWithGroq(text.trim(), targetLang, sourceLang);
    const translatedText = viaGroq && viaGroq !== text.trim()
      ? viaGroq
      : await translateWithGemini(text.trim(), targetLang, sourceLang);

    res.json({
      success: true,
      message: "Dịch thành công",
      data: {
        originalText: text,
        translatedText: translatedText
      }
    });
  } catch (error: any) {
    console.error("Translation error:", error);
    
    let statusCode = 500;
    let message = "Lỗi server khi dịch văn bản";

    if (error.message?.includes('quota') || error.message?.includes('Quota')) {
      statusCode = 429;
      message = "Đã vượt quota API. Vui lòng đợi và thử lại.";
    } else if (error.message?.includes('network') || error.message?.includes('Network')) {
      statusCode = 503;
      message = "Lỗi kết nối mạng";
    } else if (error.message?.includes('API')) {
      statusCode = 502;
      message = "Lỗi API Gemini";
    }

    res.status(statusCode).json({
      success: false,
      message: message
    });
  }
};

/**
 * Dịch văn bản bằng DeepL nếu có key (fallback Groq/Gemini)
 */
export const translateTextDeepL = async (req: Request, res: Response): Promise<void> => {
  try {
    const { text, sourceLang = 'EN', targetLang = 'VI' } = req.body || {};
    if (!text || typeof text !== 'string' || text.trim().length === 0) {
      res.status(400).json({ success: false, message: 'Văn bản không được để trống' });
      return;
    }

    let translated: string | null = null;
    if (deeplTranslationService.isConfigured()) {
      translated = await deeplTranslationService.translateText(text.trim(), sourceLang, targetLang);
    }

    if (!translated) {
      // fallback: Groq -> Gemini with Vietnamese
      const viaGroq = await translateWithGroq(text.trim(), 'Vietnamese', 'English');
      translated = viaGroq || await translateWithGemini(text.trim(), 'Vietnamese', 'English');
    }

    res.json({ success: true, data: { translatedText: translated || text } });
  } catch (e: any) {
    console.error('DeepL translate error', e);
    res.status(500).json({ success: false, message: e?.message || 'DeepL error' });
  }
};

/**
 * Dịch batch nhiều văn bản
 */
export const translateBatch = async (req: Request, res: Response): Promise<void> => {
  try {
    const { texts, targetLang = 'Vietnamese', sourceLang = 'English' } = req.body;

    if (!texts || !Array.isArray(texts) || texts.length === 0) {
      res.status(400).json({ 
        success: false, 
        message: "Danh sách văn bản không hợp lệ" 
      });
      return;
    }

    if (texts.length > 10) {
      res.status(400).json({ 
        success: false, 
        message: "Tối đa 10 văn bản mỗi lần dịch" 
      });
      return;
    }

    // Kiểm tra độ dài từng văn bản
    for (const text of texts) {
      if (typeof text !== 'string' || text.trim().length === 0) {
        res.status(400).json({ 
          success: false, 
          message: "Văn bản không hợp lệ" 
        });
        return;
      }
      if (text.length > 500) {
        res.status(400).json({ 
          success: false, 
          message: "Mỗi văn bản tối đa 500 ký tự" 
        });
        return;
      }
    }

    // Batch: try Groq then Gemini; choose better length match
    const trimmed = texts.map(t => t.trim());
    const groqRes = await translateBatchKeywordsGroq(trimmed, targetLang, sourceLang);
    let translations = groqRes;
    if (!groqRes || groqRes.length !== trimmed.length || groqRes.every((v, i) => v === trimmed[i])) {
      translations = await translateBatchKeywords(trimmed, targetLang, sourceLang);
    }

    res.json({
      success: true,
      message: "Dịch batch thành công",
      data: {
        originalTexts: texts,
        translations: translations
      }
    });
  } catch (error: any) {
    console.error("Batch translation error:", error);
    
    let statusCode = 500;
    let message = "Lỗi server khi dịch batch";

    if (error.message?.includes('quota') || error.message?.includes('Quota')) {
      statusCode = 429;
      message = "Đã vượt quota API. Vui lòng đợi và thử lại.";
    } else if (error.message?.includes('network') || error.message?.includes('Network')) {
      statusCode = 503;
      message = "Lỗi kết nối mạng";
    } else if (error.message?.includes('API')) {
      statusCode = 502;
      message = "Lỗi API Gemini";
    }

    res.status(statusCode).json({
      success: false,
      message: message
    });
  }
};

/**
 * Phân tích từ vựng từ văn bản
 */
export const analyzeVocabulary = async (req: Request, res: Response): Promise<void> => {
  try {
    const { text, targetLang = 'Vietnamese', sourceLang = 'English' } = req.body;

    if (!text || typeof text !== 'string' || text.trim().length === 0) {
      res.status(400).json({ 
        success: false, 
        message: "Văn bản không được để trống" 
      });
      return;
    }

    if (text.length > 1000) {
      res.status(400).json({ 
        success: false, 
        message: "Văn bản quá dài (tối đa 1000 ký tự)" 
      });
      return;
    }

    // Prompt để phân tích từ vựng
    const prompt = `Analyze the following text and select 2-5 relevant keywords. For each keyword, provide:
1. Definition from Oxford Dictionary
2. Part of speech
3. Vietnamese translation of definition
4. Synonyms (comma-separated)
5. Antonyms (comma-separated)
6. Example sentence from the text
7. Vietnamese translation of example

Format the response as JSON:
{
  "translation": "Vietnamese translation of the text",
  "keywords": [
    {
      "keyword": "word",
      "definition": "English definition",
      "vietnamese": "Vietnamese definition",
      "partOfSpeech": "POS",
      "synonyms": ["syn1", "syn2"],
      "antonyms": ["ant1", "ant2"],
      "example": "English example",
      "exampleTranslation": "Vietnamese example"
    }
  ]
}

Text to analyze: "${text.trim()}"`;

    // Prefer Groq for structured JSON-style outputs; fallback Gemini
    let response = await translateWithGroq(prompt, targetLang, sourceLang);
    if (!response) {
      response = await translateWithGemini(prompt, targetLang, sourceLang);
    }

    let result;
    try {
      result = JSON.parse(response);
    } catch (parseError) {
      // Fallback nếu JSON parsing thất bại
      result = {
        translation: response,
        keywords: []
      };
    }

    res.json({
      success: true,
      message: "Phân tích từ vựng thành công",
      data: {
        originalText: text,
        translation: result.translation || response,
        keywords: result.keywords || []
      }
    });
  } catch (error: any) {
    console.error("Vocabulary analysis error:", error);
    
    let statusCode = 500;
    let message = "Lỗi server khi phân tích từ vựng";

    if (error.message?.includes('quota') || error.message?.includes('Quota')) {
      statusCode = 429;
      message = "Đã vượt quota API. Vui lòng đợi và thử lại.";
    } else if (error.message?.includes('network') || error.message?.includes('Network')) {
      statusCode = 503;
      message = "Lỗi kết nối mạng";
    } else if (error.message?.includes('API')) {
      statusCode = 502;
      message = "Lỗi API Gemini";
    }

    res.status(statusCode).json({
      success: false,
      message: message
    });
  }
};

/**
 * Kiểm tra trạng thái API Gemini
 */
export const checkAPIStatus = async (req: Request, res: Response): Promise<void> => {
  try {
    // Thử dịch một đoạn văn ngắn để kiểm tra API
    const testText = "Hello world";
    await translateWithGemini(testText, 'Vietnamese', 'English');

    res.json({
      success: true,
      message: "Gemini API hoạt động bình thường",
      data: {
        status: "active",
        timestamp: new Date().toISOString()
      }
    });
  } catch (error: any) {
    console.error("API status check error:", error);
    
    let status = "error";
    let message = "Gemini API gặp sự cố";

    if (error.message?.includes('quota') || error.message?.includes('Quota')) {
      status = "quota_exceeded";
      message = "API đã vượt quota";
    } else if (error.message?.includes('network') || error.message?.includes('Network')) {
      status = "network_error";
      message = "Lỗi kết nối mạng";
    } else if (error.message?.includes('API')) {
      status = "api_error";
      message = "Lỗi API Gemini";
    }

    res.json({
      success: false,
      message: message,
      data: {
        status: status,
        timestamp: new Date().toISOString(),
        error: error.message
      }
    });
  }
};
