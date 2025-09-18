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
exports.Vocabulary = void 0;
const mongoose_1 = __importStar(require("mongoose"));
const vocabularySchema = new mongoose_1.Schema({
    userId: {
        type: mongoose_1.Schema.Types.ObjectId,
        ref: "User",
        required: true,
        index: true,
    },
    firebaseUid: {
        type: String,
        required: true,
        index: true,
    },
    word: {
        type: String,
        required: true,
        trim: true,
        lowercase: true,
    },
    meaning: {
        type: String,
        required: true,
        trim: true,
    },
    englishMeaning: {
        type: String,
        required: false,
        trim: true,
        default: '',
    },
    example: {
        type: String,
        required: false,
        trim: true,
        default: '',
    },
    pronunciation: {
        type: String,
        required: false,
        trim: true,
        default: '',
    },
    level: {
        type: String,
        enum: ["A1", "A2", "B1", "B2", "C1", "C2", "Unknown"],
        required: false,
        default: 'Unknown',
        index: true,
    },
    partOfSpeech: {
        type: String,
        required: false,
        trim: true,
        default: '',
    },
    synonyms: [
        {
            type: String,
            trim: true,
        },
    ],
    antonyms: [
        {
            type: String,
            trim: true,
        },
    ],
    difficulty: {
        type: String,
        enum: ["easy", "medium", "hard"],
        required: false,
        default: 'Medium',
        index: true,
    },
    source: {
        type: String,
        required: false,
        trim: true,
        default: '',
    },
    isSaved: {
        type: Boolean,
        default: false,
        index: true,
    },
}, {
    timestamps: true,
    collection: "vocabularies",
});
vocabularySchema.index({ userId: 1, word: 1 }, { unique: true });
vocabularySchema.index({ firebaseUid: 1, level: 1 });
vocabularySchema.index({ difficulty: 1, level: 1 });
exports.Vocabulary = mongoose_1.default.model("Vocabulary", vocabularySchema);
