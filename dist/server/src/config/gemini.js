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
exports.generateWithGemini = void 0;
const axios_1 = __importDefault(require("axios"));
const GEMINI_API_KEY = process.env.GEMINI_API_KEY || "AIzaSyB_HK__xzUUyjIIDQnbu53W1cQRKvJLhG8";
const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-1.5-flash"; // model hợp lệ cho generateContent
const callGemini = (version, model, prompt) => __awaiter(void 0, void 0, void 0, function* () {
    const url = `https://generativelanguage.googleapis.com/${version}/models/${model}:generateContent?key=${GEMINI_API_KEY}`;
    return axios_1.default.post(url, {
        contents: [
            {
                role: "user",
                parts: [{ text: prompt }],
            },
        ],
    }, { timeout: 15000, headers: { "Content-Type": "application/json" } });
});
const generateWithGemini = (prompt) => __awaiter(void 0, void 0, void 0, function* () {
    var _a, _b, _c, _d, _e, _f, _g, _h;
    if (!GEMINI_API_KEY) {
        console.warn("GEMINI_API_KEY is not set. Falling back may occur.");
    }
    // Thử tuần tự các endpoint/model phổ biến để tránh lỗi 404
    const attempts = [
        ["v1beta", GEMINI_MODEL],
        ["v1", GEMINI_MODEL],
        ["v1beta", `${GEMINI_MODEL}-latest`],
        ["v1", `${GEMINI_MODEL}-latest`],
    ];
    for (const [version, model] of attempts) {
        try {
            const resp = yield callGemini(version, model, prompt);
            const candidates = (_a = resp.data) === null || _a === void 0 ? void 0 : _a.candidates;
            if (Array.isArray(candidates) && candidates.length > 0) {
                const parts = (_c = (_b = candidates[0]) === null || _b === void 0 ? void 0 : _b.content) === null || _c === void 0 ? void 0 : _c.parts;
                if (Array.isArray(parts) && parts.length > 0) {
                    const text = parts
                        .map((p) => p === null || p === void 0 ? void 0 : p.text)
                        .filter(Boolean)
                        .join("\n");
                    return (text || "").trim();
                }
                const textAlt = ((_e = (_d = candidates[0]) === null || _d === void 0 ? void 0 : _d.content) === null || _e === void 0 ? void 0 : _e.text) || ((_f = candidates[0]) === null || _f === void 0 ? void 0 : _f.output_text) || "";
                return (textAlt || "").trim();
            }
        }
        catch (err) {
            const status = (_g = err === null || err === void 0 ? void 0 : err.response) === null || _g === void 0 ? void 0 : _g.status;
            const body = (_h = err === null || err === void 0 ? void 0 : err.response) === null || _h === void 0 ? void 0 : _h.data;
            console.error(`Gemini REST API error (${version}/${model}):`, body || (err === null || err === void 0 ? void 0 : err.message) || err);
            // Nếu bị quota 429 thì dừng ngay để fallback sang dịch khác, tránh spam
            if (status === 429) {
                return "";
            }
            // 404: thử endpoint khác; 500/503: thử tiếp
            if (status && [404, 400].includes(status)) {
                continue;
            }
        }
    }
    return "";
});
exports.generateWithGemini = generateWithGemini;
exports.default = exports.generateWithGemini;
