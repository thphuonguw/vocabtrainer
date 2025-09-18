import mongoose, { Document, Schema } from "mongoose";

export interface IFlashcard extends Document {
  userId: mongoose.Types.ObjectId;
  name: string;
  createdAt: Date;
  cards: Array<{
    front: { word: string; pronunciation?: string; level?: string; tags?: string[] };
    back: { meaning: string; example?: string; related?: string[]; note?: string; imageUrl?: string; mnemonic?: string };
    appearance?: { color?: string; fontFamily?: string };
    srs?: { ease: number; interval: number; repetition: number; dueDate: Date };
  }>;
}

const cardSchema = new Schema(
  {
    front: {
      word: { type: String, required: true, trim: true },
      pronunciation: { type: String, trim: true },
      level: { type: String, trim: true },
      tags: [{ type: String, trim: true }],
    },
    back: {
      meaning: { type: String, required: true, trim: true },
      example: { type: String, trim: true },
      related: [{ type: String, trim: true }],
      note: { type: String, trim: true },
      imageUrl: { type: String, trim: true },
      mnemonic: { type: String, trim: true },
    },
    appearance: {
      color: { type: String, trim: true },
      fontFamily: { type: String, trim: true },
    },
    srs: {
      ease: { type: Number, default: 2.5 },
      interval: { type: Number, default: 0 },
      repetition: { type: Number, default: 0 },
      dueDate: { type: Date, default: () => new Date() },
    },
  },
  { _id: false }
);

const flashcardSetSchema = new Schema<IFlashcard>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    name: { type: String, required: true, trim: true },
    createdAt: { type: Date, default: () => new Date(), index: true },
    cards: [cardSchema],
  },
  { collection: "flashcard_sets" }
);

export const FlashcardSet = mongoose.model<IFlashcard>("FlashcardSet", flashcardSetSchema);




