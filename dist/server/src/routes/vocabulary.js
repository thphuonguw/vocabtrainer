"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const auth_1 = require("../middleware/auth");
const vocabularyController_1 = require("../controller/vocabularyController");
const googleTts_1 = require("../config/googleTts");
const router = express_1.default.Router();
router.use(auth_1.authenticate);
router.post('/extract', vocabularyController_1.extractVocabularyFromText);
router.get('/list', vocabularyController_1.getUserVocabularies);
router.post('/save/:vocabularyId', vocabularyController_1.saveVocabulary);
router.delete('/remove/:vocabularyId', vocabularyController_1.removeVocabulary);
// TTS endpoint: trả về audio base64 (MP3) phát âm từ
router.get('/tts', (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { word } = req.query;
        if (!word) {
            res.status(400).json({ success: false, message: 'Thiếu tham số word' });
            return;
        }
        const audioContent = yield (0, googleTts_1.synthesizeWithGoogleTts)(word, { languageCode: 'en-US' }, 'MP3');
        res.json({ success: true, data: { audioContent } });
    }
    catch (e) {
        res.status(500).json({ success: false, message: e.message || 'TTS error' });
    }
}));
exports.default = router;
