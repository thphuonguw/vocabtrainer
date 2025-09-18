"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const auth_1 = require("../middleware/auth");
const textAnalysisController_1 = require("../controller/textAnalysisController");
const router = express_1.default.Router();
router.use(auth_1.authenticate);
router.post('/submit', textAnalysisController_1.submitTextContent);
router.post('/upload', textAnalysisController_1.upload.single('textFile'), textAnalysisController_1.uploadTextFile);
router.get('/uploads', textAnalysisController_1.getUserTextUploads);
router.post('/analyze-keywords', textAnalysisController_1.analyzeKeywords);
exports.default = router;
