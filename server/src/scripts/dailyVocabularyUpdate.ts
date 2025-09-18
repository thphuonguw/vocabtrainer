import cron, { ScheduledTask } from 'node-cron';
import mongoose from 'mongoose';
import { Topic } from '../models/Topic';
import { Vocabulary } from '../models/Vocabulary';
import { vocabularyGenerationService } from '../services/vocabularyGenerationService';

interface DailyUpdateConfig {
  enabled: boolean;
  cronExpression: string; // Default: '0 2 * * *' (2 AM daily)
  wordsPerTopicPerDay: number;
  maxWordsPerTopic: number;
  enabledTopics?: string[]; // Topic IDs to update, empty = all active topics
}

class DailyVocabularyUpdateService {
  private config: DailyUpdateConfig;
  private cronJob: ScheduledTask | null = null;

  constructor(config: Partial<DailyUpdateConfig> = {}) {
    this.config = {
      enabled: process.env.DAILY_VOCAB_UPDATE_ENABLED === 'true' || false,
      cronExpression: process.env.DAILY_VOCAB_CRON || '0 2 * * *', // 2 AM daily
      wordsPerTopicPerDay: parseInt(process.env.WORDS_PER_TOPIC_PER_DAY || '3'),
      maxWordsPerTopic: parseInt(process.env.MAX_WORDS_PER_TOPIC || '100'),
      enabledTopics: process.env.ENABLED_TOPIC_IDS ? process.env.ENABLED_TOPIC_IDS.split(',') : [],
      ...config
    };
  }

  async runDailyUpdate(): Promise<{
    success: boolean;
    summary: {
      topicsProcessed: number;
      totalWordsAdded: number;
      totalWordsSkipped: number;
      errors: string[];
    };
    results: Array<{
      topicId: string;
      topicName: string;
      wordsAdded: number;
      wordsSkipped: number;
      errors: string[];
    }>;
  }> {
    const startTime = Date.now();
    console.log(`\n🔄 Starting daily vocabulary update at ${new Date().toISOString()}`);

    const summary = {
      topicsProcessed: 0,
      totalWordsAdded: 0,
      totalWordsSkipped: 0,
      errors: [] as string[]
    };

    const results: Array<{
      topicId: string;
      topicName: string;
      wordsAdded: number;
      wordsSkipped: number;
      errors: string[];
    }> = [];

    try {
      if (mongoose.connection.readyState !== 1) {
        throw new Error('MongoDB not connected');
      }

      const servicesHealth = await vocabularyGenerationService.checkServicesHealth();
      console.log('🔍 Services health check:', servicesHealth);

      if (!servicesHealth.dictionaryApi) {
        throw new Error('Dictionary API is not available');
      }

      const topicsQuery: any = { isActive: true };
      if (this.config.enabledTopics && this.config.enabledTopics.length > 0) {
        topicsQuery._id = { $in: this.config.enabledTopics.map(id => new mongoose.Types.ObjectId(id)) };
      }

      const topics = await Topic.find(topicsQuery).sort({ sortOrder: 1, name: 1 });
      
      if (topics.length === 0) {
        console.log('ℹ️  No topics found for update');
        return { success: true, summary, results };
      }

      console.log(`📚 Found ${topics.length} topics to update`);

      for (const topic of topics) {
        console.log(`\n📖 Processing topic: ${topic.name} (${topic.nameVi})`);
        
        try {
          const currentCount = await Vocabulary.countDocuments({
            topicId: topic._id as any,
            isActive: true
          });

          console.log(`   Current vocabulary count: ${currentCount}`);

          if (currentCount >= this.config.maxWordsPerTopic) {
            console.log(`   ⏭️  Topic has reached maximum words (${this.config.maxWordsPerTopic}), skipping`);
            
            results.push({
              topicId: (topic._id as any).toString(),
              topicName: topic.name,
              wordsAdded: 0,
              wordsSkipped: 0,
              errors: [`Topic has reached maximum words (${this.config.maxWordsPerTopic})`]
            });
            continue;
          }

          const targetCount = Math.min(
            currentCount + this.config.wordsPerTopicPerDay,
            this.config.maxWordsPerTopic
          );

          console.log(`   Target count: ${targetCount} (adding ${targetCount - currentCount} words)`);

          if (targetCount <= currentCount) {
            console.log(`   ℹ️  No words to add for this topic`);
            continue;
          }

          const result = await vocabularyGenerationService.generateVocabularyForTopic(
            (topic._id as any).toString(),
            targetCount
          );

          console.log(`   ✅ Generation result: +${result.wordsAdded} words, ${result.wordsSkipped} skipped`);

          summary.topicsProcessed++;
          summary.totalWordsAdded += result.wordsAdded;
          summary.totalWordsSkipped += result.wordsSkipped;
          summary.errors.push(...result.errors);

          results.push({
            topicId: (topic._id as any).toString(),
            topicName: topic.name,
            wordsAdded: result.wordsAdded,
            wordsSkipped: result.wordsSkipped,
            errors: result.errors
          });

        } catch (topicError: any) {
          console.error(`   ❌ Error processing topic "${topic.name}":`, topicError.message);
          
          summary.errors.push(`Topic "${topic.name}": ${topicError.message}`);
          results.push({
            topicId: (topic._id as any).toString(),
            topicName: topic.name,
            wordsAdded: 0,
            wordsSkipped: 0,
            errors: [topicError.message]
          });
        }

        if (summary.topicsProcessed < topics.length) {
          console.log('   ⏳ Waiting 2 seconds before next topic...');
          await new Promise(resolve => setTimeout(resolve, 2000));
        }
      }

      const duration = Math.round((Date.now() - startTime) / 1000);
      
      console.log(`\n🎉 Daily vocabulary update completed in ${duration}s`);
      console.log(`📊 Summary:`);
      console.log(`   - Topics processed: ${summary.topicsProcessed}`);
      console.log(`   - Total words added: ${summary.totalWordsAdded}`);
      console.log(`   - Total words skipped: ${summary.totalWordsSkipped}`);
      console.log(`   - Errors: ${summary.errors.length}`);

      if (summary.errors.length > 0) {
        console.log(`⚠️  Errors encountered:`);
        summary.errors.forEach((error, index) => {
          console.log(`   ${index + 1}. ${error}`);
        });
      }

      return { success: true, summary, results };

    } catch (error: any) {
      const duration = Math.round((Date.now() - startTime) / 1000);
      console.error(`❌ Daily vocabulary update failed after ${duration}s:`, error);

      summary.errors.push(`Update failed: ${error.message}`);

      return { success: false, summary, results };
    }
  }

  startCronJob(): void {
    if (!this.config.enabled) {
      console.log('ℹ️  Daily vocabulary update is disabled');
      return;
    }

    if (this.cronJob) {
      console.log('⚠️  Cron job is already running');
      return;
    }

    console.log(`⏰ Starting daily vocabulary update cron job: ${this.config.cronExpression}`);
    console.log(`📊 Config:`, {
      wordsPerTopicPerDay: this.config.wordsPerTopicPerDay,
      maxWordsPerTopic: this.config.maxWordsPerTopic,
      enabledTopics: (this.config.enabledTopics && this.config.enabledTopics.length > 0) ? this.config.enabledTopics : 'all active topics'
    });

    this.cronJob = cron.schedule(
      this.config.cronExpression,
      async () => {
        try {
          await this.runDailyUpdate();
        } catch (error) {
          console.error('❌ Cron job execution failed:', error);
        }
      }
    );

    console.log('✅ Daily vocabulary update cron job started');
  }

  stopCronJob(): void {
    if (this.cronJob) {
      this.cronJob.stop();
      this.cronJob = null;
      console.log('🛑 Daily vocabulary update cron job stopped');
    }
  }

  getStatus(): {
    enabled: boolean;
    isRunning: boolean;
    config: DailyUpdateConfig;
    nextRun?: string;
  } {
    return {
      enabled: this.config.enabled,
      isRunning: Boolean(this.cronJob),
      config: this.config,
      nextRun: this.cronJob ? 'Scheduled' : undefined
    };
  }

  updateConfig(newConfig: Partial<DailyUpdateConfig>): void {
    const wasRunning = Boolean(this.cronJob);
    
    if (wasRunning) {
      this.stopCronJob();
    }

    this.config = { ...this.config, ...newConfig };

    if (wasRunning && this.config.enabled) {
      this.startCronJob();
    }

    console.log('⚙️  Daily vocabulary update config updated:', this.config);
  }
}

export const dailyVocabularyUpdateService = new DailyVocabularyUpdateService();

if (process.env.NODE_ENV === 'production' || process.env.AUTO_START_CRON === 'true') {
  setTimeout(() => {
    dailyVocabularyUpdateService.startCronJob();
  }, 5000);
}

if (require.main === module) {
  async function runManualUpdate() {
    try {
      const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/english-vocab';
      await mongoose.connect(mongoUri);
      console.log('📦 Connected to MongoDB');

      const result = await dailyVocabularyUpdateService.runDailyUpdate();
      
      if (result.success) {
        console.log('✅ Manual update completed successfully');
      } else {
        console.log('❌ Manual update completed with errors');
      }

      process.exit(result.success ? 0 : 1);
    } catch (error) {
      console.error('❌ Manual update failed:', error);
      process.exit(1);
    }
  }

  runManualUpdate();
}
