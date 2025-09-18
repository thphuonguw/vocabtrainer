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
exports.synthesizeWithGoogleTts = void 0;
const axios_1 = __importDefault(require("axios"));
// Text-to-Speech bằng Google Cloud REST API
// Yêu cầu: GOOGLE_TTS_API_KEY trong .env
const GOOGLE_TTS_API_KEY = process.env.GOOGLE_TTS_API_KEY || "";
const synthesizeWithGoogleTts = (text_1, ...args_1) => __awaiter(void 0, [text_1, ...args_1], void 0, function* (text, voice = { languageCode: "en-US" }, audioEncoding = "MP3") {
    var _a;
    if (!GOOGLE_TTS_API_KEY) {
        throw new Error("Thiếu GOOGLE_TTS_API_KEY trong môi trường");
    }
    const url = `https://texttospeech.googleapis.com/v1/text:synthesize?key=${GOOGLE_TTS_API_KEY}`;
    const body = {
        input: { text },
        voice: {
            languageCode: voice.languageCode || "en-US",
            name: voice.name,
            ssmlGender: voice.ssmlGender || "NEUTRAL",
        },
        audioConfig: { audioEncoding }
    };
    const resp = yield axios_1.default.post(url, body, { timeout: 12000 });
    const audioContent = ((_a = resp.data) === null || _a === void 0 ? void 0 : _a.audioContent) || "";
    return audioContent; // base64 string
});
exports.synthesizeWithGoogleTts = synthesizeWithGoogleTts;
exports.default = exports.synthesizeWithGoogleTts;
