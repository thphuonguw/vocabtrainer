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
const mongoose_1 = __importDefault(require("mongoose"));
const connectDB = () => __awaiter(void 0, void 0, void 0, function* () {
    var _a;
    const rawUri = (_a = process.env.MONGODB_URI) === null || _a === void 0 ? void 0 : _a.trim();
    if (!rawUri) {
        console.error("[MongoDB] Missing MONGODB_URI in .env");
        return;
    }
    // Nếu URI kết thúc bằng '/', thêm tên database mặc định để tránh lỗi Atlas
    const uri = rawUri.endsWith("/") ? `${rawUri}english_vocab` : rawUri;
    try {
        yield mongoose_1.default.connect(uri);
        console.log("✅ MongoDB Connected");
    }
    catch (error) {
        console.error("❌ MongoDB connection failed:", error);
        // Trong development, thử reconnect thay vì thoát process
        if (process.env.NODE_ENV !== "production") {
            console.log("↻ Retry connecting in 5s...");
            setTimeout(connectDB, 5000);
        }
        else {
            process.exit(1);
        }
    }
});
exports.default = connectDB;
