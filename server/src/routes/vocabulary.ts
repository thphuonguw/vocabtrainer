import express from "express";
import { authenticate } from "../middleware/auth";
import { 
  extractVocabularyFromText, 
  getUserVocabularies, 
  saveVocabulary, 
  removeVocabulary, 
  addVocabularyQuick,
  getCacheStats,
  clearCache
} from "../controller/vocabularyController";
import { synthesizeWithGoogleTts } from "../config/googleTts";

const router = express.Router();

router.use(authenticate);

router.post('/extract', extractVocabularyFromText);
router.get('/list', getUserVocabularies);
router.get('/', getUserVocabularies); // Alias for compatibility
router.post('/save/:vocabularyId', saveVocabulary);
router.delete('/remove/:vocabularyId', removeVocabulary);
router.post('/quick-add', addVocabularyQuick);

// Cache management endpoints
router.get('/cache-stats', getCacheStats);
router.delete('/cache', clearCache);

// TTS endpoint: trả về audio base64 (MP3) phát âm từ
router.get('/tts', async (req, res) => {
  try {
    const { word } = req.query as { word?: string };
    if (!word) {
      res.status(400).json({ success: false, message: 'Thiếu tham số word' });
      return;
    }
    const audioContent = await synthesizeWithGoogleTts(word, { languageCode: 'en-US' }, 'MP3');
    res.json({ success: true, data: { audioContent } });
  } catch (e: any) {
    res.status(500).json({ success: false, message: e.message || 'TTS error' });
  }
});

export default router;


