import { Request, Response } from 'express';
import { SavedWord } from '../models/SavedWord';
import { Types } from 'mongoose';

// Lấy userId từ token middleware đã gắn vào req.user (đã tồn tại trong dự án)
type AuthedRequest = Request & { user?: { id: string } };

export const addSavedWord = async (req: AuthedRequest, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) return res.status(401).json({ success: false, message: 'Unauthorized' });

    const { word, phonetic, audioUrl, meanings, source, difficulty, notes, tags } = req.body;
    if (!word || !meanings || !Array.isArray(meanings) || meanings.length === 0) {
      return res.status(400).json({ success: false, message: 'Thiếu dữ liệu bắt buộc' });
    }

    const doc = await SavedWord.findOneAndUpdate(
      { userId: new Types.ObjectId(userId), word },
      { $set: { phonetic, audioUrl, meanings, source, difficulty, notes, tags } },
      { new: true, upsert: true }
    );

    return res.json({ success: true, data: doc });
  } catch (err) {
    console.error('addSavedWord error', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

export const listSavedWords = async (req: AuthedRequest, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) return res.status(401).json({ success: false, message: 'Unauthorized' });

    const { q, sort = 'createdAt', order = 'desc', limit = 50, page = 1 } = req.query as Record<string, string>;
    const filter: any = { userId: new Types.ObjectId(userId) };
    if (q) {
      filter.$or = [
        { word: { $regex: q, $options: 'i' } },
        { tags: { $regex: q, $options: 'i' } },
        { notes: { $regex: q, $options: 'i' } }
      ];
    }

    const sortObj: any = { [sort]: order === 'asc' ? 1 : -1 };
    const skip = (Number(page) - 1) * Number(limit);

    const [items, total] = await Promise.all([
      SavedWord.find(filter).sort(sortObj).skip(skip).limit(Number(limit)),
      SavedWord.countDocuments(filter)
    ]);

    return res.json({ success: true, data: { items, total, page: Number(page), limit: Number(limit) } });
  } catch (err) {
    console.error('listSavedWords error', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

export const deleteSavedWord = async (req: AuthedRequest, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) return res.status(401).json({ success: false, message: 'Unauthorized' });
    const { id } = req.params;
    await SavedWord.deleteOne({ _id: new Types.ObjectId(id), userId: new Types.ObjectId(userId) });
    return res.json({ success: true });
  } catch (err) {
    console.error('deleteSavedWord error', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};

export const updateSavedWord = async (req: AuthedRequest, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) return res.status(401).json({ success: false, message: 'Unauthorized' });
    const { id } = req.params;
    const { notes, tags, difficulty } = req.body;
    const doc = await SavedWord.findOneAndUpdate(
      { _id: new Types.ObjectId(id), userId: new Types.ObjectId(userId) },
      { $set: { notes, tags, difficulty } },
      { new: true }
    );
    return res.json({ success: true, data: doc });
  } catch (err) {
    console.error('updateSavedWord error', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
};






