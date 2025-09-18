import { Router } from "express";
import { authenticate } from "../middleware/auth";
import { FlashcardSet } from "../models/Flashcard";
import axios from "axios";
import { extractFromDictionaryApi } from "../controller/vocabularyController";
const { enrichFlashcardData } = require("../config/groq");

const router = Router();
router.use(authenticate);

// Create set
router.post("/", async (req, res) => {
  try {
    const user = (req as any).user;
    const { name, cards } = req.body || {};
    if (!name) {
      res.status(400).json({ success: false, message: "Thiếu tên bộ" });
      return;
    }
    const initialCards = Array.isArray(cards) ? cards : [];
    const doc = await FlashcardSet.create({ userId: user.id, name, cards: initialCards });
    res.json({ success: true, data: doc });
  } catch (e: any) {
    res.status(500).json({ success: false, message: e.message || "Create error" });
  }
});

// List sets (brief)
router.get("/", async (req, res) => {
  try {
    const user = (req as any).user;
    const list = await FlashcardSet.find({ userId: user.id }).sort({ createdAt: -1 }).select("name createdAt cards._id cards.front.word");
    res.json({ success: true, data: list });
  } catch (e: any) { res.status(500).json({ success: false, message: e.message }); }
});

// Add a new card to an existing set
router.post("/:id/cards", async (req, res) => {
  try {
    const user = (req as any).user;
    const setId = req.params.id;
    const { card } = req.body as { card?: any };
    if (!card || !card.front || !card.back || !card.front.word || !card.back.meaning) {
      res.status(400).json({ success: false, message: "Thiếu dữ liệu thẻ hợp lệ" });
      return;
    }
    const set = await FlashcardSet.findOne({ _id: setId, userId: user.id });
    if (!set) { res.status(404).json({ success: false, message: "Không tìm thấy bộ" }); return; }
    set.cards.push(card);
    await set.save();
    res.json({ success: true, data: set });
  } catch (e: any) {
    res.status(500).json({ success: false, message: e.message || "Add card error" });
  }
});

// Update SRS of a card
router.post("/:id/srs", async (req, res) => {
  try {
    const user = (req as any).user;
    const { cardIndex, rating } = req.body as { cardIndex: number; rating: "again"|"hard"|"good"|"easy" };
    const set = await FlashcardSet.findOne({ _id: req.params.id, userId: user.id });
    if (!set) { res.status(404).json({ success: false, message: "Không tìm thấy" }); return; }
    const card = set.cards[cardIndex];
    if (!card) { res.status(400).json({ success: false, message: "Sai chỉ số thẻ" }); return; }
    // Simple SM-2 like update
    const now = new Date();
    const srs = card.srs || { ease: 2.5, interval: 0, repetition: 0, dueDate: now } as any;
    const q = rating === "again" ? 1 : rating === "hard" ? 3 : rating === "good" ? 4 : 5;
    let ease = srs.ease + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02));
    if (ease < 1.3) ease = 1.3;
    let repetition = q < 3 ? 0 : srs.repetition + 1;
    let interval = 0;
    if (repetition <= 1) interval = 1;
    else if (repetition === 2) interval = 6;
    else interval = Math.round(srs.interval * ease);
    const dueDate = new Date(now.getTime() + interval * 24 * 60 * 60 * 1000);
    card.srs = { ease, interval, repetition, dueDate } as any;
    await set.save();
    res.json({ success: true, data: card.srs });
  } catch (e: any) { res.status(500).json({ success: false, message: e.message }); }
});

// Lookup helper: meaning/pronunciation/example using Groq AI
router.get("/lookup", async (req, res) => {
  try {
    console.log(`🔍 [FLASHCARD] Lookup request received:`, req.query);
    const { word } = req.query as { word?: string };
    if (!word || !/^[a-zA-Z\-']{2,}$/.test(word)) {
      console.log(`❌ [FLASHCARD] Invalid word: "${word}"`);
      res.status(400).json({ success: false, message: "Từ không hợp lệ" });
      return;
    }

    console.log(`🔍 [FLASHCARD] Looking up word with Groq AI: "${word}"`);
    
    // Sử dụng Groq AI để tạo flashcard data
    let aiData = null;
    try {
      console.log(`🤖 [FLASHCARD] Getting data from Groq AI for: "${word}"`);
      const words = [word.toLowerCase()];
      aiData = await enrichFlashcardData(words);
      
      if (aiData && aiData.length > 0) {
        aiData = aiData[0]; // Lấy từ đầu tiên
        console.log(`✅ [FLASHCARD] Groq AI data received:`, {
          word: aiData?.word,
          hasMeaning: !!aiData?.meaning,
          hasPronunciation: !!aiData?.pronunciation,
          hasDefinition: !!aiData?.definition
        });
      }
    } catch (error: any) {
      console.error(`❌ [FLASHCARD] Groq AI failed:`, error.message);
      console.error(`❌ [FLASHCARD] Full error:`, error);
    }

    // Fallback nếu Groq AI thất bại
    if (!aiData) {
      console.log(`⚠️ [FLASHCARD] Groq AI failed, using fallback for: "${word}"`);
      aiData = {
        word: word.toLowerCase(),
        pronunciation: "",
        meaning: `Nghĩa của từ "${word}"`,
        definition: `Danh từ ${word.toLowerCase()}`,
        example: `This is a ${word.toLowerCase()}.`,
        partOfSpeech: "noun",
        level: "A1"
      };
    }

    // Wikimedia image (no key)
    let imageUrl = "";
    try {
      const r = await axios.get(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(word)}`);
      imageUrl = r.data?.thumbnail?.source || "";
    } catch {}

    const result = {
      word: aiData?.word || word.toLowerCase(),
      pronunciation: aiData?.pronunciation || "",
      level: aiData?.level || "A1",
      meaning: aiData?.meaning || `Nghĩa của từ "${word}"`,
      definition: aiData?.definition || `Danh từ ${word.toLowerCase()}`,
      example: aiData?.example || "",
      partOfSpeech: aiData?.partOfSpeech || "noun",
      imageUrl
    };

    console.log(`✅ [FLASHCARD] Lookup result for "${word}":`, {
      pronunciation: result.pronunciation,
      level: result.level,
      meaning: result.meaning.substring(0, 30) + "...",
      definition: result.definition.substring(0, 30) + "...",
      hasExample: !!result.example,
      partOfSpeech: result.partOfSpeech
    });

    res.json({ success: true, data: result });
  } catch (e: any) {
    console.error(`❌ [FLASHCARD] Lookup error for "${req.query.word}":`, e.message);
    console.error(`❌ [FLASHCARD] Full error:`, e);
    res.status(500).json({ success: false, message: e.message || 'Lookup error' });
  }
});

// Get one set
router.get("/:id", async (req, res) => {
  try {
    const user = (req as any).user;
    const doc = await FlashcardSet.findOne({ _id: req.params.id, userId: user.id });
    if (!doc) { res.status(404).json({ success: false, message: "Không tìm thấy" }); return; }
    res.json({ success: true, data: doc });
  } catch (e: any) { res.status(500).json({ success: false, message: e.message }); }
});

// Delete a flashcard set
router.delete('/:id', async (req, res) => {
  try {
    const user = (req as any).user;
    const setId = req.params.id;
    const del = await FlashcardSet.deleteOne({ _id: setId, userId: user.id });
    if (del.deletedCount === 0) {
      res.status(404).json({ success: false, message: 'Không tìm thấy' });
      return;
    }
    res.json({ success: true, message: 'Đã xóa bộ flashcard', data: { id: setId } });
  } catch (e: any) {
    res.status(500).json({ success: false, message: e.message || 'Delete error' });
  }
});

export default router;
