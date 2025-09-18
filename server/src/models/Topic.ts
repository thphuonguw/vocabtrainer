import mongoose, { Document, Schema } from 'mongoose';

export interface ITopic extends Document {
  name: string;
  nameVi: string;
  description?: string;
  descriptionVi?: string;
  icon: string;
  color: string;
  level: 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  isActive: boolean;
  sortOrder: number;
  vocabularyCount: number;
  tags: string[];
  userId?: mongoose.Types.ObjectId | null;
  createdAt: Date;
  updatedAt: Date;
}

const TopicSchema = new Schema<ITopic>({
  name: {
    type: String,
    required: true,
    trim: true,
    maxlength: 100
  },
  nameVi: {
    type: String,
    required: true,
    trim: true,
    maxlength: 100
  },
  description: {
    type: String,
    maxlength: 500,
    trim: true
  },
  descriptionVi: {
    type: String,
    maxlength: 500,
    trim: true
  },
  icon: {
    type: String,
    required: true,
    default: '📚'
  },
  color: {
    type: String,
    required: true,
    default: '#3B82F6',
    match: /^#[0-9A-Fa-f]{6}$/
  },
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
  isActive: {
    type: Boolean,
    default: true
  },
  sortOrder: {
    type: Number,
    default: 0
  },
  vocabularyCount: {
    type: Number,
    default: 0,
    min: 0
  },
  tags: [{
    type: String,
    trim: true
  }],
  userId: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    default: null
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes
TopicSchema.index({ isActive: 1, sortOrder: 1 });
TopicSchema.index({ level: 1, difficulty: 1 });
TopicSchema.index({ userId: 1, isActive: 1 });
TopicSchema.index({ name: 'text', nameVi: 'text', description: 'text', descriptionVi: 'text' });

// Virtual for vocabulary relationship
TopicSchema.virtual('vocabularies', {
  ref: 'Vocabulary',
  localField: '_id',
  foreignField: 'topicId'
});

export const Topic = mongoose.model<ITopic>('Topic', TopicSchema);