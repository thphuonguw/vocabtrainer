import { Router } from "express";
import { 
  translateText, 
  translateBatch, 
  analyzeVocabulary, 
  checkAPIStatus, 
  translateTextDeepL 
} from "../controller/translationController";
import { authenticate } from "../middleware/auth";
import { translateWithArgos } from "../config/argos";

const router = Router();

// Tạm thời bỏ authentication để dễ test
// router.use(authenticate);

// Dịch văn bản đơn lẻ
router.post("/gemini", translateText);

// Dịch bằng DeepL (fallback Groq/Gemini)
router.post("/deepl", translateTextDeepL);

// Dịch batch nhiều văn bản
router.post("/gemini/batch", translateBatch);

// Phân tích từ vựng
router.post("/gemini/analyze", analyzeVocabulary);

// Kiểm tra trạng thái API
router.get("/gemini/status", checkAPIStatus);

// Argos offline endpoint for testing
router.post("/argos", async (req, res) => {
  try {
    const { text, from = "en", to = "vi" } = req.body || {};
    if (!text || typeof text !== "string" || !text.trim()) {
      res.status(400).json({ success: false, message: "Văn bản trống" });
      return;
    }
    const out = await translateWithArgos(text.trim(), String(from), String(to));
    res.json({ success: true, data: { translatedText: out } });
  } catch (e: any) {
    res.status(500).json({ success: false, message: e?.message || "Argos error" });
  }
});

export default router;

