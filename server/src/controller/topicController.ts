import { Request, Response } from 'express';
import mongoose from 'mongoose';
import { Topic, ITopic } from '../models/Topic';
import { Vocabulary, IVocabulary } from '../models/Vocabulary';
import { UserProgress, IUserProgress } from '../models/UserProgress';
import { vocabularyGenerationService } from '../services/vocabularyGenerationService';

interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    email: string;
    name: string;
  };
}

// Get all topics with vocabulary counts and user progress
export const getTopics = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    
    const topics = await Topic.find({ isActive: true })
      .sort({ sortOrder: 1, name: 1 })
      .lean();

    // Get user progress for all topics if user is authenticated
    let userProgressMap = new Map();
    if (userId) {
      const userProgress = await UserProgress.find({ 
        userId: new mongoose.Types.ObjectId(userId) 
      }).lean();
      
      userProgress.forEach(progress => {
        userProgressMap.set(progress.topicId.toString(), progress);
      });
    }

    // Enrich topics with user progress
    const enrichedTopics = topics.map(topic => {
      const progress = userProgressMap.get(topic._id.toString());
      return {
        ...topic,
        userProgress: progress ? {
          completionPercentage: progress.completionPercentage,
          completionStatus: progress.completionStatus,
          masteredCount: progress.masteredCount,
          lastAccess: progress.lastAccess
        } : null
      };
    });

    res.json({
      success: true,
      data: {
        topics: enrichedTopics,
        total: topics.length
      }
    });

  } catch (error: any) {
    console.error('Get topics error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi khi lấy danh sách chủ đề',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// Get vocabulary by topic with filtering and pagination
export const getVocabularyByTopic = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { topicId } = req.params;
    const { 
      level, 
      difficulty, 
      limit = 20, 
      page = 1, 
      search,
      source 
    } = req.query;

    if (!mongoose.Types.ObjectId.isValid(topicId)) {
      res.status(400).json({
        success: false,
        message: 'ID chủ đề không hợp lệ'
      });
      return;
    }

    // Get topic info
    const topic = await Topic.findById(topicId);
    if (!topic) {
      res.status(404).json({
        success: false,
        message: 'Không tìm thấy chủ đề'
      });
      return;
    }

    // Build filter query
    const filter: any = {
      topicId: new mongoose.Types.ObjectId(topicId),
      isActive: true
    };

    if (level && level !== 'all') {
      filter.level = level;
    }

    if (difficulty && difficulty !== 'all') {
      filter.difficulty = difficulty;
    }

    if (source && source !== 'all') {
      filter.source = source;
    }

    if (search) {
      filter.$or = [
        { word: { $regex: search, $options: 'i' } },
        { 'meanings.definition': { $regex: search, $options: 'i' } },
        { 'meanings.vi.definition': { $regex: search, $options: 'i' } }
      ];
    }

    // Calculate pagination
    const skip = (Number(page) - 1) * Number(limit);

    // Get vocabulary and total count
    const [vocabularies, total] = await Promise.all([
      Vocabulary.find(filter)
        .sort({ word: 1 })
        .limit(Number(limit))
        .skip(skip)
        .lean(),
      Vocabulary.countDocuments(filter)
    ]);

    // Get user progress for this topic if authenticated
    let userProgress = null;
    if (req.user?.id) {
      userProgress = await UserProgress.findOne({
        userId: new mongoose.Types.ObjectId(req.user.id),
        topicId: new mongoose.Types.ObjectId(topicId)
      }).lean();
    }

    res.json({
      success: true,
      data: {
        topic: {
          _id: topic._id,
          name: topic.name,
          nameVi: topic.nameVi,
          description: topic.description,
          descriptionVi: topic.descriptionVi,
          icon: topic.icon,
          color: topic.color,
          level: topic.level,
          difficulty: topic.difficulty,
          vocabularyCount: topic.vocabularyCount
        },
        vocabulary: vocabularies,
        userProgress: userProgress ? {
          completionPercentage: userProgress.completionPercentage,
          completionStatus: userProgress.completionStatus,
          masteredCount: userProgress.masteredCount,
          reviewCount: userProgress.reviewCount,
          learningCount: userProgress.learningCount,
          lastAccess: userProgress.lastAccess,
          vocabularyProgress: (() => {
            const vp: any = (userProgress as any).vocabularyProgress;
            if (!vp) return {};
            if (typeof vp.entries === 'function') {
              return Object.fromEntries(vp as any);
            }
            return vp;
          })()
        } : null,
        pagination: {
          page: Number(page),
          limit: Number(limit),
          total,
          totalPages: Math.ceil(total / Number(limit))
        }
      }
    });

  } catch (error: any) {
    console.error('Get vocabulary by topic error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi khi lấy từ vựng theo chủ đề',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// Update user progress for a vocabulary word
export const updateVocabularyProgress = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({
        success: false,
        message: 'Cần đăng nhập để cập nhật tiến độ'
      });
      return;
    }

    const { topicId, word, status, isCorrect, studyTimeSeconds } = req.body;

    if (!topicId || !word || !status) {
      res.status(400).json({
        success: false,
        message: 'Thiếu thông tin cần thiết: topicId, word, status'
      });
      return;
    }

    if (!['learning', 'review', 'mastered'].includes(status)) {
      res.status(400).json({
        success: false,
        message: 'Trạng thái không hợp lệ'
      });
      return;
    }

    if (!mongoose.Types.ObjectId.isValid(topicId)) {
      res.status(400).json({
        success: false,
        message: 'ID chủ đề không hợp lệ'
      });
      return;
    }

    // Check if vocabulary word exists in the topic
    const vocabulary = await Vocabulary.findOne({
      topicId: new mongoose.Types.ObjectId(topicId),
      word: word.toLowerCase(),
      isActive: true
    });

    if (!vocabulary) {
      res.status(404).json({
        success: false,
        message: 'Không tìm thấy từ vựng trong chủ đề này'
      });
      return;
    }

    // Get or create user progress
    let userProgress = await UserProgress.findOne({
      userId: new mongoose.Types.ObjectId(userId),
      topicId: new mongoose.Types.ObjectId(topicId)
    });

    if (!userProgress) {
      // Get total vocabulary count for this topic
      const totalVocabulary = await Vocabulary.countDocuments({
        topicId: new mongoose.Types.ObjectId(topicId),
        isActive: true
      });

      userProgress = new UserProgress({
        userId: new mongoose.Types.ObjectId(userId),
        topicId: new mongoose.Types.ObjectId(topicId),
        totalVocabulary,
        vocabularyProgress: new Map()
      });
    }

    // Update vocabulary progress
    const currentProgress = userProgress.vocabularyProgress.get(word) || {
      status: 'learning',
      lastReviewed: new Date(),
      correctAttempts: 0,
      totalAttempts: 0,
      difficultyLevel: 1
    };

    // Update progress based on the action
    currentProgress.status = status;
    currentProgress.lastReviewed = new Date();
    currentProgress.totalAttempts += 1;

    if (isCorrect === true) {
      currentProgress.correctAttempts += 1;
      
      // Adjust difficulty level based on performance
      if (currentProgress.correctAttempts >= 3 && status === 'mastered') {
        currentProgress.difficultyLevel = Math.min(5, currentProgress.difficultyLevel + 1);
      }
    } else if (isCorrect === false) {
      // Reset to learning if incorrect
      if (status !== 'learning') {
        currentProgress.status = 'review';
      }
      currentProgress.difficultyLevel = Math.max(1, currentProgress.difficultyLevel - 1);
    }

    // Calculate next review date for spaced repetition
    if (status === 'review' || status === 'mastered') {
      const intervals = [1, 3, 7, 14, 30]; // days
      const interval = intervals[Math.min(currentProgress.difficultyLevel - 1, intervals.length - 1)];
      currentProgress.nextReviewDate = new Date(Date.now() + interval * 24 * 60 * 60 * 1000);
    }

    userProgress.vocabularyProgress.set(word, currentProgress);
    userProgress.lastAccess = new Date();

    // Add study time if provided
    if (studyTimeSeconds && studyTimeSeconds > 0) {
      userProgress.studyTimeMinutes += Math.round(studyTimeSeconds / 60);
    }

    // Update statistics manually
    const progressMap = userProgress.vocabularyProgress;
    let mastered = 0;
    let review = 0;
    let learning = 0;

    for (const [word, progress] of progressMap.entries()) {
      switch (progress.status) {
        case 'mastered':
          mastered++;
          break;
        case 'review':
          review++;
          break;
        case 'learning':
          learning++;
          break;
      }
    }

    userProgress.masteredCount = mastered;
    userProgress.reviewCount = review;
    userProgress.learningCount = learning;
    userProgress.completionPercentage = userProgress.totalVocabulary > 0 ? Math.round((mastered / userProgress.totalVocabulary) * 100) : 0;
    
    // Update completion status
    if (mastered === 0 && review === 0 && learning === 0) {
      userProgress.completionStatus = 'not_started';
    } else if (mastered === userProgress.totalVocabulary) {
      userProgress.completionStatus = 'completed';
    } else {
      userProgress.completionStatus = 'in_progress';
    }

    await userProgress.save();

    res.json({
      success: true,
      data: {
        word,
        status: currentProgress.status,
        progress: {
          completionPercentage: userProgress.completionPercentage,
          completionStatus: userProgress.completionStatus,
          masteredCount: userProgress.masteredCount,
          reviewCount: userProgress.reviewCount,
          learningCount: userProgress.learningCount,
          totalVocabulary: userProgress.totalVocabulary
        }
      }
    });

  } catch (error: any) {
    console.error('Update vocabulary progress error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi khi cập nhật tiến độ học tập',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// Get user's learning progress for a topic
export const getTopicProgress = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({
        success: false,
        message: 'Cần đăng nhập để xem tiến độ'
      });
      return;
    }

    const { topicId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(topicId)) {
      res.status(400).json({
        success: false,
        message: 'ID chủ đề không hợp lệ'
      });
      return;
    }

    // Get topic and user progress
    const [topic, userProgress] = await Promise.all([
      Topic.findById(topicId),
      UserProgress.findOne({
        userId: new mongoose.Types.ObjectId(userId),
        topicId: new mongoose.Types.ObjectId(topicId)
      })
    ]);

    if (!topic) {
      res.status(404).json({
        success: false,
        message: 'Không tìm thấy chủ đề'
      });
      return;
    }

    if (!userProgress) {
      // Return default progress if user hasn't started
      res.json({
        success: true,
        data: {
          topicId,
          topicName: topic.name,
          topicNameVi: topic.nameVi,
          completionPercentage: 0,
          completionStatus: 'not_started',
          masteredCount: 0,
          reviewCount: 0,
          learningCount: 0,
          totalVocabulary: topic.vocabularyCount,
          lastAccess: null,
          studyTimeMinutes: 0,
          streakDays: 0,
          vocabularyProgress: {}
        }
      });
      return;
    }

    res.json({
      success: true,
      data: {
        topicId,
        topicName: topic.name,
        topicNameVi: topic.nameVi,
        completionPercentage: userProgress.completionPercentage,
        completionStatus: userProgress.completionStatus,
        masteredCount: userProgress.masteredCount,
        reviewCount: userProgress.reviewCount,
        learningCount: userProgress.learningCount,
        totalVocabulary: userProgress.totalVocabulary,
        lastAccess: userProgress.lastAccess,
        studyTimeMinutes: userProgress.studyTimeMinutes,
        streakDays: userProgress.streakDays,
        vocabularyProgress: (() => {
          const vp: any = (userProgress as any).vocabularyProgress;
          if (!vp) return {};
          if (typeof vp.entries === 'function') {
            return Object.fromEntries(vp as any);
          }
          return vp;
        })()
      }
    });

  } catch (error: any) {
    console.error('Get topic progress error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi khi lấy tiến độ học tập',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// Create a new topic (admin only)
export const createTopic = async (req: Request, res: Response): Promise<void> => {
  try {
    const {
      name,
      nameVi,
      description,
      descriptionVi,
      icon,
      color,
      level,
      difficulty,
      tags,
      sortOrder
    } = req.body;

    if (!name || !nameVi) {
      res.status(400).json({
        success: false,
        message: 'Tên chủ đề (tiếng Anh và tiếng Việt) là bắt buộc'
      });
      return;
    }

    // Check if topic already exists
    const existingTopic = await Topic.findOne({
      $or: [
        { name: name.trim() },
        { nameVi: nameVi.trim() }
      ]
    });

    if (existingTopic) {
      res.status(400).json({
        success: false,
        message: 'Chủ đề đã tồn tại'
      });
      return;
    }

    const topic = new Topic({
      name: name.trim(),
      nameVi: nameVi.trim(),
      description: description?.trim(),
      descriptionVi: descriptionVi?.trim(),
      icon: icon || '📚',
      color: color || '#3B82F6',
      level: level || 'A1',
      difficulty: difficulty || 'beginner',
      tags: tags || [],
      sortOrder: sortOrder || 0,
      vocabularyCount: 0,
      isActive: true
    });

    await topic.save();

    res.status(201).json({
      success: true,
      data: topic
    });

  } catch (error: any) {
    console.error('Create topic error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi khi tạo chủ đề',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// Generate vocabulary for a topic
export const generateTopicVocabulary = async (req: Request, res: Response): Promise<void> => {
  try {
    const { topicId } = req.params;
    const { targetCount = 10, sourceWords } = req.body;

    if (!mongoose.Types.ObjectId.isValid(topicId)) {
      res.status(400).json({
        success: false,
        message: 'ID chủ đề không hợp lệ'
      });
      return;
    }

    const result = await vocabularyGenerationService.generateVocabularyForTopic(
      topicId,
      targetCount,
      sourceWords
    );

    res.json({
      success: result.success,
      data: {
        topicId,
        wordsAdded: result.wordsAdded,
        wordsSkipped: result.wordsSkipped,
        errors: result.errors
      }
    });

  } catch (error: any) {
    console.error('Generate topic vocabulary error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi khi tạo từ vựng cho chủ đề',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// Ingest vocabulary for user from list of words via DictionaryAPI + DeepL + Groq
export const ingestVocabularyForUser = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ success: false, message: 'Chưa đăng nhập' });
      return;
    }

    const { topicName, topicNameVi, description, descriptionVi, icon = '📚', color = '#3B82F6', level = 'A1', difficulty = 'beginner', words = [] } = req.body;

    if (!topicName || !topicNameVi) {
      res.status(400).json({ success: false, message: 'Thiếu tên chủ đề (EN/VI)' });
      return;
    }

    if (!Array.isArray(words) || words.length === 0) {
      res.status(400).json({ success: false, message: 'Cần cung cấp danh sách từ vựng' });
      return;
    }

    // Find or create topic for user
    let topic = await Topic.findOne({ name: topicName, userId: new mongoose.Types.ObjectId(userId) });
    if (!topic) {
      topic = new Topic({
        name: topicName,
        nameVi: topicNameVi,
        description,
        descriptionVi,
        icon,
        color,
        level,
        difficulty,
        userId: new mongoose.Types.ObjectId(userId),
        isActive: true,
        vocabularyCount: 0,
        sortOrder: 0,
        tags: []
      });
      await topic.save();
    }

    // Generate vocabulary for words provided
    const targetCount = (await Vocabulary.countDocuments({ topicId: topic._id as any })) + words.length;

    const result = await vocabularyGenerationService.generateVocabularyForTopic(
      (topic._id as any).toString(),
      targetCount,
      words,
      userId
    );

    res.json({
      success: result.success,
      data: {
        topicId: topic._id,
        added: result.wordsAdded,
        skipped: result.wordsSkipped,
        errors: result.errors
      }
    });

  } catch (error: any) {
    console.error('Ingest vocabulary error:', error);
    res.status(500).json({ success: false, message: 'Lỗi ingest từ vựng', error: process.env.NODE_ENV === 'development' ? error.message : undefined });
  }
};

// Get words due for review
export const getWordsForReview = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({
        success: false,
        message: 'Cần đăng nhập để xem từ cần ôn tập'
      });
      return;
    }

    const { topicId } = req.params;
    const { limit = 10 } = req.query;

    if (!mongoose.Types.ObjectId.isValid(topicId)) {
      res.status(400).json({
        success: false,
        message: 'ID chủ đề không hợp lệ'
      });
      return;
    }

    const userProgress = await UserProgress.findOne({
      userId: new mongoose.Types.ObjectId(userId),
      topicId: new mongoose.Types.ObjectId(topicId)
    });

    if (!userProgress) {
      res.json({
        success: true,
        data: {
          wordsForReview: [],
          total: 0
        }
      });
      return;
    }

    // Find words that need review
    const now = new Date();
    const wordsForReview: string[] = [];

    for (const [word, progress] of userProgress.vocabularyProgress.entries()) {
      if (progress.status === 'review' && 
          (!progress.nextReviewDate || progress.nextReviewDate <= now)) {
        wordsForReview.push(word);
      }
    }

    // Get vocabulary details for review words
    const vocabularies = await Vocabulary.find({
      topicId: new mongoose.Types.ObjectId(topicId),
      word: { $in: wordsForReview.slice(0, Number(limit)) },
      isActive: true
    }).lean();

    res.json({
      success: true,
      data: {
        wordsForReview: vocabularies,
        total: wordsForReview.length
      }
    });

  } catch (error: any) {
    console.error('Get words for review error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi khi lấy từ cần ôn tập',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};
