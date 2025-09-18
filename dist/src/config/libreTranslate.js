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
exports.detectLanguage = exports.translateWithLibreTranslate = void 0;
const axios_1 = __importDefault(require("axios"));
// LibreTranslate API configuration
const LIBRE_TRANSLATE_BASE_URL = process.env.LIBRE_TRANSLATE_URL || 'https://libretranslate.com';
const translateWithLibreTranslate = (text_1, ...args_1) => __awaiter(void 0, [text_1, ...args_1], void 0, function* (text, targetLang = 'vi', sourceLang = 'en') {
    try {
        const response = yield axios_1.default.post(`${LIBRE_TRANSLATE_BASE_URL}/translate`, {
            q: text,
            source: sourceLang,
            target: targetLang,
            format: 'text'
        });
        if (response.data && response.data.translatedText) {
            return response.data.translatedText;
        }
        throw new Error('Invalid response from LibreTranslate');
    }
    catch (error) {
        console.error('LibreTranslate error:', error.message);
        // Fallback: return original text if translation fails
        return text;
    }
});
exports.translateWithLibreTranslate = translateWithLibreTranslate;
const detectLanguage = (text) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const response = yield axios_1.default.post(`${LIBRE_TRANSLATE_BASE_URL}/detect`, {
            q: text
        });
        if (response.data && response.data[0] && response.data[0].language) {
            return response.data[0].language;
        }
        return 'en'; // Default to English
    }
    catch (error) {
        console.error('Language detection error:', error.message);
        return 'en';
    }
});
exports.detectLanguage = detectLanguage;
