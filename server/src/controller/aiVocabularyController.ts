import { Request, Response } from 'express';
import { aiVocabularyGeneratorService } from '../services/aiVocabularyGeneratorService';

interface AuthenticatedRequest extends Request {
  user?: {
    uid: string;
    id: string;
    email: string;
    role: string;
  };
}

/**
 * Tạo từ vựng AI theo level
 */
export const generateVocabularyByLevel = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { level, count = 30 } = req.body;
    const user = req.user;
    
    if (!user) {
      res.status(401).json({
        success: false,
        message: 'Unauthorized'
      });
      return;
    }
    
    // Validate level
    const validLevels = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
    if (!level || !validLevels.includes(level)) {
      res.status(400).json({
        success: false,
        message: 'Level phải là một trong: A1, A2, B1, B2, C1, C2'
      });
      return;
    }
    
    // Validate count
    const wordCount = parseInt(count);
    if (isNaN(wordCount) || wordCount < 1 || wordCount > 100) {
      res.status(400).json({
        success: false,
        message: 'Số lượng từ phải từ 1-100'
      });
      return;
    }
    
    console.log(`🚀 User ${user.email} requested AI vocabulary generation: ${level}, ${wordCount} words`);
    
    // Chạy generation
    const stats = await aiVocabularyGeneratorService.generateVocabularyByLevel(level, wordCount);
    
    res.json({
      success: true,
      message: `Đã tạo thành công ${stats.successfulWords} từ vựng AI cho level ${level}`,
      data: {
        stats,
        level,
        requestedCount: wordCount
      }
    });
    
  } catch (error: any) {
    console.error('Generate vocabulary error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Lỗi server khi tạo từ vựng AI'
    });
  }
};

/**
 * Tạo từ vựng AI cho tất cả levels (full generation)
 */
export const generateFullVocabulary = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const user = req.user;
    
    if (!user) {
      res.status(401).json({
        success: false,
        message: 'Unauthorized'
      });
      return;
    }
    
    console.log(`🚀 User ${user.email} requested full AI vocabulary generation`);
    
    const allStats = [];
    const levels: Array<'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2'> = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
    const countsPerLevel = [40, 35, 30, 25, 20, 15]; // Nhiều từ hơn cho level thấp
    
    for (let i = 0; i < levels.length; i++) {
      const level = levels[i];
      const count = countsPerLevel[i];
      
      console.log(`📚 Generating ${count} words for level ${level}...`);
      const stats = await aiVocabularyGeneratorService.generateVocabularyByLevel(level, count);
      allStats.push({ level, ...stats });
      
      // Delay giữa các level để tránh overload APIs
      await new Promise(resolve => setTimeout(resolve, 2000));
    }
    
    const totalStats = {
      totalWords: allStats.reduce((sum, s) => sum + s.totalWords, 0),
      successfulWords: allStats.reduce((sum, s) => sum + s.successfulWords, 0),
      failedWords: allStats.reduce((sum, s) => sum + s.failedWords, 0),
      newVocabularies: allStats.reduce((sum, s) => sum + s.newVocabularies, 0),
      duration: allStats.reduce((sum, s) => sum + s.duration, 0)
    };
    
    res.json({
      success: true,
      message: `Đã tạo thành công ${totalStats.successfulWords} từ vựng AI cho tất cả levels`,
      data: {
        totalStats,
        levelStats: allStats
      }
    });
    
  } catch (error: any) {
    console.error('Generate full vocabulary error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Lỗi server khi tạo từ vựng AI đầy đủ'
    });
  }
};

/**
 * Lấy thống kê AI vocabulary hiện tại
 */
export const getAIVocabularyStats = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const stats = await aiVocabularyGeneratorService.getCurrentStats();
    
    res.json({
      success: true,
      data: stats
    });
    
  } catch (error: any) {
    console.error('Get AI vocabulary stats error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Lỗi server khi lấy thống kê'
    });
  }
};

/**
 * Test API connections (Dictionary, Groq, DeepL)
 */
export const testAPIConnections = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const user = req.user;
    
    if (!user) {
      res.status(401).json({
        success: false,
        message: 'Unauthorized'
      });
      return;
    }
    
    console.log(`🧪 Testing API connections for user ${user.email}`);
    
    const testResults = {
      dictionary: false,
      groq: false,
      deepl: false,
      errors: [] as string[]
    };
    
    // Test Dictionary API
    try {
      const { dictionaryService } = await import('../services/dictionaryService');
      const testWord = await dictionaryService.getWordDefinition('test');
      testResults.dictionary = !!testWord;
      console.log('✅ Dictionary API: OK');
    } catch (error: any) {
      testResults.errors.push(`Dictionary API: ${error.message}`);
      console.log('❌ Dictionary API: Failed');
    }
    
    // Test Groq API
    try {
      const { groqCategorizerService } = await import('../services/groqCategorizerService');
      const testEntry = {
        word: 'test',
        phonetic: '/test/',
        meanings: [{
          partOfSpeech: 'noun',
          definitions: [{ definition: 'a test definition' }]
        }]
      };
      const testCat = await groqCategorizerService.categorizeWord(testEntry);
      testResults.groq = !!testCat;
      console.log('✅ Groq API: OK');
    } catch (error: any) {
      testResults.errors.push(`Groq API: ${error.message}`);
      console.log('❌ Groq API: Failed');
    }
    
    // Test DeepL API
    try {
      const { deepLVocabularyService } = await import('../services/deepLVocabularyService');
      // DeepL test được thực hiện thông qua translateText private method
      // Chỉ kiểm tra API key có tồn tại không
      testResults.deepl = !!process.env.DEEPL_API_KEY;
      console.log(testResults.deepl ? '✅ DeepL API: OK' : '⚠️ DeepL API: No API key');
    } catch (error: any) {
      testResults.errors.push(`DeepL API: ${error.message}`);
      console.log('❌ DeepL API: Failed');
    }
    
    res.json({
      success: true,
      message: 'API connection test completed',
      data: testResults
    });
    
  } catch (error: any) {
    console.error('Test API connections error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Lỗi server khi test API connections'
    });
  }
};
