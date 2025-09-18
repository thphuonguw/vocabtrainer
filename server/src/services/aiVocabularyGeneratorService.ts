import { dictionaryService } from './dictionaryService';
import { groqCategorizerService } from './groqCategorizerService';
import { deepLVocabularyService, TranslatedVocabulary } from './deepLVocabularyService';
import { Topic } from '../models/Topic';
import { Vocabulary } from '../models/Vocabulary';
import mongoose from 'mongoose';

export interface GenerationStats {
  totalWords: number;
  successfulWords: number;
  failedWords: number;
  newTopics: number;
  newVocabularies: number;
  categories: Record<string, number>;
  duration: number;
}

export class AIVocabularyGeneratorService {
  
  /**
   * Tạo từ vựng AI hoàn chỉnh từ Dictionary → Groq → DeepL → MongoDB
   */
  async generateVocabularyByLevel(
    level: 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2',
    count: number = 50
  ): Promise<GenerationStats> {
    const startTime = Date.now();
    console.log(`🚀 Starting AI vocabulary generation for level ${level}, target: ${count} words`);
    
    const stats: GenerationStats = {
      totalWords: 0,
      successfulWords: 0,
      failedWords: 0,
      newTopics: 0,
      newVocabularies: 0,
      categories: {},
      duration: 0
    };
    
    try {
      // 1. Lấy danh sách từ phổ biến theo level
      const commonWords = dictionaryService.getCommonWordsByLevel(level);
      const selectedWords = commonWords.slice(0, count);
      stats.totalWords = selectedWords.length;
      
      console.log(`📚 Selected ${selectedWords.length} words for level ${level}`);
      
      // 2. Lấy định nghĩa từ Dictionary API
      console.log('📖 Fetching dictionary definitions...');
      const dictionaryEntries = await dictionaryService.getBatchWordDefinitions(selectedWords);
      
      // 3. Phân loại bằng Groq AI
      console.log('🤖 Categorizing with Groq AI...');
      const categorizations = await groqCategorizerService.categorizeBatch(dictionaryEntries);
      
      // 4. Dịch bằng DeepL
      console.log('🌍 Translating with DeepL...');
      const translatedVocabularies = await deepLVocabularyService.createBatchTranslatedVocabulary(
        dictionaryEntries,
        categorizations
      );
      
      // 5. Nhóm theo category và tạo topics
      console.log('📝 Creating topics and saving vocabularies...');
      const categorizedVocabs = this.groupByCategory(translatedVocabularies);
      
      for (const [categoryName, vocabs] of Object.entries(categorizedVocabs)) {
        // Tạo hoặc lấy topic
        const topic = await this.createOrGetTopic(categoryName, vocabs[0].categoryVi, level);
        if (!topic) continue;
        
        stats.categories[categoryName] = vocabs.length;
        
        // Lưu vocabularies
        for (const vocab of vocabs) {
          const saved = await this.saveVocabulary(vocab, topic._id as mongoose.Types.ObjectId);
          if (saved) {
            stats.successfulWords++;
            stats.newVocabularies++;
          } else {
            stats.failedWords++;
          }
        }
      }
      
      stats.duration = Date.now() - startTime;
      
      console.log(`🎉 AI vocabulary generation completed!`);
      console.log(`✅ Success: ${stats.successfulWords}/${stats.totalWords} words`);
      console.log(`📊 Categories: ${Object.keys(stats.categories).length}`);
      console.log(`⏱️ Duration: ${Math.round(stats.duration / 1000)}s`);
      
      return stats;
      
    } catch (error: any) {
      console.error('❌ AI vocabulary generation error:', error);
      stats.duration = Date.now() - startTime;
      return stats;
    }
  }

  /**
   * Sinh từ vựng theo chủ đề + level: dùng Groq để gợi ý list từ liên quan topicName
   */
  async generateByTopic(
    topicName: string,
    level: 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2',
    count: number = 30,
    difficulty?: 'easy' | 'medium' | 'hard',
    topicIdOverride?: mongoose.Types.ObjectId | string,
    overwriteExisting: boolean = false
  ): Promise<GenerationStats> {
    const startTime = Date.now();
    const stats: GenerationStats = { totalWords: 0, successfulWords: 0, failedWords: 0, newTopics: 0, newVocabularies: 0, categories: {}, duration: 0 };
    try {
      // 1) Nhờ Groq tạo danh sách từ theo chủ đề + level
      const wordsPrompt = `
You are generating study vocabulary STRICTLY for the single topic: "${topicName}".

Requirements:
- Return EXACTLY ${count} unique English words as a pure JSON array (no backticks, no comments, no extra text).
- Words must be highly relevant to the topic "${topicName}" only. Do not mix with other topics.
- Match CEFR level: ${level}${difficulty ? ` and difficulty: ${difficulty}` : ''}.
- Prefer high-utility base forms (lemma). Avoid rare proper nouns, phrasal verbs, multi-word phrases.
- Use singular for countable nouns; avoid duplicates, avoid overly generic words (e.g., "thing", "good").
- Types allowed: noun/verb/adjective/adverb. No punctuation.

Output: a JSON array of strings, e.g. ["word1","word2",...]. No other fields. No code fences.
`;
      const groq = (await import('groq-sdk')).default;
      const client = new groq({ apiKey: process.env.GROQ_API_KEY });
      const completion = await client.chat.completions.create({
        messages: [{ role: 'user', content: wordsPrompt }],
        model: process.env.GROQ_MODEL || 'llama-3.3-70b-versatile',
        temperature: 0.4,
        max_tokens: 400
      });
      const raw = completion.choices[0]?.message?.content?.trim() || '[]';
      let words: string[] = [];
      try { words = JSON.parse(raw); } catch { words = raw.split(/[,\n]/).map(s=>s.trim()).filter(Boolean); }
      words = Array.from(new Set(words)).slice(0, count);
      stats.totalWords = words.length;

      // 2) Lấy định nghĩa từ dictionary
      const dictionaryEntries = await dictionaryService.getBatchWordDefinitions(words);

      // 3) Phân loại bằng Groq (để lấy category, difficulty, level cụ thể)
      const categorizations = await groqCategorizerService.categorizeBatch(dictionaryEntries);

      // 4) Dịch và chuẩn hóa
      let translatedVocabularies = await deepLVocabularyService.createBatchTranslatedVocabulary(
        dictionaryEntries,
        categorizations
      );

      // Lọc theo level/difficulty nếu được yêu cầu
      translatedVocabularies = translatedVocabularies.filter(v => {
        const levelOk = !level || (v.level as any) === level;
        const diffOk = !difficulty || (v.difficulty as any) === difficulty;
        return levelOk && diffOk;
      });

      // 5) Dùng topicId được chỉ định, nếu không có thì tạo/kiếm theo tên
      let topicId: mongoose.Types.ObjectId | null = null;
      if (topicIdOverride) {
        try { topicId = new mongoose.Types.ObjectId(String(topicIdOverride)); } catch { topicId = null; }
      }
      if (!topicId) {
        const topic = await this.createOrGetTopic(topicName, topicName, level);
        topicId = (topic?._id as mongoose.Types.ObjectId) || null;
      }
      if (topicId) {
        for (const vocab of translatedVocabularies) {
          const saved = await this.saveVocabulary(vocab, topicId as mongoose.Types.ObjectId, overwriteExisting);
          if (saved) { stats.successfulWords++; stats.newVocabularies++; } else { stats.failedWords++; }
        }
      }

      stats.duration = Date.now() - startTime;
      return stats;
    } catch (e) {
      stats.duration = Date.now() - startTime;
      return stats;
    }
  }
  
  /**
   * Nhóm vocabularies theo category
   */
  private groupByCategory(vocabularies: TranslatedVocabulary[]): Record<string, TranslatedVocabulary[]> {
    const grouped: Record<string, TranslatedVocabulary[]> = {};
    
    for (const vocab of vocabularies) {
      if (!grouped[vocab.category]) {
        grouped[vocab.category] = [];
      }
      grouped[vocab.category].push(vocab);
    }
    
    return grouped;
  }
  
  /**
   * Tạo hoặc lấy topic
   */
  private async createOrGetTopic(
    categoryName: string,
    categoryVi: string,
    level: string
  ): Promise<any> {
    try {
      // Kiểm tra topic đã tồn tại chưa
      let topic = await Topic.findOne({ name: categoryName });
      
      if (!topic) {
        // Tạo mô tả cho topic
        const { description, descriptionVi } = await groqCategorizerService.generateTopicDescription(
          categoryName,
          []
        );
        
        // Tạo topic mới
        topic = new Topic({
          name: categoryName,
          nameVi: categoryVi,
          description,
          descriptionVi,
          level,
          icon: this.getTopicIcon(categoryName),
          color: this.getTopicColor(categoryName),
          isActive: true,
          sortOrder: await Topic.countDocuments() + 1
        });
        
        await topic.save();
        console.log(`  ✅ Created topic: ${categoryName} (${categoryVi})`);
      }
      
      return topic;
    } catch (error: any) {
      console.log(`❌ Error creating topic "${categoryName}":`, error.message);
      return null;
    }
  }
  
  /**
   * Lưu vocabulary vào database
   */
  private async saveVocabulary(
    vocab: TranslatedVocabulary,
    topicId: mongoose.Types.ObjectId,
    overwriteExisting: boolean = false
  ): Promise<boolean> {
    try {
      // Kiểm tra đã tồn tại chưa
      const existing = await Vocabulary.findOne({
        word: (vocab.word || '').toLowerCase(),
        topicId,
        userId: null
      });
      
      if (existing) {
        if (!overwriteExisting) {
          console.log(`  ⏭️ Vocabulary already exists: ${vocab.word}`);
          return false;
        }
        // Ghi đè nội dung chính
        const diffMap: Record<string, any> = { easy: 'beginner', medium: 'intermediate', hard: 'advanced' };
        const difficulty = diffMap[(vocab as any).difficulty] || 'beginner';

        let meanings: any[] = [];
        const multi = (vocab as any).meanings || (vocab as any).definitions || [];
        if (Array.isArray(multi) && multi.length > 0) {
          meanings = multi.slice(0, 3).map((m: any) => ({
            partOfSpeech: m.partOfSpeech || (vocab as any).partOfSpeech || 'noun',
            definition: m.definition || (vocab as any).definition || vocab.meaning || '',
            example: m.example || vocab.example || undefined,
            vi: {
              definition: m.definitionVi || (vocab as any).meaningVi || (vocab as any).definitionVi || vocab.meaning || '',
              example: m.exampleVi || vocab.exampleVi || undefined
            }
          }));
        } else {
          meanings = [{
            partOfSpeech: (vocab as any).partOfSpeech || 'noun',
            definition: vocab.meaning || (vocab as any).definition || '',
            example: vocab.example || undefined,
            vi: {
              definition: (vocab as any).meaningVi || (vocab as any).definitionVi || (vocab.meaning || ''),
              example: vocab.exampleVi || undefined
            }
          }];
        }

        existing.phonetic = vocab.pronunciation || existing.phonetic;
        existing.meanings = meanings;
        existing.synonyms = (vocab.synonyms || []).slice(0, 10);
        existing.antonyms = (vocab.antonyms || []).slice(0, 10);
        existing.level = (vocab.level as any) || existing.level || 'A1';
        existing.difficulty = difficulty;
        existing.tags = ((vocab as any).tags || []).slice(0, 6);
        await existing.save();
        console.log(`  🔄 Overwritten vocabulary: ${vocab.word}`);
        return true;
      }
      
      // Map difficulty
      const diffMap: Record<string, any> = { easy: 'beginner', medium: 'intermediate', hard: 'advanced' };
      const difficulty = diffMap[(vocab as any).difficulty] || 'beginner';

      // Chuẩn hóa meanings theo schema hiện tại; hỗ trợ nhiều nghĩa
      let meanings: any[] = [];
      const multi = (vocab as any).meanings || (vocab as any).definitions || [];
      if (Array.isArray(multi) && multi.length > 0) {
        meanings = multi.slice(0, 3).map((m: any) => ({
          partOfSpeech: m.partOfSpeech || (vocab as any).partOfSpeech || 'noun',
          definition: m.definition || (vocab as any).definition || vocab.meaning || '',
          example: m.example || vocab.example || undefined,
          vi: {
            definition: m.definitionVi || (vocab as any).meaningVi || (vocab as any).definitionVi || vocab.meaning || '',
            example: m.exampleVi || vocab.exampleVi || undefined
          }
        }));
      } else {
        meanings = [{
          partOfSpeech: (vocab as any).partOfSpeech || 'noun',
          definition: vocab.meaning || (vocab as any).definition || '',
          example: vocab.example || undefined,
          vi: {
            definition: (vocab as any).meaningVi || (vocab as any).definitionVi || (vocab.meaning || ''),
            example: vocab.exampleVi || undefined
          }
        }];
      }

      const newVocab = new Vocabulary({
        topicId,
        word: (vocab.word || '').toLowerCase(),
        phonetic: vocab.pronunciation,
        meanings,
        synonyms: (vocab.synonyms || []).slice(0, 10),
        antonyms: (vocab.antonyms || []).slice(0, 10),
        level: (vocab.level as any) || 'A1',
        difficulty,
        source: 'seed',
        userId: null,
        tags: ((vocab as any).tags || []).slice(0, 6),
        isActive: true
      });
      
      await newVocab.save();
      // Cập nhật đếm từ vựng của topic để UI hiển thị
      try { await Topic.updateOne({ _id: topicId }, { $inc: { vocabularyCount: 1 } }); } catch {}
      console.log(`  ✅ Saved vocabulary: ${vocab.word} → ${vocab.meaning}`);
      return true;
      
    } catch (error: any) {
      console.log(`❌ Error saving vocabulary "${vocab.word}":`, error.message);
      return false;
    }
  }
  
  /**
   * Lấy icon cho topic
   */
  private getTopicIcon(categoryName: string): string {
    const icons: Record<string, string> = {
      'Family': '👨‍👩‍👧‍👦',
      'Food': '🍎',
      'Animals': '🐶',
      'Colors': '🎨',
      'Body': '👤',
      'Clothes': '👕',
      'Weather': '🌤️',
      'School': '🎓',
      'Travel': '✈️',
      'Work': '💼',
      'Health': '🏥',
      'Technology': '💻',
      'Sports': '⚽',
      'Home': '🏠',
      'Nature': '🌳',
      'Transportation': '🚗',
      'Entertainment': '🎬',
      'Shopping': '🛒',
      'Emotions': '😊',
      'Time': '⏰',
      'General': '📚'
    };
    
    return icons[categoryName] || '📚';
  }
  
  /**
   * Lấy màu cho topic
   */
  private getTopicColor(categoryName: string): string {
    const colors: Record<string, string> = {
      'Family': '#3B82F6',
      'Food': '#10B981',
      'Animals': '#F59E0B',
      'Colors': '#EF4444',
      'Body': '#8B5CF6',
      'Clothes': '#EC4899',
      'Weather': '#06B6D4',
      'School': '#F97316',
      'Travel': '#84CC16',
      'Work': '#6366F1',
      'Health': '#EF4444',
      'Technology': '#374151',
      'Sports': '#22C55E',
      'Home': '#A855F7',
      'Nature': '#059669',
      'Transportation': '#0EA5E9',
      'Entertainment': '#F59E0B',
      'Shopping': '#EC4899',
      'Emotions': '#F97316',
      'Time': '#6366F1',
      'General': '#6B7280'
    };
    
    return colors[categoryName] || '#6B7280';
  }
  
  /**
   * Lấy thống kê hiện tại
   */
  async getCurrentStats(): Promise<{
    totalTopics: number;
    totalVocabularies: number;
    aiGeneratedVocabs: number;
    lastGeneration?: Date;
  }> {
    const [totalTopics, totalVocabularies, aiGeneratedVocabs] = await Promise.all([
      Topic.countDocuments({ isActive: true }),
      Vocabulary.countDocuments(),
      Vocabulary.countDocuments({ source: 'ai-generated' })
    ]);
    
    const lastGeneration = await Vocabulary.findOne(
      { source: 'ai-generated' },
      {},
      { sort: { createdAt: -1 } }
    );
    
    return {
      totalTopics,
      totalVocabularies,
      aiGeneratedVocabs,
      lastGeneration: lastGeneration?.createdAt
    };
  }
}

export const aiVocabularyGeneratorService = new AIVocabularyGeneratorService();
