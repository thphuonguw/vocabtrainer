"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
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
const cors_1 = __importDefault(require("cors"));
const helmet_1 = __importDefault(require("helmet"));
const cookie_parser_1 = __importDefault(require("cookie-parser"));
const swagger_1 = require("./config/swagger");
require("./config/firebase"); // Import để khởi tạo Firebase
const auth_1 = __importDefault(require("./routes/auth"));
const textAnalysis_1 = __importDefault(require("./routes/textAnalysis"));
const vocabulary_1 = __importDefault(require("./routes/vocabulary"));
const app = (0, express_1.default)();
app.use(express_1.default.json());
app.use((0, helmet_1.default)());
app.use((0, cookie_parser_1.default)());
const allowedOrigins = [
    'http://localhost:3000',
    'http://localhost:5173'
];
app.use((0, cors_1.default)({
    origin: allowedOrigins,
    credentials: true
}));
app.get("/", (req, res) => {
    res.send("Server is Running!");
});
app.get('/api/health/firebase', (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    var _a, _b;
    try {
        // Import Firebase admin sau khi đã khởi tạo
        const { adminDb } = yield Promise.resolve().then(() => __importStar(require('./config/firebase')));
        const admin = yield Promise.resolve().then(() => __importStar(require('firebase-admin')));
        const ref = adminDb.collection('_health').doc('ping');
        yield ref.set({ ping: 'pong', at: admin.default.firestore.FieldValue.serverTimestamp() }, { merge: true });
        const snap = yield ref.get();
        res.json({
            success: true,
            exists: snap.exists,
            data: snap.data(),
            projectId: process.env.FIREBASE_PROJECT_ID || ((_b = (_a = admin.default.app()) === null || _a === void 0 ? void 0 : _a.options) === null || _b === void 0 ? void 0 : _b.projectId) || null
        });
    }
    catch (e) {
        console.error('[health] firebase error', e);
        res.status(500).json({ success: false, message: e.message || 'Firebase error' });
    }
}));
app.get('/api/debug/firebase', (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const admin = yield Promise.resolve().then(() => __importStar(require('firebase-admin')));
        const app = admin.default.app();
        const options = app === null || app === void 0 ? void 0 : app.options;
        res.json({
            success: true,
            appInitialized: !!app,
            projectId: options === null || options === void 0 ? void 0 : options.projectId,
            databaseURL: options === null || options === void 0 ? void 0 : options.databaseURL,
            storageBucket: options === null || options === void 0 ? void 0 : options.storageBucket,
            env: {
                FIREBASE_PROJECT_ID: !!process.env.FIREBASE_PROJECT_ID,
                FIREBASE_CLIENT_EMAIL: !!process.env.FIREBASE_CLIENT_EMAIL,
                FIREBASE_PRIVATE_KEY: !!process.env.FIREBASE_PRIVATE_KEY,
                GOOGLE_APPLICATION_CREDENTIALS: process.env.GOOGLE_APPLICATION_CREDENTIALS || 'not set'
            }
        });
    }
    catch (e) {
        res.status(500).json({ success: false, message: e.message });
    }
}));
app.use('/api/auth', auth_1.default);
app.use('/api/text-analysis', textAnalysis_1.default);
app.use('/api/vocabulary', vocabulary_1.default);
(0, swagger_1.setupSwagger)(app);
exports.default = app;
