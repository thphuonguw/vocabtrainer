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
exports.analyzeKeywords = exports.getUserTextUploads = exports.uploadTextFile = exports.submitTextContent = exports.upload = void 0;
const multer_1 = __importDefault(require("multer"));
const TextUpload_1 = require("../models/TextUpload");
const keywordExtraction_1 = require("../services/keywordExtraction");
const libreTranslate_1 = require("../config/libreTranslate");
// Multer dùng memory storage để tránh lỗi quyền file trên Windows
exports.upload = (0, multer_1.default)({
    storage: multer_1.default.memoryStorage(),
    limits: { fileSize: 1 * 1024 * 1024 }, // 1MB
});
const submitTextContent = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        console.log('=== submitTextContent called ===');
        console.log('Headers:', req.headers);
        console.log('Body:', req.body);
        const { content } = req.body;
        const user = req.user;
        console.log('User from req:', user);
        if (!user) {
            console.log('No user found in request');
            res.status(401).json({ success: false, message: "Chưa đăng nhập" });
            return;
        }
        if (!content || typeof content !== "string" || content.trim().length === 0) {
            console.log('Invalid content:', content);
            res.status(400).json({ success: false, message: "Vui lòng nhập nội dung" });
            return;
        }
        if (content.length > 10000) {
            console.log('Content too long:', content.length);
            res.status(400).json({ success: false, message: "Nội dung quá dài (<= 10,000 ký tự)" });
            return;
        }
        console.log('Creating TextUpload with userId:', user.id, 'firebaseUid:', user.uid);
        const textUpload = new TextUpload_1.TextUpload({
            userId: user.id,
            firebaseUid: user.uid,
            content: content,
            source: "textarea",
        });
        console.log('TextUpload object created, saving...');
        yield textUpload.save();
        console.log('TextUpload saved successfully with ID:', textUpload._id);
        // Trích xuất từ khóa từ nội dung
        let keywordAnalysis = null;
        try {
            keywordAnalysis = yield (0, keywordExtraction_1.extractKeywordsHybrid)(content, 15);
            // Dịch từ khóa sang tiếng Việt
            if (keywordAnalysis.keywords.length > 0) {
                for (const keyword of keywordAnalysis.keywords) {
                    try {
                        const translatedKeyword = yield (0, libreTranslate_1.translateWithLibreTranslate)(keyword.keyword, 'vi', 'en');
                        keyword.translatedKeyword = translatedKeyword;
                    }
                    catch (error) {
                        console.log(`Translation failed for keyword "${keyword.keyword}":`, error);
                        keyword.translatedKeyword = keyword.keyword;
                    }
                }
            }
        }
        catch (error) {
            console.log('Keyword extraction failed:', error);
        }
        res.json({
            success: true,
            message: "Đã lưu đoạn văn và trích xuất từ khóa",
            data: {
                id: textUpload._id,
                textUploadId: textUpload._id,
                contentLength: textUpload.content.length,
                status: textUpload.status,
                keywordAnalysis,
            },
        });
    }
    catch (e) {
        console.error("submitTextContent error:", e);
        console.error("Error stack:", e.stack);
        res.status(500).json({ success: false, message: e.message || "Lỗi server" });
    }
});
exports.submitTextContent = submitTextContent;
const uploadTextFile = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const user = req.user;
        if (!user) {
            res.status(401).json({ success: false, message: "Chưa đăng nhập" });
            return;
        }
        const file = req.file;
        if (!file) {
            res.status(400).json({ success: false, message: "Vui lòng tải file .txt" });
            return;
        }
        const fileName = file.originalname || "upload.txt";
        if (!fileName.toLowerCase().endsWith(".txt")) {
            res.status(400).json({ success: false, message: "Chỉ hỗ trợ file .txt" });
            return;
        }
        const content = file.buffer.toString("utf8");
        const textUpload = new TextUpload_1.TextUpload({
            userId: user.id,
            firebaseUid: user.uid,
            content: content,
            source: "file",
            fileName: fileName,
            fileSize: file.size,
        });
        yield textUpload.save();
        // Trích xuất từ khóa từ nội dung file
        let keywordAnalysis = null;
        try {
            keywordAnalysis = yield (0, keywordExtraction_1.extractKeywordsHybrid)(content, 15);
            // Dịch từ khóa sang tiếng Việt
            if (keywordAnalysis.keywords.length > 0) {
                for (const keyword of keywordAnalysis.keywords) {
                    try {
                        const translatedKeyword = yield (0, libreTranslate_1.translateWithLibreTranslate)(keyword.keyword, 'vi', 'en');
                        keyword.translatedKeyword = translatedKeyword;
                    }
                    catch (error) {
                        console.log(`Translation failed for keyword "${keyword.keyword}":`, error);
                        keyword.translatedKeyword = keyword.keyword;
                    }
                }
            }
        }
        catch (error) {
            console.log('Keyword extraction failed:', error);
        }
        res.json({
            success: true,
            message: "Đã tải file và trích xuất từ khóa",
            data: {
                id: textUpload._id,
                textUploadId: textUpload._id,
                contentLength: textUpload.content.length,
                status: textUpload.status,
                fileName: textUpload.fileName,
                fileSize: textUpload.fileSize,
                keywordAnalysis,
            },
        });
    }
    catch (e) {
        console.error("uploadTextFile error:", e);
        res.status(500).json({ success: false, message: e.message || "Lỗi server" });
    }
});
exports.uploadTextFile = uploadTextFile;
const getUserTextUploads = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const user = req.user;
        if (!user) {
            res.status(401).json({ success: false, message: "Chưa đăng nhập" });
            return;
        }
        const list = yield TextUpload_1.TextUpload.find({ userId: user.id })
            .sort({ createdAt: -1 })
            .limit(20);
        res.json({ success: true, data: list });
    }
    catch (e) {
        console.error("getUserTextUploads error:", e);
        res.status(500).json({ success: false, message: e.message || "Lỗi server" });
    }
});
exports.getUserTextUploads = getUserTextUploads;
// Endpoint mới: Phân tích từ khóa độc lập
const analyzeKeywords = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const user = req.user;
        if (!user) {
            res.status(401).json({ success: false, message: "Chưa đăng nhập" });
            return;
        }
        const { text, algorithm = 'hybrid', maxKeywords = 20, cefrLevel } = req.body;
        if (!text || typeof text !== "string" || text.trim().length === 0) {
            res.status(400).json({ success: false, message: "Vui lòng nhập nội dung để phân tích" });
            return;
        }
        if (text.length > 10000) {
            res.status(400).json({ success: false, message: "Nội dung quá dài (<= 10,000 ký tự)" });
            return;
        }
        let keywordAnalysis;
        // Chọn thuật toán trích xuất
        switch (algorithm) {
            case 'rake':
                keywordAnalysis = (0, keywordExtraction_1.extractKeywordsWithRAKE)(text, maxKeywords);
                break;
            case 'yake':
                keywordAnalysis = yield (0, keywordExtraction_1.extractKeywordsWithYAKE)(text, maxKeywords);
                break;
            case 'hybrid':
            default:
                keywordAnalysis = yield (0, keywordExtraction_1.extractKeywordsHybrid)(text, maxKeywords);
                break;
        }
        // Lọc theo CEFR level nếu được yêu cầu
        if (cefrLevel && ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'].includes(cefrLevel)) {
            keywordAnalysis.keywords = (0, keywordExtraction_1.filterKeywordsByCEFR)(keywordAnalysis.keywords, cefrLevel);
            keywordAnalysis.totalKeywords = keywordAnalysis.keywords.length;
        }
        // Dịch từ khóa sang tiếng Việt
        if (keywordAnalysis.keywords.length > 0) {
            for (const keyword of keywordAnalysis.keywords) {
                try {
                    const translatedKeyword = yield (0, libreTranslate_1.translateWithLibreTranslate)(keyword.keyword, 'vi', 'en');
                    keyword.translatedKeyword = translatedKeyword;
                }
                catch (error) {
                    console.log(`Translation failed for keyword "${keyword.keyword}":`, error);
                    keyword.translatedKeyword = keyword.keyword;
                }
            }
        }
        res.json({
            success: true,
            message: "Phân tích từ khóa thành công",
            data: {
                originalText: text,
                algorithm,
                cefrLevel,
                keywordAnalysis,
            },
        });
    }
    catch (e) {
        console.error("analyzeKeywords error:", e);
        res.status(500).json({ success: false, message: e.message || "Lỗi server" });
    }
});
exports.analyzeKeywords = analyzeKeywords;
