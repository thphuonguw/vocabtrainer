import mongoose, { Schema, Document } from 'mongoose';

export interface IDictionaryHistory extends Document {
  userId: mongoose.Types.ObjectId;
  word: string;
  language: 'en' | 'vi';
  createdAt: Date;
}

const DictionaryHistorySchema = new Schema<IDictionaryHistory>({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  word: { type: String, required: true, trim: true },
  language: { type: String, enum: ['en', 'vi'], required: true },
}, { timestamps: { createdAt: true, updatedAt: false }, collection: 'dictionary_history' });

DictionaryHistorySchema.index({ userId: 1, createdAt: -1 });

export const DictionaryHistory = mongoose.model<IDictionaryHistory>('DictionaryHistory', DictionaryHistorySchema);






