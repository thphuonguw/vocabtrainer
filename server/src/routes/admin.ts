import { Router } from 'express';
import { authenticate, requireRole } from '../middleware/auth';
import { User } from '../models/User';
import { Topic } from '../models/Topic';
import { Quiz } from '../models/Quiz';
import { FlashcardSet } from '../models/Flashcard';
import mongoose from 'mongoose';
import { ActivityLog } from '../models/ActivityLog';
import { translateWithDeepL } from '../config/deepl';
import { aiVocabularyGeneratorService } from '../services/aiVocabularyGeneratorService';
import { Vocabulary } from '../models/Vocabulary';

const router = Router();

// Áp dụng auth + quyền admin cho tất cả route bên dưới
router.use(authenticate, requireRole('admin'));

// Users: list + search + paging đơn giản
router.get('/users', async (req, res) => {
  try {
    const page = Math.max(parseInt(String(req.query.page || '1')), 1);
    const limit = Math.min(Math.max(parseInt(String(req.query.limit || '10')), 1), 100);
    const search = String(req.query.search || '').trim();
    const role = String(req.query.role || '').trim();
    const sort = String(req.query.sort || '-createdAt'); // ví dụ: 'createdAt' | '-createdAt' | 'email'
    const q: any = {};
    if (search) {
      q.$or = [
        { email: { $regex: search, $options: 'i' } },
        { name: { $regex: search, $options: 'i' } }
      ];
    }
    if (role && ['user','admin'].includes(role)) {
      q.role = role;
    }
    const sortObj: any = {};
    if (sort.startsWith('-')) sortObj[sort.slice(1)] = -1; else sortObj[sort] = 1;

    const [items, total] = await Promise.all([
      User.find(q).sort(sortObj).skip((page - 1) * limit).limit(limit).lean(),
      User.countDocuments(q)
    ]);
    res.json({ success: true, data: { items, total, page, limit } });
  } catch (e: any) {
    res.status(500).json({ success: false, message: e.message });
  }
});

// Users: export CSV đơn giản
router.get('/users/export', async (req, res) => {
  try {
    const role = String(req.query.role || '').trim();
    const q: any = {};
    if (role && ['user','admin'].includes(role)) q.role = role;
    const users = await User.find(q).sort({ createdAt: -1 }).lean();
    const header = 'email,name,role,createdAt\n';
    const rows = users.map(u => [u.email, u.name, u.role, (u.createdAt as any)?.toISOString?.() || ''].map(v => `"${String(v).replace(/"/g,'""')}"`).join(',')).join('\n');
    const csv = header + rows;
    res.header('Content-Type', 'text/csv');
    res.attachment('users.csv');
    res.send(csv);
  } catch (e: any) {
    res.status(500).json({ success: false, message: e.message });
  }
});

// Users: đổi role
router.patch('/users/:id/role', async (req, res) => {
  try {
    const id = req.params.id;
    const role = String(req.body.role || 'user');
    if (!['user', 'admin'].includes(role)) {
      return res.status(400).json({ success: false, message: 'Role không hợp lệ' });
    }
    const doc = await User.findByIdAndUpdate(id, { role }, { new: true });
    if (!doc) return res.status(404).json({ success: false, message: 'User không tồn tại' });
    await ActivityLog.create({ actorId: (req as any).user?.id, action: 'user.changeRole', targetType: 'User', targetId: id, meta: { role } });
    res.json({ success: true, data: doc });
  } catch (e: any) {
    res.status(500).json({ success: false, message: e.message });
  }
});

// Users: đổi status (block/unblock)
router.patch('/users/:id/status', async (req, res) => {
  try {
    const id = req.params.id;
    const status = String(req.body.status || 'active');
    if (!['active','blocked'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Status không hợp lệ' });
    }
    const doc = await User.findByIdAndUpdate(id, { status }, { new: true });
    if (!doc) return res.status(404).json({ success: false, message: 'User không tồn tại' });
    await ActivityLog.create({ actorId: (req as any).user?.id, action: 'user.changeStatus', targetType: 'User', targetId: id, meta: { status } });
    res.json({ success: true, data: doc });
  } catch (e: any) {
    res.status(500).json({ success: false, message: e.message });
  }
});

// Users: delete
router.delete('/users/:id', async (req, res) => {
  try {
    const id = req.params.id;
    const doc = await User.findByIdAndDelete(id);
    if (!doc) return res.status(404).json({ success: false, message: 'User không tồn tại' });
    res.json({ success: true });
  } catch (e: any) {
    res.status(500).json({ success: false, message: e.message });
  }
});

// Topics: list
router.get('/topics', async (_req, res) => {
  try {
    const topics = await Topic.find().sort({ sortOrder: 1, createdAt: -1 }).lean();
    res.json({ success: true, data: topics });
  } catch (e: any) {
    res.status(500).json({ success: false, message: e.message });
  }
});

// Topics: create
router.post('/topics', async (req, res) => {
  try {
    const body = req.body || {};
    const name = (body.name || '').trim();
    const nameVi = body.nameVi || (name ? await translateWithDeepL(name, 'VI', 'EN').catch(()=>name) : '');
    const created = await Topic.create({
      name,
      nameVi,
      description: body.description || '',
      descriptionVi: body.descriptionVi || '',
      icon: body.icon || '📚',
      color: body.color || '#3B82F6',
      level: body.level || 'A1',
      difficulty: body.difficulty || 'beginner',
      isActive: body.isActive !== false,
      sortOrder: body.sortOrder || 0,
      tags: Array.isArray(body.tags) ? body.tags : [],
      userId: null
    });
    res.status(201).json({ success: true, data: created });
    await ActivityLog.create({ actorId: (req as any).user?.id, action: 'topic.create', targetType: 'Topic', targetId: (created as any)._id?.toString() });
  } catch (e: any) {
    res.status(400).json({ success: false, message: e.message });
  }
});

// Generate vocabularies for a topic name by level/difficulty
router.post('/topics/generate-vocabulary', async (req, res) => {
  try {
    const { name, level = 'A1', count = 30, mode = 'level', difficulty, topicId, overwrite } = req.body || {};
    if (!name || !String(name).trim()) {
      return res.status(400).json({ success: false, message: 'Thiếu tên chủ đề' });
    }
    if (!['A1','A2','B1','B2','C1','C2'].includes(level)) {
      return res.status(400).json({ success: false, message: 'Level không hợp lệ' });
    }
    let stats;
    if (mode === 'topic') {
      if (difficulty && !['easy','medium','hard'].includes(String(difficulty))) {
        return res.status(400).json({ success: false, message: 'Difficulty không hợp lệ' });
      }
      stats = await aiVocabularyGeneratorService.generateByTopic(name, level as any, count, difficulty, topicId, overwrite === true);
    } else {
      stats = await aiVocabularyGeneratorService.generateVocabularyByLevel(level as any, count);
    }
    res.json({ success: true, data: stats });
  } catch (e: any) {
    res.status(500).json({ success: false, message: e.message });
  }
});

// Topics: update
router.patch('/topics/:id', async (req, res) => {
  try {
    const id = req.params.id;
    const body = req.body || {};
    const updated = await Topic.findByIdAndUpdate(id, body, { new: true });
    if (!updated) return res.status(404).json({ success: false, message: 'Topic không tồn tại' });
    await ActivityLog.create({ actorId: (req as any).user?.id, action: 'topic.update', targetType: 'Topic', targetId: id, meta: body });
    res.json({ success: true, data: updated });
  } catch (e: any) {
    res.status(400).json({ success: false, message: e.message });
  }
});

// Topics: delete
router.delete('/topics/:id', async (req, res) => {
  try {
    const id = req.params.id;
    const deleted = await Topic.findByIdAndDelete(id);
    if (!deleted) return res.status(404).json({ success: false, message: 'Topic không tồn tại' });
    await ActivityLog.create({ actorId: (req as any).user?.id, action: 'topic.delete', targetType: 'Topic', targetId: id });
    res.json({ success: true });
  } catch (e: any) {
    res.status(400).json({ success: false, message: e.message });
  }
});

// Topic vocabulary diagnostics
router.get('/topics/:id/vocabs/count', async (req, res) => {
  try {
    const topicId = req.params.id;
    const count = await Vocabulary.countDocuments({ topicId });
    res.json({ success: true, data: { count } });
  } catch (e: any) {
    res.status(500).json({ success: false, message: e.message });
  }
});

router.get('/topics/:id/vocabs', async (req, res) => {
  try {
    const topicId = req.params.id;
    const page = Math.max(parseInt(String(req.query.page || '1')), 1);
    const limit = Math.min(Math.max(parseInt(String(req.query.limit || '20')), 1), 200);
    const q = String(req.query.q || '').trim();
    const level = String(req.query.level || '').trim();
    const difficulty = String(req.query.difficulty || '').trim();
    const filter: any = { topicId };
    if (q) filter.$or = [
      { word: { $regex: q, $options: 'i' } },
      { 'meanings.definition': { $regex: q, $options: 'i' } }
    ];
    if (level && ['A1','A2','B1','B2','C1','C2'].includes(level)) filter.level = level;
    if (difficulty && ['beginner','intermediate','advanced'].includes(difficulty)) filter.difficulty = difficulty;
    const [items, total] = await Promise.all([
      Vocabulary.find(filter).sort({ createdAt: -1 }).skip((page-1)*limit).limit(limit).lean(),
      Vocabulary.countDocuments(filter),
    ]);
    res.json({ success: true, data: { items, page, limit, total, totalPages: Math.max(1, Math.ceil(total/limit)) } });
  } catch (e: any) {
    res.status(500).json({ success: false, message: e.message });
  }
});

// Create manual vocabulary for a topic (admin)
router.post('/topics/:id/vocabs', async (req, res) => {
  try {
    const topicId = req.params.id;
    const body = req.body || {};
    const word = String(body.word || '').trim().toLowerCase();
    if (!word) return res.status(400).json({ success: false, message: 'Thiếu từ vựng' });

    // Prevent duplicates per topic
    const existed = await Vocabulary.findOne({ topicId, word, userId: null });
    if (existed) return res.status(409).json({ success: false, message: 'Từ đã tồn tại trong chủ đề' });

    const meanings = Array.isArray(body.meanings) && body.meanings.length
      ? body.meanings.slice(0,3)
      : [{
          partOfSpeech: body.partOfSpeech || 'noun',
          definition: body.definition || '',
          example: body.example || undefined,
          vi: { definition: body.viDefinition || '', example: body.viExample || undefined }
        }];

    const doc = await Vocabulary.create({
      topicId,
      word,
      phonetic: body.phonetic || '',
      meanings,
      synonyms: Array.isArray(body.synonyms) ? body.synonyms.slice(0,10) : [],
      antonyms: Array.isArray(body.antonyms) ? body.antonyms.slice(0,10) : [],
      level: body.level || 'A1',
      difficulty: body.difficulty || 'beginner',
      source: 'admin',
      userId: null,
      tags: Array.isArray(body.tags) ? body.tags.slice(0,10) : [],
      isActive: true,
    });
    try { await Topic.updateOne({ _id: topicId }, { $inc: { vocabularyCount: 1 } }); } catch {}
    await ActivityLog.create({ actorId: (req as any).user?.id, action: 'vocab.create', targetType: 'Vocabulary', targetId: (doc as any)._id?.toString(), meta: { topicId } });
    res.status(201).json({ success: true, data: doc });
  } catch (e: any) {
    res.status(400).json({ success: false, message: e.message });
  }
});

// Update vocabulary (admin)
router.patch('/vocabulary/:id', async (req, res) => {
  try {
    const id = req.params.id;
    const body = req.body || {};
    const update: any = {};
    if (typeof body.word === 'string') update.word = String(body.word).toLowerCase();
    if (typeof body.phonetic === 'string') update.phonetic = body.phonetic;
    if (Array.isArray(body.meanings)) update.meanings = body.meanings.slice(0,3);
    if (Array.isArray(body.synonyms)) update.synonyms = body.synonyms.slice(0,10);
    if (Array.isArray(body.antonyms)) update.antonyms = body.antonyms.slice(0,10);
    if (typeof body.level === 'string') update.level = body.level;
    if (typeof body.difficulty === 'string') update.difficulty = body.difficulty;
    if (Array.isArray(body.tags)) update.tags = body.tags.slice(0,10);
    if (typeof body.isActive === 'boolean') update.isActive = body.isActive;

    const doc = await Vocabulary.findByIdAndUpdate(id, update, { new: true });
    if (!doc) return res.status(404).json({ success: false, message: 'Vocabulary không tồn tại' });
    await ActivityLog.create({ actorId: (req as any).user?.id, action: 'vocab.update', targetType: 'Vocabulary', targetId: id, meta: update });
    res.json({ success: true, data: doc });
  } catch (e: any) {
    res.status(400).json({ success: false, message: e.message });
  }
});

// Delete vocabulary (admin)
router.delete('/vocabulary/:id', async (req, res) => {
  try {
    const id = req.params.id;
    const doc = await Vocabulary.findByIdAndDelete(id);
    if (!doc) return res.status(404).json({ success: false, message: 'Vocabulary không tồn tại' });
    try { if ((doc as any).topicId) await Topic.updateOne({ _id: (doc as any).topicId }, { $inc: { vocabularyCount: -1 } }); } catch {}
    await ActivityLog.create({ actorId: (req as any).user?.id, action: 'vocab.delete', targetType: 'Vocabulary', targetId: id });
    res.json({ success: true });
  } catch (e: any) {
    res.status(400).json({ success: false, message: e.message });
  }
});

// Stats: summary đơn giản
router.get('/stats/summary', async (_req, res) => {
  try {
    const [users, topics, quizzes, flashcards] = await Promise.all([
      User.estimatedDocumentCount(),
      Topic.estimatedDocumentCount(),
      Quiz.estimatedDocumentCount(),
      FlashcardSet.estimatedDocumentCount()
    ]);
    res.json({ success: true, data: { users, topics, quizzes, flashcards } });
  } catch (e: any) {
    res.status(500).json({ success: false, message: e.message });
  }
});

export default router;

// Timeseries stats: users and quizzes per day
router.get('/logs', async (req, res) => {
  try {
    const page = Math.max(parseInt(String(req.query.page || '1')), 1);
    const limit = Math.min(Math.max(parseInt(String(req.query.limit || '20')), 1), 200);
    const [items, total] = await Promise.all([
      ActivityLog.find({}).sort({ createdAt: -1 }).skip((page-1)*limit).limit(limit).lean(),
      ActivityLog.countDocuments({})
    ]);
    res.json({ success: true, data: { items, total, page, limit } });
  } catch (e: any) {
    res.status(500).json({ success: false, message: e.message });
  }
});

router.get('/stats/timeseries', async (req, res) => {
  try {
    const days = Math.min(Math.max(parseInt(String(req.query.days || '14')), 1), 90);
    const since = new Date();
    since.setDate(since.getDate() - days + 1);

    const fmt = { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } } as any;

    const [usersByDay, quizzesByDay] = await Promise.all([
      User.aggregate([
        { $match: { createdAt: { $gte: since } } },
        { $group: { _id: fmt, count: { $sum: 1 } } },
        { $sort: { _id: 1 } }
      ]),
      Quiz.aggregate([
        { $match: { createdAt: { $gte: since } } },
        { $group: { _id: fmt, count: { $sum: 1 } } },
        { $sort: { _id: 1 } }
      ])
    ]);

    res.json({ success: true, data: { usersByDay, quizzesByDay } });
  } catch (e: any) {
    res.status(500).json({ success: false, message: e.message });
  }
});

// Export timeseries CSV
router.get('/stats/timeseries/export', async (req, res) => {
  try {
    const days = Math.min(Math.max(parseInt(String(req.query.days || '14')), 1), 90);
    const since = new Date();
    since.setDate(since.getDate() - days + 1);
    const fmt = { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } } as any;
    const [usersByDay, quizzesByDay] = await Promise.all([
      User.aggregate([{ $match: { createdAt: { $gte: since } } },{ $group: { _id: fmt, count: { $sum: 1 } } },{ $sort: { _id: 1 } }]),
      Quiz.aggregate([{ $match: { createdAt: { $gte: since } } },{ $group: { _id: fmt, count: { $sum: 1 } } },{ $sort: { _id: 1 } }])
    ]);
    const dates = Array.from(new Set([...(usersByDay||[]).map((d:any)=>d._id), ...(quizzesByDay||[]).map((d:any)=>d._id)])).sort();
    const header = 'date,users,quizzes\n';
    const rows = dates.map(d => {
      const u = usersByDay.find((x:any)=>x._id===d)?.count || 0;
      const q = quizzesByDay.find((x:any)=>x._id===d)?.count || 0;
      return `${d},${u},${q}`;
    }).join('\n');
    const csv = header + rows;
    res.header('Content-Type', 'text/csv');
    res.attachment('timeseries.csv');
    res.send(csv);
  } catch (e: any) {
    res.status(500).json({ success: false, message: e.message });
  }
});

// Export vocabulary of a topic as CSV
router.get('/topics/:id/vocabs/export', async (req, res) => {
  try {
    const topicId = req.params.id;
    const items = await Vocabulary.find({ topicId }).sort({ word: 1 }).lean();
    const header = 'word,phonetic,level,difficulty,definition,definition_vi,example,example_vi\n';
    const rows = items.map((v: any) => {
      const m = (v.meanings || [])[0] || {};
      const cols = [
        v.word || '',
        v.phonetic || '',
        v.level || '',
        v.difficulty || '',
        m.definition || '',
        (m.vi?.definition) || '',
        m.example || '',
        (m.vi?.example) || ''
      ].map(x => '"' + String(x).replace(/"/g, '""') + '"');
      return cols.join(',');
    }).join('\n');
    const csv = header + rows;
    res.header('Content-Type', 'text/csv');
    res.attachment('topic_vocab.csv');
    res.send(csv);
  } catch (e: any) {
    res.status(500).json({ success: false, message: e.message });
  }
});

// ========================= Advanced Stats =========================
// Per-user stats (pronunciation attempts, avg accuracy, excellent, quizzes, flashcards, dictionary lookups)
router.get('/stats/users', async (req, res) => {
  try {
    const page = Math.max(parseInt(String(req.query.page || '1')), 1);
    const limit = Math.min(Math.max(parseInt(String(req.query.limit || '20')), 1), 100);
    const search = String(req.query.search || '').trim();

    const matchUser: any = {};
    if (search) {
      matchUser.$or = [
        { email: { $regex: search, $options: 'i' } },
        { name: { $regex: search, $options: 'i' } },
      ];
    }

    // Pull users page first
    const [users, total] = await Promise.all([
      User.find(matchUser).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
      User.countDocuments(matchUser),
    ]);

    const userIds = users.map(u => (u as any)._id);

    // Aggregations guarded in try/catch in case collections are empty
    const [pronAgg, quizAgg, flashAgg, dictAgg] = await Promise.all([
      // Pronunciation per user
      (async () => {
        try {
          const { PronunciationScore } = await import('../models/PronunciationScore');
          return PronunciationScore.aggregate([
            { $match: { userId: { $in: userIds } } },
            { $group: { _id: '$userId', attempts: { $sum: '$attempts' }, avgAccuracy: { $avg: '$accuracy' }, excellent: { $sum: { $cond: [{ $eq: ['$overallRating', 'excellent'] }, 1, 0] } } } }
          ]);
        } catch { return []; }
      })(),
      // Quizzes per user
      (async () => {
        try {
          return Quiz.aggregate([
            { $match: { userId: { $in: userIds } } },
            { $group: { _id: '$userId', count: { $sum: 1 } } }
          ]);
        } catch { return []; }
      })(),
      // Flashcard sets per user
      (async () => {
        try {
          return FlashcardSet.aggregate([
            { $match: { userId: { $in: userIds } } },
            { $group: { _id: '$userId', count: { $sum: 1 } } }
          ]);
        } catch { return []; }
      })(),
      // Dictionary lookups per user
      (async () => {
        try {
          const { DictionaryHistory } = await import('../models/DictionaryHistory');
          return DictionaryHistory.aggregate([
            { $match: { userId: { $in: userIds } } },
            { $group: { _id: '$userId', count: { $sum: 1 } } }
          ]);
        } catch { return []; }
      })(),
    ]);

    const mapAgg = (arr: any[], field: string) => Object.fromEntries(arr.map((r: any) => [String(r._id), r[field]]));
    const pronAttemptsMap = mapAgg(pronAgg, 'attempts');
    const pronAvgAccMap = mapAgg(pronAgg, 'avgAccuracy');
    const pronExcellentMap = mapAgg(pronAgg, 'excellent');
    const quizCountMap = mapAgg(quizAgg, 'count');
    const flashCountMap = mapAgg(flashAgg, 'count');
    const dictCountMap = mapAgg(dictAgg, 'count');

    const items = users.map(u => {
      const id = String((u as any)._id);
      return {
        _id: id,
        email: (u as any).email,
        name: (u as any).name,
        role: (u as any).role,
        totalPronunciationAttempts: pronAttemptsMap[id] || 0,
        avgPronunciationAccuracy: Number(pronAvgAccMap[id] || 0),
        excellentPronunciations: pronExcellentMap[id] || 0,
        quizzes: quizCountMap[id] || 0,
        flashcardSets: flashCountMap[id] || 0,
        dictionaryLookups: dictCountMap[id] || 0,
      };
    });

    res.json({ success: true, data: { items, total, page, limit } });
  } catch (e: any) {
    res.status(500).json({ success: false, message: e.message });
  }
});

// ========================= User Self Stats (30 days) =========================
router.get('/stats/user/self', async (req, res) => {
  try {
    const userId = String((req as any).user?.id || '').trim();
    if (!userId) return res.status(401).json({ success: false, message: 'Chưa đăng nhập' });
    const days = Math.min(Math.max(parseInt(String(req.query.days || '30')), 1), 30);
    const since = new Date();
    since.setDate(since.getDate() - days + 1);
    const todayStart = new Date();
    todayStart.setHours(0,0,0,0);

    const { TextUpload } = await import('../models/TextUpload');
    const { PronunciationScore } = await import('../models/PronunciationScore');

    const [dictToday, pronToday, quizToday, pron30, quiz30] = await Promise.all([
      // Words learned today from dictionary history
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
      // Pronunciation attempts today
      PronunciationScore.aggregate([
        { $match: { userId: new mongoose.Types.ObjectId(userId), createdAt: { $gte: todayStart } } },
        { $group: { _id: null, total: { $sum: '$attempts' } } }
      ]).then(r => r?.[0]?.total || 0).catch(()=>0),
      // Quizzes completed today
      Quiz.countDocuments({ userId, status: 'completed', createdAt: { $gte: todayStart } }).catch(()=>0),
      // Pronunciation attempts last 30 days
      PronunciationScore.aggregate([
        { $match: { userId: new mongoose.Types.ObjectId(userId), createdAt: { $gte: since } } },
        { $group: { _id: null, total: { $sum: '$attempts' } } }
      ]).then(r => r?.[0]?.total || 0).catch(()=>0),
      // Quizzes completed last 30 days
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

// Category stats: topics vocabulary count, levels distribution, difficulties distribution
router.get('/stats/categories', async (_req, res) => {
  try {
    const [topics, levels, difficulties] = await Promise.all([
      Vocabulary.aggregate([
        { $match: {} },
        { $group: { _id: '$topicId', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 50 },
      ]),
      Vocabulary.aggregate([
        { $match: {} },
        { $group: { _id: '$level', count: { $sum: 1 } } },
        { $sort: { _id: 1 } },
      ]),
      Vocabulary.aggregate([
        { $match: {} },
        { $group: { _id: '$difficulty', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
    ]);

    // Enrich topic names
    const topicIds = topics.map((t: any) => t._id).filter(Boolean);
    const topicDocs = await Topic.find({ _id: { $in: topicIds } }).select({ name: 1, nameVi: 1 }).lean();
    const topicMap = Object.fromEntries(topicDocs.map((t: any) => [String(t._id), { name: t.name, nameVi: t.nameVi }]));

    res.json({ success: true, data: {
      topics: topics.map((t: any) => ({ topicId: t._id, name: topicMap[String(t._id)]?.name || '', nameVi: topicMap[String(t._id)]?.nameVi || '', count: t.count })),
      levels: levels.map((l: any) => ({ level: l._id || 'unknown', count: l.count })),
      difficulties: difficulties.map((d: any) => ({ difficulty: d._id || 'unknown', count: d.count })),
    } });
  } catch (e: any) {
    res.status(500).json({ success: false, message: e.message });
  }
});

// Analysis timeseries (TextUpload)
router.get('/stats/analysis/timeseries', async (req, res) => {
  try {
    const days = Math.min(Math.max(parseInt(String(req.query.days || '14')), 1), 90);
    const since = new Date();
    since.setDate(since.getDate() - days + 1);
    const fmt = { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } } as any;
    const { TextUpload } = await import('../models/TextUpload');
    const byDay = await TextUpload.aggregate([
      { $match: { createdAt: { $gte: since } } },
      { $group: { _id: fmt, count: { $sum: 1 }, completed: { $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] } } } },
      { $sort: { _id: 1 } }
    ]);
    res.json({ success: true, data: { byDay } });
  } catch (e: any) {
    res.status(500).json({ success: false, message: e.message });
  }
});

// Quiz summary (totals and by difficulty) and timeseries
router.get('/stats/quiz/summary', async (req, res) => {
  try {
    const days = Math.min(Math.max(parseInt(String(req.query.days || '14')), 1), 180);
    const since = new Date();
    since.setDate(since.getDate() - days + 1);
    const fmt = { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } } as any;
    const userId = String(req.query.userId || '').trim();
    const quizSince: any = { createdAt: { $gte: since } };
    if (userId) quizSince.userId = userId;

    const [totals, byDifficulty, timeseries] = await Promise.all([
      Quiz.aggregate([
        { $match: quizSince },
        { $group: { _id: null, total: { $sum: 1 }, completed: { $sum: { $cond: [{ $eq: ['$status','completed'] }, 1, 0] } }, avgScore: { $avg: { $multiply: [{ $cond: [{ $gt: ['$maxScore', 0] }, { $divide: ['$totalScore', '$maxScore'] }, 0] }, 100] } } } }
      ]),
      Quiz.aggregate([
        { $match: quizSince },
        { $group: { _id: '$difficulty', count: { $sum: 1 } } },
        { $sort: { _id: 1 } }
      ]),
      Quiz.aggregate([
        { $match: quizSince },
        { $group: { _id: fmt, count: { $sum: 1 }, completed: { $sum: { $cond: [{ $eq: ['$status','completed'] }, 1, 0] } }, avgScore: { $avg: { $multiply: [{ $cond: [{ $gt: ['$maxScore', 0] }, { $divide: ['$totalScore', '$maxScore'] }, 0] }, 100] } } } },
        { $sort: { _id: 1 } }
      ])
    ]);

    const t = totals?.[0] || { total: 0, completed: 0, avgScore: 0 };
    res.json({ success: true, data: { totals: t, byDifficulty, timeseries } });
  } catch (e: any) {
    res.status(500).json({ success: false, message: e.message });
  }
});

// Quiz top users within time window
router.get('/stats/quiz/top-users', async (req, res) => {
  try {
    const days = Math.min(Math.max(parseInt(String(req.query.days || '14')), 1), 180);
    const limit = Math.min(Math.max(parseInt(String(req.query.limit || '10')), 1), 50);
    const since = new Date();
    since.setDate(since.getDate() - days + 1);
    const quizSince = { createdAt: { $gte: since } } as any;

    const top = await Quiz.aggregate([
      { $match: quizSince },
      { $group: { _id: '$userId', quizzes: { $sum: 1 }, completed: { $sum: { $cond: [{ $eq: ['$status','completed'] }, 1, 0] } }, avgScore: { $avg: { $multiply: [{ $cond: [{ $gt: ['$maxScore', 0] }, { $divide: ['$totalScore', '$maxScore'] }, 0] }, 100] } } } },
      { $sort: { quizzes: -1 } },
      { $limit: limit }
    ]);

    const userIds = top.map((t: any) => t._id).filter(Boolean);
    const users = await User.find({ _id: { $in: userIds } }).select({ email: 1, name: 1 }).lean();
    const userMap = Object.fromEntries(users.map((u: any) => [String(u._id), { email: u.email, name: u.name }]));
    const items = top.map((t: any) => ({ userId: t._id, email: userMap[String(t._id)]?.email || '', name: userMap[String(t._id)]?.name || '', quizzes: t.quizzes, completed: t.completed, avgScore: t.avgScore || 0 }));
    res.json({ success: true, data: { items, days } });
  } catch (e: any) {
    res.status(500).json({ success: false, message: e.message });
  }
});

