import { Router } from 'express';
import mongoose from 'mongoose';
import { authenticate } from '../middleware/auth';
import { Quiz } from '../models/Quiz';

const router = Router();

// All user routes require authentication
router.use(authenticate);

// User self stats (default 30 days, max 30)
router.get('/stats/self', async (req, res) => {
  try {
    const userId = String((req as any).user?.id || '').trim();
    if (!userId) return res.status(401).json({ success: false, message: 'Chưa đăng nhập' });
    const days = Math.min(Math.max(parseInt(String(req.query.days || '30')), 1), 30);
    const since = new Date();
    since.setDate(since.getDate() - days + 1);
    const todayStart = new Date();
    todayStart.setHours(0,0,0,0);

    const { PronunciationScore } = await import('../models/PronunciationScore');

    const [dictToday, pronToday, quizToday, pron30, quiz30] = await Promise.all([
      (async () => {
        try {
          const { DictionaryHistory } = await import('../models/DictionaryHistory');
          const agg = await DictionaryHistory.aggregate([
            { $match: { userId: new mongoose.Types.ObjectId(userId), createdAt: { $gte: todayStart } } },
            { $group: { _id: '$word' } },
            { $count: 'count' }
          ]);
          return agg?.[0]?.count || 0;
        } catch { return 0; }
      })(),
      PronunciationScore.aggregate([
        { $match: { userId: new mongoose.Types.ObjectId(userId), createdAt: { $gte: todayStart } } },
        { $group: { _id: null, total: { $sum: '$attempts' } } }
      ]).then(r => r?.[0]?.total || 0).catch(()=>0),
      Quiz.countDocuments({ userId, status: 'completed', createdAt: { $gte: todayStart } }).catch(()=>0),
      PronunciationScore.aggregate([
        { $match: { userId: new mongoose.Types.ObjectId(userId), createdAt: { $gte: since } } },
        { $group: { _id: null, total: { $sum: '$attempts' } } }
      ]).then(r => r?.[0]?.total || 0).catch(()=>0),
      Quiz.countDocuments({ userId, status: 'completed', createdAt: { $gte: since } }).catch(()=>0),
    ]);

    res.json({ success: true, data: {
      today: { wordsLearned: dictToday, pronunciationAttempts: pronToday, quizzesCompleted: quizToday },
      last30Days: { pronunciationAttempts: pron30, quizzesCompleted: quiz30 }
    }});
  } catch (e: any) {
    res.status(500).json({ success: false, message: e.message });
  }
});

export default router;

// Timeseries for self stats
router.get('/stats/self/timeseries', async (req, res) => {
  try {
    const userId = String((req as any).user?.id || '').trim();
    if (!userId) return res.status(401).json({ success: false, message: 'Chưa đăng nhập' });
    const days = Math.min(Math.max(parseInt(String(req.query.days || '30')), 1), 30);
    const since = new Date();
    since.setDate(since.getDate() - days + 1);
    const fmt = { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } } as any;

    const { PronunciationScore } = await import('../models/PronunciationScore');

    const [dictByDay, quizByDay, pronByDay] = await Promise.all([
      // Distinct words per day from dictionary history
      (async () => {
        try {
          const { DictionaryHistory } = await import('../models/DictionaryHistory');
          const list = await DictionaryHistory.aggregate([
            { $match: { userId: new mongoose.Types.ObjectId(userId), createdAt: { $gte: since } } },
            { $group: { _id: { d: fmt, w: '$word' } } },
            { $group: { _id: '$_id.d', count: { $sum: 1 } } },
            { $sort: { _id: 1 } }
          ]);
          return list;
        } catch { return []; }
      })(),
      // Completed quizzes per day
      Quiz.aggregate([
        { $match: { userId, status: 'completed', createdAt: { $gte: since } } },
        { $group: { _id: fmt, count: { $sum: 1 } } },
        { $sort: { _id: 1 } }
      ]).catch(()=>[]),
      // Pronunciation attempts per day
      PronunciationScore.aggregate([
        { $match: { userId: new mongoose.Types.ObjectId(userId), createdAt: { $gte: since } } },
        { $group: { _id: fmt, attempts: { $sum: '$attempts' } } },
        { $sort: { _id: 1 } }
      ]).catch(()=>[]),
    ]);

    res.json({ success: true, data: { dictByDay, quizByDay, pronByDay } });
  } catch (e: any) {
    res.status(500).json({ success: false, message: e.message });
  }
});

// GET /api/user/today-words - Lấy danh sách từ vựng học hôm nay
router.get('/today-words', async (req, res) => {
  try {
    const userId = String((req as any).user?.id || '').trim();
    if (!userId) return res.status(401).json({ success: false, message: 'Chưa đăng nhập' });
    
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const todayEnd = new Date();
    todayEnd.setHours(23, 59, 59, 999);

    const { DictionaryHistory } = await import('../models/DictionaryHistory');
    const { Vocabulary } = await import('../models/Vocabulary');
    const mongoose = (await import('mongoose')).default;

    // Lấy danh sách từ đã tra từ điển hôm nay
    const todayWords = await DictionaryHistory.aggregate([
      { 
        $match: { 
          userId: new mongoose.Types.ObjectId(userId), 
          createdAt: { $gte: todayStart, $lte: todayEnd },
          language: 'en' // Chỉ lấy từ tiếng Anh
        } 
      },
      { $group: { _id: '$word' } },
      { $project: { word: '$_id', _id: 0 } }
    ]);

    if (todayWords.length === 0) {
      return res.json({ success: true, data: { words: [] } });
    }

    // Lấy thông tin chi tiết từ Vocabulary collection
    const wordList = todayWords.map(w => w.word);
    const vocabularies = await Vocabulary.find({ 
      userId: new mongoose.Types.ObjectId(userId),
      word: { $in: wordList }
    }).select('word pronunciation meaning englishMeaning synonyms antonyms examples').lean();

    // Tạo map để tra cứu nhanh
    const vocabMap = new Map();
    vocabularies.forEach(v => {
      vocabMap.set(v.word.toLowerCase(), v);
    });

    // Kết hợp dữ liệu
    const result = todayWords.map(({ word }) => {
      const vocab = vocabMap.get(word.toLowerCase());
      return {
        word,
        pronunciation: vocab?.pronunciation || '',
        meaning: vocab?.meaning || '',
        englishMeaning: vocab?.englishMeaning || '',
        synonyms: vocab?.synonyms || [],
        antonyms: vocab?.antonyms || [],
        examples: vocab?.examples || []
      };
    });

    res.json({ success: true, data: { words: result } });
  } catch (e: any) {
    console.error('Get today words error:', e);
    res.status(500).json({ success: false, message: e.message || 'Lỗi server khi lấy từ vựng hôm nay' });
  }
});


