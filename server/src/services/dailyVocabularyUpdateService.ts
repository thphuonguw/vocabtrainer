import cron from 'node-cron';
import { aiVocabularyGeneratorService } from './aiVocabularyGeneratorService';

export class DailyVocabularyUpdateService {
  private isRunning = false;
  
  /**
   * Khởi động cron job - chạy lúc 2:00 AM mỗi ngày
   */
  start() {
    console.log('🕐 Setting up daily vocabulary update cron job...');
    
    // Chạy lúc 2:00 AM mỗi ngày
    cron.schedule('0 2 * * *', async () => {
      await this.runDailyUpdate();
    }, {
      timezone: "Asia/Ho_Chi_Minh"
    });
    
    console.log('✅ Daily vocabulary update cron job scheduled at 2:00 AM');
  }
  
  /**
   * Chạy daily update manually
   */
  async runDailyUpdate(): Promise<void> {
    if (this.isRunning) {
      console.log('⏭️ Daily update already running, skipping...');
      return;
    }
    
    this.isRunning = true;
    console.log('🚀 Starting daily vocabulary update...');
    
    try {
      // Kiểm tra stats hiện tại
      const currentStats = await aiVocabularyGeneratorService.getCurrentStats();
      const lastGeneration = currentStats.lastGeneration;
      
      // Kiểm tra đã update hôm nay chưa
      if (lastGeneration) {
        const today = new Date();
        const lastUpdate = new Date(lastGeneration);
        const diffHours = (today.getTime() - lastUpdate.getTime()) / (1000 * 60 * 60);
        
        if (diffHours < 20) { // Nếu đã update trong 20h qua thì skip
          console.log('⏭️ Vocabulary already updated today, skipping...');
          this.isRunning = false;
          return;
        }
      }
      
      // Chạy update cho level A1 và A2 (phổ biến nhất)
      console.log('📚 Updating A1 level vocabulary...');
      const a1Stats = await aiVocabularyGeneratorService.generateVocabularyByLevel('A1', 20);
      
      console.log('📚 Updating A2 level vocabulary...');  
      const a2Stats = await aiVocabularyGeneratorService.generateVocabularyByLevel('A2', 15);
      
      const totalSuccess = a1Stats.successfulWords + a2Stats.successfulWords;
      const totalTime = Math.round((a1Stats.duration + a2Stats.duration) / 1000);
      
      console.log(`🎉 Daily update completed successfully!`);
      console.log(`✅ Generated ${totalSuccess} new vocabularies in ${totalTime}s`);
      console.log(`📊 A1: ${a1Stats.successfulWords}, A2: ${a2Stats.successfulWords}`);
      
      // Có thể gửi notification hoặc log vào database ở đây
      
    } catch (error: any) {
      console.error('❌ Daily vocabulary update failed:', error.message);
    } finally {
      this.isRunning = false;
    }
  }
  
  /**
   * Kiểm tra trạng thái
   */
  getStatus() {
    return {
      isRunning: this.isRunning,
      nextRun: '2:00 AM daily',
      timezone: 'Asia/Ho_Chi_Minh'
    };
  }
}

export const dailyVocabularyUpdateService = new DailyVocabularyUpdateService();
