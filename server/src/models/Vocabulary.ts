import mongoose, { Document, Schema } from 'mongoose';

export interface IMeaning {
  partOfSpeech: string; // noun, verb, adjective, etc.
  definition: string;
  example?: string;
  vi: {
    definition: string;
    example?: string;
  };
}

export interface IVocabulary extends Document {
  topicId: mongoose.Types.ObjectId;
  word: string;
  phonetic?: string;
  audioUrl?: string;
  meanings: IMeaning[];
  synonyms: string[];
  antonyms: string[];
  level: 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  source: 'dictionaryapi' | 'groq' | 'manual' | 'seed';
  userId?: mongoose.Types.ObjectId; // null for public/seed vocabulary
  imageUrl?: string;
  tags: string[];
  frequency?: number; // word frequency score
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const MeaningSchema = new Schema<IMeaning>({
  partOfSpeech: {
    type: String,
    required: true,
    trim: true
  },
  definition: {
    type: String,
    required: true,
    maxlength: 1000
  },
  example: {
    type: String,
    maxlength: 500
  },
  vi: {
    definition: {
      type: String,
      required: true,
      maxlength: 1000
    },
    example: {
      type: String,
      maxlength: 500
    }
  }
}, { _id: false });

const VocabularySchema = new Schema<IVocabulary>({
  topicId: {
    type: Schema.Types.ObjectId,
    ref: 'Topic',
    required: true
  },
  word: {
    type: String,
    required: true,
    trim: true,
    lowercase: true,
    maxlength: 100
  },
  phonetic: {
    type: String,
    trim: true,
    maxlength: 200
  },
  audioUrl: {
    type: String,
    trim: true,
    maxlength: 500
  },
  meanings: [MeaningSchema],
  synonyms: [{
    type: String,
    trim: true,
    lowercase: true
  }],
  antonyms: [{
    type: String,
    trim: true,
    lowercase: true
  }],
  level: {
    type: String,
    enum: ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'],
    default: 'A1'
  },
  difficulty: {
    type: String,
    enum: ['beginner', 'intermediate', 'advanced'],
    default: 'beginner'
  },
  source: {
    type: String,
    enum: ['dictionaryapi', 'groq', 'manual', 'seed'],
    default: 'manual'
  },
  userId: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },
  imageUrl: {
    type: String,
    trim: true,
    maxlength: 500
  },
  tags: [{
    type: String,
    trim: true
  }],
  frequency: {
    type: Number,
    min: 0,
    max: 100,
    default: 50
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes
VocabularySchema.index({ topicId: 1, word: 1 }, { unique: true });
VocabularySchema.index({ topicId: 1, level: 1, difficulty: 1 });
VocabularySchema.index({ word: 1, isActive: 1 });
VocabularySchema.index({ userId: 1, topicId: 1 });
VocabularySchema.index({ word: 'text', 'meanings.definition': 'text' });

// Virtual for topic relationship
VocabularySchema.virtual('topic', {
  ref: 'Topic',
  localField: 'topicId',
  foreignField: '_id',
  justOne: true
});

export const Vocabulary = mongoose.model<IVocabulary>('Vocabulary', VocabularySchema);