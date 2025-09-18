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
exports.translateWithGoogle = void 0;
const axios_1 = __importDefault(require("axios"));
// Dịch bằng Google Translate API v2 REST
// Yêu cầu: đặt GOOGLE_TRANSLATE_API_KEY trong .env
const GOOGLE_TRANSLATE_API_KEY = process.env.GOOGLE_TRANSLATE_API_KEY || "";
const translateWithGoogle = (text_1, ...args_1) => __awaiter(void 0, [text_1, ...args_1], void 0, function* (text, source = "en", target = "vi") {
    var _a, _b, _c, _d;
    if (!GOOGLE_TRANSLATE_API_KEY) {
        throw new Error("Thiếu GOOGLE_TRANSLATE_API_KEY trong môi trường");
    }
    const url = `https://translation.googleapis.com/language/translate/v2?key=${GOOGLE_TRANSLATE_API_KEY}`;
    const resp = yield axios_1.default.post(url, { q: text, source, target, format: "text" }, { timeout: 12000, headers: { "Content-Type": "application/json" } });
    const tr = ((_d = (_c = (_b = (_a = resp.data) === null || _a === void 0 ? void 0 : _a.data) === null || _b === void 0 ? void 0 : _b.translations) === null || _c === void 0 ? void 0 : _c[0]) === null || _d === void 0 ? void 0 : _d.translatedText) || "";
    return (tr || "").trim();
});
exports.translateWithGoogle = translateWithGoogle;
exports.default = exports.translateWithGoogle;
