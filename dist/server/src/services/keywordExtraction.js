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
exports.filterKeywordsByCEFR = exports.extractKeywordsHybrid = exports.extractKeywordsWithYAKE = exports.extractKeywordsWithRAKE = void 0;
const rake_js_1 = __importDefault(require("rake-js"));
const yake_1 = __importDefault(require("yake"));
// RAKE Algorithm implementation
const extractKeywordsWithRAKE = (text, maxKeywords = 20) => {
    const startTime = Date.now();
    try {
        // Clean text
        const cleanText = text
            .toLowerCase()
            .replace(/[^\w\s]/g, ' ')
            .replace(/\s+/g, ' ')
            .trim();
        // Extract keywords using RAKE
        const rake = new rake_js_1.default();
        const keywords = rake.extract(cleanText, maxKeywords);
        const result = keywords.map((item, index) => ({
            keyword: item.keyword,
            score: item.score,
            frequency: item.frequency || 1,
            position: index + 1
        }));
        const processingTime = Date.now() - startTime;
        return {
            keywords: result,
            totalKeywords: result.length,
            processingTime
        };
    }
    catch (error) {
        console.error('RAKE extraction error:', error);
        return {
            keywords: [],
            totalKeywords: 0,
            processingTime: Date.now() - startTime
        };
    }
};
exports.extractKeywordsWithRAKE = extractKeywordsWithRAKE;
// YAKE Algorithm implementation
const extractKeywordsWithYAKE = (text_1, ...args_1) => __awaiter(void 0, [text_1, ...args_1], void 0, function* (text, maxKeywords = 20) {
    const startTime = Date.now();
    try {
        // Clean text
        const cleanText = text
            .toLowerCase()
            .replace(/[^\w\s]/g, ' ')
            .replace(/\s+/g, ' ')
            .trim();
        // Extract keywords using YAKE
        const yakeInstance = new yake_1.default();
        const keywords = yield yakeInstance.extract(cleanText, maxKeywords);
        const result = keywords.map((item, index) => ({
            keyword: item.keyword,
            score: item.score || 0,
            frequency: item.frequency || 1,
            position: index + 1
        }));
        const processingTime = Date.now() - startTime;
        return {
            keywords: result,
            totalKeywords: result.length,
            processingTime
        };
    }
    catch (error) {
        console.error('YAKE extraction error:', error);
        return {
            keywords: [],
            totalKeywords: 0,
            processingTime: Date.now() - startTime
        };
    }
});
exports.extractKeywordsWithYAKE = extractKeywordsWithYAKE;
// Hybrid approach: combine both algorithms
const extractKeywordsHybrid = (text_1, ...args_1) => __awaiter(void 0, [text_1, ...args_1], void 0, function* (text, maxKeywords = 20) {
    const startTime = Date.now();
    try {
        // Extract with both algorithms
        const rakeResult = (0, exports.extractKeywordsWithRAKE)(text, maxKeywords);
        const yakeResult = yield (0, exports.extractKeywordsWithYAKE)(text, maxKeywords);
        // Combine and deduplicate keywords
        const keywordMap = new Map();
        // Add RAKE keywords
        rakeResult.keywords.forEach(keyword => {
            keywordMap.set(keyword.keyword.toLowerCase(), Object.assign(Object.assign({}, keyword), { score: keyword.score * 0.6 // RAKE weight
             }));
        });
        // Add YAKE keywords (merge if exists)
        yakeResult.keywords.forEach(keyword => {
            const existing = keywordMap.get(keyword.keyword.toLowerCase());
            if (existing) {
                // Merge scores
                existing.score = (existing.score + keyword.score * 0.4) / 2;
                existing.frequency = Math.max(existing.frequency, keyword.frequency);
            }
            else {
                keywordMap.set(keyword.keyword.toLowerCase(), Object.assign(Object.assign({}, keyword), { score: keyword.score * 0.4 // YAKE weight
                 }));
            }
        });
        // Sort by score and take top keywords
        const combinedKeywords = Array.from(keywordMap.values())
            .sort((a, b) => b.score - a.score)
            .slice(0, maxKeywords)
            .map((keyword, index) => (Object.assign(Object.assign({}, keyword), { position: index + 1 })));
        const processingTime = Date.now() - startTime;
        return {
            keywords: combinedKeywords,
            totalKeywords: combinedKeywords.length,
            processingTime
        };
    }
    catch (error) {
        console.error('Hybrid extraction error:', error);
        return {
            keywords: [],
            totalKeywords: 0,
            processingTime: Date.now() - startTime
        };
    }
});
exports.extractKeywordsHybrid = extractKeywordsHybrid;
// Filter keywords by CEFR level
const filterKeywordsByCEFR = (keywords, cefrLevel) => {
    const levelThresholds = {
        'A1': 4, // words <= 4 letters
        'A2': 5, // words <= 5 letters  
        'B1': 7, // words <= 7 letters
        'B2': 9, // words <= 9 letters
        'C1': 12, // words <= 12 letters
        'C2': 999 // all words
    };
    const threshold = levelThresholds[cefrLevel];
    return keywords.filter(keyword => keyword.keyword.length <= threshold);
};
exports.filterKeywordsByCEFR = filterKeywordsByCEFR;
