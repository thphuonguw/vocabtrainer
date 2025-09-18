import { Request, Response } from 'express';
import { Topic } from '../models/Topic';
import { UserProgress } from '../models/UserProgress';
import { Vocabulary } from '../models/Vocabulary';
import mongoose from 'mongoose';

interface AuthenticatedRequest extends Request {
  user?: {
    uid: string;
    id: string; // Đổi từ mongoUserId thành id
    email: string;
    role: string;
  };
}

export const getRecommendations = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    console.log('=== getRecommendations called ===');
    const userId = req.user?.id;
    console.log('userId:', userId);
    
    if (!userId) {
      console.log('No userId, returning 401');
      res.status(401).json({ success: false, message: 'Unauthorized' });
      return;
    }

    console.log('Getting real recommendations from database...');
    
    // Lấy tất cả chủ đề có sẵn
    const allTopics = await Topic.find({ isActive: true }).sort({ sortOrder: 1, name: 1 });
    
    // Lấy tiến độ học của user (từ UserProgress)
    const userProgress = await UserProgress.find({ 
      userId: new mongoose.Types.ObjectId(userId) 
    });
    
    // Lấy từ vựng gần đây của user để tính điểm chủ đề
    const recentVocabs = await Vocabulary.find({ 
      userId: new mongoose.Types.ObjectId(userId) 
    })
    .sort({ updatedAt: -1 })
    .limit(50)
    .select('topicId topicName');

    // Tính điểm cho mỗi chủ đề dựa trên hoạt động gần đây
    const topicScores = new Map<string, number>();
    for (const vocab of recentVocabs) {
      if (vocab.topicId) {
        const key = vocab.topicId.toString();
        topicScores.set(key, (topicScores.get(key) || 0) + 1);
      }
    }

    // Tính số lượng từ vựng cho mỗi chủ đề và tạo recommendations
    const topicsWithVocabCount = await Promise.all(
      allTopics.map(async (topic) => {
        const vocabCount = await Vocabulary.countDocuments({ 
          topicId: topic._id,
          $or: [
            { userId: null }, // Từ seed
            { userId: new mongoose.Types.ObjectId(userId) } // Từ của user
          ]
        });
        
        const userVocabCount = await Vocabulary.countDocuments({
          topicId: topic._id,
          userId: new mongoose.Types.ObjectId(userId)
        });

        const progress = userProgress.find(p => 
          p.topicId.toString() === (topic._id as mongoose.Types.ObjectId).toString()
        );

        const score = topicScores.get((topic._id as mongoose.Types.ObjectId).toString()) || 0;
        
        return {
          id: topic._id,
          name: topic.name,
          nameVi: topic.nameVi,
          description: topic.description || `Học từ vựng chủ đề ${topic.nameVi}`,
          level: topic.level || 'A1',
          icon: topic.icon || '📚',
          color: topic.color || '#3B82F6',
          vocabularyCount: vocabCount,
          userVocabCount,
          isInProgress: progress?.completionStatus === 'in_progress',
          progress: getTopicProgressPercent(progress, vocabCount),
          score // Điểm ưu tiên
        };
      })
    );

    // Sắp xếp theo điểm và trạng thái
    const sortedTopics = topicsWithVocabCount.sort((a, b) => {
      // Ưu tiên chủ đề đang học
      if (a.isInProgress && !b.isInProgress) return -1;
      if (!a.isInProgress && b.isInProgress) return 1;
      
      // Sau đó ưu tiên theo điểm hoạt động
      if (b.score !== a.score) return b.score - a.score;
      
      // Cuối cùng theo thứ tự sort
      return a.name.localeCompare(b.name);
    });

    // Lấy top 5 recommendations
    const recommendations = sortedTopics.slice(0, 5).map(topic => ({
      id: topic.id,
      name: topic.name,
      nameVi: topic.nameVi,
      description: topic.description,
      level: topic.level,
      icon: topic.icon,
      color: topic.color,
      vocabularyCount: topic.vocabularyCount,
      isInProgress: topic.isInProgress,
      progress: topic.progress
    }));

    const stats = {
      totalTopics: allTopics.length,
      totalCompleted: userProgress.filter(p => p.completionStatus === 'completed').length,
      totalInProgress: userProgress.filter(p => p.completionStatus === 'in_progress').length,
      totalUnlearned: allTopics.length - userProgress.length
    };

    console.log('Sending real recommendations with', recommendations.length, 'topics');
    res.json({
      success: true,
      data: {
        recommendations,
        ...stats
      }
    });

  } catch (error: any) {
    console.error('Get recommendations error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Lỗi server khi lấy đề xuất học tập' 
    });
  }
};

// Lấy từ vựng đã học gần đây
const getRecentlyLearnedVocabulary = async (userId: string) => {
  try {
    // Lấy từ vocabulary analysis hoặc quiz results gần đây
    const recentVocabulary = await Vocabulary.find({
      userId: new mongoose.Types.ObjectId(userId)
    })
    .sort({ createdAt: -1 })
    .limit(20)
    .select('word category difficulty topic');

    return recentVocabulary;
  } catch (error) {
    console.error('Error getting recent vocabulary:', error);
    return [];
  }
};

// Đề xuất thông minh dựa trên từ vựng đã học
const getSmartTopicRecommendations = async (
  availableTopics: any[], 
  recentWords: any[], 
  limit: number
) => {
  try {
    // Tính điểm cho mỗi chủ đề dựa trên độ liên quan với từ đã học
    const topicScores = new Map();

    for (const topic of availableTopics) {
      let score = 0;
      
      // Điểm cơ bản dựa trên độ khó (ưu tiên độ khó phù hợp)
      if (topic.difficulty === 'beginner') score += 3;
      else if (topic.difficulty === 'intermediate') score += 2;
      else score += 1;

      // Điểm thưởng nếu có từ vựng liên quan
      for (const word of recentWords) {
        if (word.topic && word.topic.toString() === topic._id.toString()) {
          score += 5; // Điểm cao nếu đã học từ trong chủ đề này
        }
        if (word.category === topic.category) {
          score += 2; // Điểm trung bình nếu cùng category
        }
      }

      topicScores.set(topic._id.toString(), score);
    }

    // Sắp xếp theo điểm và trả về top recommendations
    return availableTopics
      .sort((a, b) => (topicScores.get(b._id.toString()) || 0) - (topicScores.get(a._id.toString()) || 0))
      .slice(0, limit);

  } catch (error) {
    console.error('Error in smart recommendations:', error);
    // Fallback: trả về ngẫu nhiên
    return availableTopics.sort(() => Math.random() - 0.5).slice(0, limit);
  }
};

// Tính phần trăm hoàn thành của chủ đề
const getTopicProgress = (topicId: string, userProgress: any[]) => {
  const progress = userProgress.find(p => p.topicId.toString() === topicId);
  if (!progress || !(progress as any).vocabularyProgress) return 0;
  
  const vocabularyMap = (progress as any).vocabularyProgress as Map<string, any>;
  const vocabularyEntries = Array.from(vocabularyMap.values());
  if (vocabularyEntries.length === 0) return 0;
  
  const masteredCount = vocabularyEntries.filter((v: any) => v.status === 'mastered').length;
  return Math.round((masteredCount / vocabularyEntries.length) * 100);
};

// Tính phần trăm hoàn thành dựa trên UserProgress
const getTopicProgressPercent = (progress: any, totalVocabCount: number): number => {
  if (!progress) return 0;
  
  if (progress.completionStatus === 'completed') return 100;
  if (progress.completionStatus === 'not_started') return 0;
  
  // Tính dựa trên vocabularyProgress nếu có
  if ((progress as any).vocabularyProgress) {
    const vocabularyMap = (progress as any).vocabularyProgress as Map<string, any>;
    const vocabularyEntries = Array.from(vocabularyMap.values());
    if (vocabularyEntries.length === 0) return 0;
    
    const masteredCount = vocabularyEntries.filter((v: any) => v.status === 'mastered').length;
    return Math.round((masteredCount / vocabularyEntries.length) * 100);
  }
  
  // Fallback: giả sử in_progress = 30%
  return 30;
};

// Cập nhật tiến độ học tập
export const updateTopicProgress = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    const { topicId, vocabularyWord, status = 'learning' } = req.body;
    
    if (!userId || !topicId) {
      res.status(400).json({ success: false, message: 'Thiếu thông tin cần thiết' });
      return;
    }

    // Lấy thông tin chủ đề
    const topic = await Topic.findById(topicId);
    if (!topic) {
      res.status(404).json({ success: false, message: 'Chủ đề không tồn tại' });
      return;
    }

    // Tính tổng số vocabulary trong topic
    const totalVocabulary = await Vocabulary.countDocuments({ topicId });

    // Cập nhật hoặc tạo mới progress
    const progress = await UserProgress.findOneAndUpdate(
      { 
        userId: new mongoose.Types.ObjectId(userId), 
        topicId: new mongoose.Types.ObjectId(topicId) 
      },
      {
        $set: {
          lastAccess: new Date(),
          ...(vocabularyWord && {
            [`vocabularyProgress.${vocabularyWord}.status`]: status,
            [`vocabularyProgress.${vocabularyWord}.lastReviewed`]: new Date(),
            ...(status === 'mastered' && {
              [`vocabularyProgress.${vocabularyWord}.correctAttempts`]: { $inc: 1 }
            })
          })
        }
      },
      { 
        upsert: true, 
        new: true,
        setDefaultsOnInsert: true
      }
    );

    // Tính completion status
    const vocabularyMap = (progress as any).vocabularyProgress as Map<string, any>;
    const masteredCount = vocabularyMap ? 
      Array.from(vocabularyMap.values()).filter((v: any) => v.status === 'mastered').length : 0;
    
    const newCompletionStatus = masteredCount >= totalVocabulary ? 'completed' : 
      masteredCount > 0 ? 'in_progress' : 'not_started';

    if (progress.completionStatus !== newCompletionStatus) {
      progress.completionStatus = newCompletionStatus;
      await progress.save();
    }

    res.json({
      success: true,
      data: { progress }
    });

  } catch (error: any) {
    console.error('Update progress error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Lỗi server khi cập nhật tiến độ' 
    });
  }
};

// Lấy thống kê tổng quan
export const getUserLearningStats = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    
    if (!userId) {
      res.status(401).json({ success: false, message: 'Unauthorized' });
      return;
    }

    const userProgress = await UserProgress.find({ userId: new mongoose.Types.ObjectId(userId) });
    const totalTopics = await Topic.countDocuments({ isActive: true });

    // Tính tổng vocabulary đã học
    const totalVocabularyLearned = userProgress.reduce((sum, p) => {
      const vocabularyMap = (p as any).vocabularyProgress as Map<string, any>;
      if (!vocabularyMap) return sum;
      const masteredCount = Array.from(vocabularyMap.values())
        .filter((v: any) => v.status === 'mastered').length;
      return sum + masteredCount;
    }, 0);

    const stats = {
      totalTopics,
      completedTopics: userProgress.filter(p => p.completionStatus === 'completed').length,
      inProgressTopics: userProgress.filter(p => p.completionStatus === 'in_progress').length,
      totalVocabularyLearned,
      averageScore: userProgress.length > 0 
        ? Math.round(userProgress.reduce((sum, p) => sum + ((p as any).score || 0), 0) / userProgress.length)
        : 0,
      lastActivity: userProgress.length > 0 
        ? userProgress.sort((a, b) => b.lastAccess.getTime() - a.lastAccess.getTime())[0].lastAccess
        : null
    };

    res.json({
      success: true,
      data: { stats }
    });

  } catch (error: any) {
    console.error('Get user stats error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Lỗi server khi lấy thống kê' 
    });
  }
};
