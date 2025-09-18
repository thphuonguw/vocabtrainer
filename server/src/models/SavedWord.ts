import mongoose, { Document, Schema, Types } from 'mongoose';

export interface ISavedWord extends Document {
  userId: Types.ObjectId | string;
  word: string;
  phonetic?: string;
  audioUrl?: string;
  meanings: Array<{
    partOfSpeech: string;
    definition: string;
    example?: string;
    vi?: {
      definition: string;
      example?: string;
    };
  }>;
  source: 'topic' | 'dictionary' | 'analysis' | 'news' | 'other';
  difficulty?: 'easy' | 'medium' | 'hard';
  cefrLevel?: 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';
  notes?: string;
  tags?: string[];
  createdAt: Date;
  updatedAt: Date;
}

const savedWordSchema = new Schema<ISavedWord>({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  word: { type: String, required: true, trim: true },
  phonetic: { type: String },
  audioUrl: { type: String },
  meanings: [
    new Schema({
      partOfSpeech: { type: String, required: true },
      definition: { type: String, required: true },
      example: { type: String },
      vi: new Schema({
        definition: { type: String, default: '' },
        example: { type: String, default: '' }
      }, { _id: false })
    }, { _id: false })
  ],
  source: { type: String, enum: ['topic', 'dictionary', 'analysis', 'news', 'other'], default: 'other', index: true },
  difficulty: { type: String, enum: ['easy', 'medium', 'hard'], default: 'medium', index: true },
  cefrLevel: { type: String, enum: ['A1','A2','B1','B2','C1','C2'], default: 'A1', index: true },
  notes: { type: String, default: '' },
  tags: { type: [String], default: [] }
}, {
  timestamps: true,
  collection: 'saved_words'
});

savedWordSchema.index({ userId: 1, word: 1 }, { unique: true });
savedWordSchema.index({ createdAt: -1 });

export const SavedWord = mongoose.model<ISavedWord>('SavedWord', savedWordSchema);


