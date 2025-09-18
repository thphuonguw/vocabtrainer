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
Object.defineProperty(exports, "__esModule", { value: true });
exports.TextUpload = void 0;
const mongoose_1 = __importStar(require("mongoose"));
const textUploadSchema = new mongoose_1.Schema({
    userId: {
        type: mongoose_1.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        index: true
    },
    firebaseUid: {
        type: String,
        required: true,
        index: true
    },
    content: {
        type: String,
        required: true,
        maxlength: 100000 // Giới hạn 100KB text
    },
    source: {
        type: String,
        enum: ['textarea', 'file'],
        required: true
    },
    fileName: {
        type: String,
        trim: true
    },
    fileSize: {
        type: Number, // Bytes
        min: 0,
        max: 1048576 // 1MB limit
    },
    status: {
        type: String,
        enum: ['pending', 'processing', 'completed', 'failed'],
        default: 'pending',
        index: true
    },
    analysisResult: {
        type: mongoose_1.Schema.Types.Mixed, // Flexible schema cho kết quả UC02
        default: null
    }
}, {
    timestamps: true,
    collection: 'text_uploads'
});
// Index để query nhanh
textUploadSchema.index({ userId: 1, createdAt: -1 });
textUploadSchema.index({ firebaseUid: 1, status: 1 });
textUploadSchema.index({ status: 1, createdAt: -1 });
exports.TextUpload = mongoose_1.default.model('TextUpload', textUploadSchema);
