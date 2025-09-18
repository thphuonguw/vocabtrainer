import { Vocabulary } from '../models/Vocabulary';
import { extractFromDictionaryApi } from '../controller/vocabularyController';
import Redis from 'ioredis';
import { LRUCache } from 'lru-cache';

interface VocabularyData {
  word: string;
  meaning: string;
  englishMeaning: string;
  example: string;
  pronunciation: string;
  level: string;
  partOfSpeech: string;
  synonyms: string[];
  antonyms: string[];
  difficulty: string;
  audioUrl: string;
}

interface CachedVocabulary {
  data: VocabularyData;
  timestamp: number;
  ttl: number;
}

interface BatchProcessResult {
  existing: VocabularyData[];
  new: VocabularyData[];
  errors: string[];
}

/**
 * Service tối ưu cho việc xử lý từ vựng với cache đa tầng
 */
export class OptimizedVocabularyService {
  private memoryCache: LRUCache<string, CachedVocabulary>;
  private redisCache: Redis;
  private rateLimiter: APIRateLimiter;
  private isRedisAvailable = false;

  constructor() {
    // Memory cache với LRU eviction
    this.memoryCache = new LRUCache<string, CachedVocabulary>({
      max: 1000, // Tối đa 1000 từ trong memory
      ttl: 1000 * 60 * 30, // 30 phút TTL
    });

    // Redis cache (optional)
    try {
      this.redisCache = new Redis({
        host: process.env.REDIS_HOST || 'localhost',
        port: parseInt(process.env.REDIS_PORT || '6379'),
        retryDelayOnFailover: 100,
        maxRetriesPerRequest: 3,
      });
      this.isRedisAvailable = true;
    } catch (error) {
      console.log('⚠️ Redis not available, using memory cache only');
      this.isRedisAvailable = false;
    }

    this.rateLimiter = new APIRateLimiter();
  }

  /**
   * Lấy từ vựng với cache đa tầng
   */
  async getVocabulary(word: string, userId: string): Promise<VocabularyData | null> {
    const cacheKey = `${userId}:${word.toLowerCase()}`;
    
    try {
      // Level 1: Memory cache
      const memoryData = this.memoryCache.get(cacheKey);
      if (memoryData && this.isCacheValid(memoryData)) {
        console.log(`✅ [CACHE] Memory hit for "${word}"`);
        return memoryData.data;
      }

      // Level 2: Redis cache
      if (this.isRedisAvailable) {
        const redisData = await this.redisCache.get(cacheKey);
        if (redisData) {
          const parsed: CachedVocabulary = JSON.parse(redisData);
          if (this.isCacheValid(parsed)) {
            this.memoryCache.set(cacheKey, parsed);
            console.log(`✅ [CACHE] Redis hit for "${word}"`);
            return parsed.data;
          }
        }
      }

      // Level 3: Database
      const dbData = await Vocabulary.findOne({ 
        userId, 
        word: word.toLowerCase() 
      }).lean();

      if (dbData) {
        const vocabularyData: VocabularyData = {
          word: dbData.word,
          meaning: dbData.meaning,
          englishMeaning: dbData.englishMeaning,
          example: dbData.example,
          pronunciation: dbData.pronunciation,
          level: dbData.level,
          partOfSpeech: dbData.partOfSpeech,
          synonyms: dbData.synonyms || [],
          antonyms: dbData.antonyms || [],
          difficulty: dbData.difficulty,
          audioUrl: `https://translate.google.com/translate_tts?ie=UTF-8&tl=en&client=tw-ob&q=${encodeURIComponent(word)}`
        };

        // Cache kết quả
        const cached: CachedVocabulary = {
          data: vocabularyData,
          timestamp: Date.now(),
          ttl: 1000 * 60 * 60 // 1 hour
        };

        this.memoryCache.set(cacheKey, cached);
        
        if (this.isRedisAvailable) {
          await this.redisCache.setex(cacheKey, 3600, JSON.stringify(cached));
        }

        console.log(`✅ [DB] Database hit for "${word}"`);
        return vocabularyData;
      }

      console.log(`❌ [MISS] No data found for "${word}"`);
      return null;

    } catch (error) {
      console.error(`❌ [ERROR] Failed to get vocabulary for "${word}":`, error);
      return null;
    }
  }

  /**
   * Xử lý batch từ vựng với tối ưu hóa
   */
  async processVocabularyBatch(
    words: string[], 
    userId: string, 
    context?: string
  ): Promise<BatchProcessResult> {
    const startTime = Date.now();
    console.log(`🚀 [BATCH] Processing ${words.length} words for user ${userId}`);

    // 1. Chuẩn hóa và loại bỏ duplicate
    const normalizedWords = [...new Set(words.map(w => w.toLowerCase().trim()))];
    console.log(`📝 [BATCH] After deduplication: ${normalizedWords.length} unique words`);

    // 2. Kiểm tra từ đã có trong cache/database
    const existingWords: VocabularyData[] = [];
    const newWords: string[] = [];

    for (const word of normalizedWords) {
      const cached = await this.getVocabulary(word, userId);
      if (cached) {
        existingWords.push(cached);
      } else {
        newWords.push(word);
      }
    }

    console.log(`📊 [BATCH] Found ${existingWords.length} existing, ${newWords.length} new words`);

    // 3. Xử lý từ mới với rate limiting
    const newVocabularies: VocabularyData[] = [];
    const errors: string[] = [];

    if (newWords.length > 0) {
      try {
        const results = await this.rateLimiter.processBatch(
          newWords,
          async (word: string) => {
            try {
              const data = await extractFromDictionaryApi(word);
              if (data) {
                const vocabularyData: VocabularyData = {
                  word: data.word,
                  meaning: data.meaning,
                  englishMeaning: data.englishMeaning,
                  example: data.example,
                  pronunciation: data.pronunciation,
                  level: data.level,
                  partOfSpeech: data.partOfSpeech,
                  synonyms: data.synonyms || [],
                  antonyms: data.antonyms || [],
                  difficulty: data.difficulty,
                  audioUrl: `https://translate.google.com/translate_tts?ie=UTF-8&tl=en&client=tw-ob&q=${encodeURIComponent(word)}`
                };

                // Lưu vào database
                await this.saveVocabularyToDB(vocabularyData, userId, context);
                
                // Cache kết quả
                await this.cacheVocabulary(word, userId, vocabularyData);
                
                return vocabularyData;
              }
              return null;
            } catch (error) {
              console.error(`❌ [API] Error processing word "${word}":`, error);
              errors.push(`${word}: ${error.message}`);
              return null;
            }
          }
        );

        newVocabularies.push(...results.filter(Boolean));
      } catch (error) {
        console.error('❌ [BATCH] Error processing new words:', error);
        errors.push(`Batch processing error: ${error.message}`);
      }
    }

    const processingTime = Date.now() - startTime;
    console.log(`✅ [BATCH] Completed in ${processingTime}ms`);

    return {
      existing: existingWords,
      new: newVocabularies,
      errors
    };
  }

  /**
   * Lưu từ vựng vào database
   */
  private async saveVocabularyToDB(
    vocabularyData: VocabularyData, 
    userId: string, 
    context?: string
  ): Promise<void> {
    try {
      await Vocabulary.findOneAndUpdate(
        { userId, word: vocabularyData.word },
        {
          userId,
          word: vocabularyData.word,
          meaning: vocabularyData.meaning,
          englishMeaning: vocabularyData.englishMeaning,
          example: vocabularyData.example,
          pronunciation: vocabularyData.pronunciation,
          level: vocabularyData.level,
          partOfSpeech: vocabularyData.partOfSpeech,
          synonyms: vocabularyData.synonyms,
          antonyms: vocabularyData.antonyms,
          difficulty: vocabularyData.difficulty,
          source: context ? context.substring(0, 100) : 'api-extraction',
          isSaved: false,
        },
        { upsert: true, new: true }
      );
    } catch (error) {
      console.error(`❌ [DB] Error saving vocabulary "${vocabularyData.word}":`, error);
      throw error;
    }
  }

  /**
   * Cache từ vựng
   */
  private async cacheVocabulary(
    word: string, 
    userId: string, 
    data: VocabularyData
  ): Promise<void> {
    const cacheKey = `${userId}:${word.toLowerCase()}`;
    const cached: CachedVocabulary = {
      data,
      timestamp: Date.now(),
      ttl: 1000 * 60 * 60 // 1 hour
    };

    // Memory cache
    this.memoryCache.set(cacheKey, cached);

    // Redis cache
    if (this.isRedisAvailable) {
      try {
        await this.redisCache.setex(cacheKey, 3600, JSON.stringify(cached));
      } catch (error) {
        console.log(`⚠️ [REDIS] Failed to cache "${word}":`, error);
      }
    }
  }

  /**
   * Kiểm tra cache có còn hợp lệ không
   */
  private isCacheValid(cached: CachedVocabulary): boolean {
    return Date.now() - cached.timestamp < cached.ttl;
  }

  /**
   * Xóa cache cho một từ
   */
  async invalidateCache(word: string, userId: string): Promise<void> {
    const cacheKey = `${userId}:${word.toLowerCase()}`;
    
    this.memoryCache.delete(cacheKey);
    
    if (this.isRedisAvailable) {
      try {
        await this.redisCache.del(cacheKey);
      } catch (error) {
        console.log(`⚠️ [REDIS] Failed to invalidate cache for "${word}":`, error);
      }
    }
  }

  /**
   * Lấy thống kê cache
   */
  getCacheStats() {
    return {
      memoryCacheSize: this.memoryCache.size,
      memoryCacheMax: this.memoryCache.max,
      redisAvailable: this.isRedisAvailable,
    };
  }
}

/**
 * Rate limiter cho API calls
 */
class APIRateLimiter {
  private requestQueue: Array<() => Promise<any>> = [];
  private isProcessing = false;
  private readonly MAX_CONCURRENT = 3;
  private readonly DELAY_BETWEEN_BATCHES = 1000; // 1 second

  async processBatch<T>(items: T[], processor: (item: T) => Promise<any>): Promise<any[]> {
    return new Promise((resolve) => {
      this.requestQueue.push(async () => {
        const results = await this.processWithConcurrency(items, processor);
        resolve(results);
      });

      if (!this.isProcessing) {
        this.processQueue();
      }
    });
  }

  private async processQueue() {
    this.isProcessing = true;

    while (this.requestQueue.length > 0) {
      const batch = this.requestQueue.splice(0, this.MAX_CONCURRENT);
      await Promise.all(batch.map(fn => fn()));
      
      if (this.requestQueue.length > 0) {
        await this.delay(this.DELAY_BETWEEN_BATCHES);
      }
    }

    this.isProcessing = false;
  }

  private async processWithConcurrency<T>(
    items: T[], 
    processor: (item: T) => Promise<any>
  ): Promise<any[]> {
    const results: any[] = [];
    const chunks = [];

    // Chia thành chunks
    for (let i = 0; i < items.length; i += this.MAX_CONCURRENT) {
      chunks.push(items.slice(i, i + this.MAX_CONCURRENT));
    }

    // Xử lý từng chunk
    for (const chunk of chunks) {
      const chunkResults = await Promise.all(
        chunk.map(async (item) => {
          try {
            return await processor(item);
          } catch (error) {
            console.error('❌ [RATE_LIMITER] Error processing item:', error);
            return null;
          }
        })
      );
      
      results.push(...chunkResults.filter(Boolean));
      
      // Delay giữa các chunks
      if (chunks.indexOf(chunk) < chunks.length - 1) {
        await this.delay(500);
      }
    }

    return results;
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

// Singleton instance
export const vocabularyService = new OptimizedVocabularyService();

