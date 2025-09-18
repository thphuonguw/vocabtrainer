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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
var _a;
Object.defineProperty(exports, "__esModule", { value: true });
exports.adminDb = exports.adminAuth = void 0;
const admin = __importStar(require("firebase-admin"));
const dotenv_1 = __importDefault(require("dotenv"));
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
dotenv_1.default.config();
const credentials = {
    projectId: process.env.FIREBASE_PROJECT_ID,
    clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
    privateKey: (_a = process.env.FIREBASE_PRIVATE_KEY) === null || _a === void 0 ? void 0 : _a.replace(/\\n/g, '\n'),
};
if (!admin.apps.length) {
    if (credentials.projectId && credentials.clientEmail && credentials.privateKey) {
        admin.initializeApp({
            credential: admin.credential.cert(credentials),
        });
        console.log('[firebase-admin] initialized via env vars');
    }
    else {
        const credPath = process.env.GOOGLE_APPLICATION_CREDENTIALS || path_1.default.resolve(__dirname, '../../../english-vocab-app-ac486-firebase-adminsdk-fbsvc-36508b7163.json');
        if (fs_1.default.existsSync(credPath)) {
            try {
                const serviceAccount = JSON.parse(fs_1.default.readFileSync(credPath, 'utf8'));
                admin.initializeApp({
                    credential: admin.credential.cert(serviceAccount),
                });
                console.log('[firebase-admin] initialized via service account file', credPath);
            }
            catch (e) {
                console.error('[firebase-admin] failed to read service account file', credPath, e);
            }
        }
        else {
            console.warn('[firebase-admin] missing credentials. Provide env vars or GOOGLE_APPLICATION_CREDENTIALS');
        }
    }
}
exports.adminAuth = admin.auth();
exports.adminDb = admin.firestore();
exports.default = admin;
