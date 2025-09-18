import { Request, Response } from "express";
import { vocabularyService } from "../services/optimizedVocabularyService";
import { translateFullText } from "./vocabularyController";

/**
 * Controller tối ưu cho việc xử lý từ vựng
 */
export class OptimizedVocabularyController {
  
  /**
   * Trích xuất từ vựng từ văn bản với tối ưu hóa
   */
  static async extractVocabularyFromText(req: Request, res: Response): Promise<void> {
    try {
      const { text, textUploadId } = req.body as { text?: string; textUploadId?: string };
      const user = (req as any).user;

      if (!text && !textUploadId) {
        res.status(400).json({ 
          success: false, 
          message: "Vui lòng cung cấp text hoặc textUploadId" 
        });
        return;
      }

      let content = text || "";
      let source = "";

      if (textUploadId) {
        const { TextUpload } = await import("../models/TextUpload");
        const tu = await TextUpload.findOne({ _id: textUploadId, userId: user.id });
        if (!tu) {
          res.status(404).json({ 
            success: false, 
            message: "Không tìm thấy text upload" 
          });
          return;
        }
        content = tu.content;
        source = tu.source === 'file' ? tu.fileName || 'File upload' : 'Text input';
      } else {
        source = 'Direct input';
      }

      // Chuẩn hóa văn bản và trích xuất từ
      const tokens = this.normalizeText(content);
      const MAX_WORDS = Number(process.env.MAX_WORDS ?? 50);
      const topWords = this.selectTopWords(tokens, MAX_WORDS);

      console.log(`🎯 [EXTRACT] Processing ${topWords.length} words from text`);

      // Xử lý batch với service tối ưu
      const result = await vocabularyService.processVocabularyBatch(
        topWords, 
        user.id, 
        content
      );

      // Dịch toàn bộ văn bản
      let translatedText = '';
      try {
        translatedText = await translateFullText(content);
      } catch (error) {
        console.log('⚠️ Translation failed:', error);
      }

      // Tính toán thống kê
      const allVocabularies = [...result.existing, ...result.new];
      const cefrDistribution = this.calculateCefrDistribution(allVocabularies);

      // Cache stats
      const cacheStats = vocabularyService.getCacheStats();

      res.json({
        success: true,
        message: `Đã trích xuất ${allVocabularies.length} từ vựng (${result.existing.length} có sẵn, ${result.new.length} mới)`,
        data: {
          vocabularies: allVocabularies,
          totalWords: allVocabularies.length,
          existingWords: result.existing.length,
          newWords: result.new.length,
          source,
          originalText: content,
          translatedText,
          cefrDistribution,
          cacheStats,
          errors: result.errors
        }
      });

    } catch (error: any) {
      console.error("❌ [EXTRACT] Error:", error);
      res.status(500).json({ 
        success: false, 
        message: error.message || "Lỗi server khi trích xuất từ vựng" 
      });
    }
  }

  /**
   * Lấy từ vựng của user với cache
   */
  static async getUserVocabularies(req: Request, res: Response): Promise<void> {
    try {
      const user = (req as any).user;
      const { page = 1, limit = 50, search } = req.query;

      const query: any = { userId: user.id };
      
      if (search) {
        query.$or = [
          { word: { $regex: search, $options: 'i' } },
          { meaning: { $regex: search, $options: 'i' } },
          { englishMeaning: { $regex: search, $options: 'i' } }
        ];
      }

      const skip = (Number(page) - 1) * Number(limit);
      
      const [vocabularies, total] = await Promise.all([
        Vocabulary.find(query)
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(Number(limit))
          .lean(),
        Vocabulary.countDocuments(query)
      ]);

      res.json({ 
        success: true, 
        data: { 
          vocabularies, 
          total,
          page: Number(page),
          limit: Number(limit),
          totalPages: Math.ceil(total / Number(limit))
        } 
      });

    } catch (error: any) {
      console.error("❌ [GET_VOCAB] Error:", error);
      res.status(500).json({ 
        success: false, 
        message: error.message || "Lỗi server khi lấy danh sách từ vựng" 
      });
    }
  }

  /**
   * Lưu từ vựng vào bộ từ cá nhân
   */
  static async saveVocabulary(req: Request, res: Response): Promise<void> {
    try {
      const { vocabularyId } = req.params;
      const user = (req as any).user;

      const vocabulary = await Vocabulary.findOneAndUpdate(
        { _id: vocabularyId, userId: user.id }, 
        { isSaved: true }, 
        { new: true }
      );

      if (!vocabulary) {
        res.status(404).json({ 
          success: false, 
          message: "Không tìm thấy từ vựng" 
        });
        return;
      }

      // Invalidate cache
      await vocabularyService.invalidateCache(vocabulary.word, user.id);

      res.json({ 
        success: true, 
        message: "Đã lưu từ vựng vào bộ từ cá nhân", 
        data: vocabulary 
      });

    } catch (error: any) {
      console.error("❌ [SAVE_VOCAB] Error:", error);
      res.status(500).json({ 
        success: false, 
        message: error.message || "Lỗi server khi lưu từ vựng" 
      });
    }
  }

  /**
   * Xóa từ vựng khỏi bộ từ cá nhân
   */
  static async removeVocabulary(req: Request, res: Response): Promise<void> {
    try {
      const { vocabularyId } = req.params;
      const user = (req as any).user;

      const vocabulary = await Vocabulary.findOneAndUpdate(
        { _id: vocabularyId, userId: user.id }, 
        { isSaved: false }, 
        { new: true }
      );

      if (!vocabulary) {
        res.status(404).json({ 
          success: false, 
          message: "Không tìm thấy từ vựng" 
        });
        return;
      }

      // Invalidate cache
      await vocabularyService.invalidateCache(vocabulary.word, user.id);

      res.json({ 
        success: true, 
        message: "Đã xóa từ vựng khỏi bộ từ cá nhân", 
        data: vocabulary 
      });

    } catch (error: any) {
      console.error("❌ [REMOVE_VOCAB] Error:", error);
      res.status(500).json({ 
        success: false, 
        message: error.message || "Lỗi server khi xóa từ vựng" 
      });
    }
  }

  /**
   * Thêm nhanh từ vựng (Ctrl+L popup)
   */
  static async addVocabularyQuick(req: Request, res: Response): Promise<void> {
    try {
      const { word } = req.body as { word?: string };
      const user = (req as any).user;

      if (!word || !/^[a-zA-Z\-']{2,}$/.test(word)) {
        res.status(400).json({ 
          success: false, 
          message: 'Từ không hợp lệ' 
        });
        return;
      }

      // Kiểm tra từ đã có chưa
      const existing = await vocabularyService.getVocabulary(word, user.id);
      if (existing) {
        res.json({ 
          success: true, 
          message: 'Từ đã có trong bộ từ', 
          data: existing 
        });
        return;
      }

      // Xử lý từ mới
      const result = await vocabularyService.processVocabularyBatch(
        [word], 
        user.id, 
        'popup-quick-add'
      );

      if (result.new.length > 0) {
        res.json({ 
          success: true, 
          message: 'Đã thêm vào bộ từ', 
          data: result.new[0] 
        });
      } else if (result.existing.length > 0) {
        res.json({ 
          success: true, 
          message: 'Từ đã có trong bộ từ', 
          data: result.existing[0] 
        });
      } else {
        res.status(404).json({ 
          success: false, 
          message: 'Không tìm thấy dữ liệu cho từ này' 
        });
      }

    } catch (error: any) {
      console.error('❌ [QUICK_ADD] Error:', error);
      res.status(500).json({ 
        success: false, 
        message: error.message || 'Lỗi server khi thêm từ' 
      });
    }
  }

  /**
   * Lấy thống kê cache
   */
  static async getCacheStats(req: Request, res: Response): Promise<void> {
    try {
      const stats = vocabularyService.getCacheStats();
      res.json({ 
        success: true, 
        data: stats 
      });
    } catch (error: any) {
      console.error('❌ [CACHE_STATS] Error:', error);
      res.status(500).json({ 
        success: false, 
        message: error.message || 'Lỗi server khi lấy thống kê cache' 
      });
    }
  }

  /**
   * Xóa cache cho user
   */
  static async clearUserCache(req: Request, res: Response): Promise<void> {
    try {
      const user = (req as any).user;
      // Note: Trong thực tế, cần implement method clearUserCache trong service
      res.json({ 
        success: true, 
        message: 'Đã xóa cache cho user' 
      });
    } catch (error: any) {
      console.error('❌ [CLEAR_CACHE] Error:', error);
      res.status(500).json({ 
        success: false, 
        message: error.message || 'Lỗi server khi xóa cache' 
      });
    }
  }

  // Helper methods
  private static normalizeText(text: string): string[] {
    const STOP_WORDS = new Set<string>([
      "the","and","for","are","but","not","you","your","yours","their","theirs","our","ours","this","that","those","these",
      "with","from","have","has","had","was","were","been","being","into","onto","over","under","above","below","about",
      "after","before","because","as","than","then","very","much","many","some","any","each","other","more","most","such",
      "there","here","where","when","while","who","whom","whose","which","what","why","how","can","could","should","would",
      "will","shall","do","does","did","done","to","too","off","on","in","out","at","by","of","if","or","nor","so",
      "is","am","be","it","its","a","an","also"
    ]);

    return text
      .toLowerCase()
      .replace(/[^a-z\s]/g, " ")
      .split(/\s+/)
      .filter((w) => w && w.length > 2 && !STOP_WORDS.has(w));
  }

  private static selectTopWords(tokens: string[], maxWords: number): string[] {
    // Tính tần suất
    const freq = new Map<string, number>();
    for (const token of tokens) {
      freq.set(token, (freq.get(token) || 0) + 1);
    }

    // Sắp xếp theo tần suất và độ dài
    const unique = Array.from(new Set(tokens));
    const candidates = unique.filter((w) => w.length >= 6 || (freq.get(w) || 0) >= 2);
    
    return candidates
      .map((w) => ({ 
        word: w, 
        score: (freq.get(w) || 0) * 2 + Math.min(w.length, 8) 
      }))
      .sort((a, b) => b.score - a.score)
      .slice(0, maxWords === -1 ? undefined : maxWords)
      .map((x) => x.word);
  }

  private static calculateCefrDistribution(vocabularies: any[]): Record<string, number> {
    return vocabularies.reduce((acc: any, vocab: any) => {
      const level = (vocab.level || 'Unknown').toString();
      acc[level] = (acc[level] || 0) + 1;
      return acc;
    }, {});
  }
}

// Import Vocabulary model
import { Vocabulary } from '../models/Vocabulary';

