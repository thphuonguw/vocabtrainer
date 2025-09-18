import mongoose, { Document, Schema } from 'mongoose';

export interface IVocabularyProgress {
  status: 'learning' | 'review' | 'mastered';
  lastReviewed: Date;
  correctAttempts: number;
  totalAttempts: number;
  difficultyLevel: number; // 1-5, for spaced repetition
  nextReviewDate?: Date;
}

export interface IUserProgress extends Document {
  userId: mongoose.Types.ObjectId;
  topicId: mongoose.Types.ObjectId;
  vocabularyProgress: Map<string, IVocabularyProgress>; // word -> progress
  completionStatus: 'not_started' | 'in_progress' | 'completed';
  completionPercentage: number;
  totalVocabulary: number;
  masteredCount: number;
  reviewCount: number;
  learningCount: number;
  streakDays: number;
  lastAccess: Date;
  studyTimeMinutes: number; // total time spent on this topic
  createdAt: Date;
  updatedAt: Date;
}

const VocabularyProgressSchema = new Schema<IVocabularyProgress>({
  status: {
    type: String,
    enum: ['learning', 'review', 'mastered'],
    default: 'learning'
  },
  lastReviewed: {
    type: Date,
    default: Date.now
  },
  correctAttempts: {
    type: Number,
    default: 0,
    min: 0
  },
  totalAttempts: {
    type: Number,
    default: 0,
    min: 0
  },
  difficultyLevel: {
    type: Number,
    default: 1,
    min: 1,
    max: 5
  },
  nextReviewDate: {
    type: Date
  }
}, { _id: false });

const UserProgressSchema = new Schema<IUserProgress>({
  userId: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  topicId: {
    type: Schema.Types.ObjectId,
    ref: 'Topic',
    required: true
  },
  vocabularyProgress: {
    type: Map,
    of: VocabularyProgressSchema,
    default: new Map()
  },
  completionStatus: {
    type: String,
    enum: ['not_started', 'in_progress', 'completed'],
    default: 'not_started'
  },
  completionPercentage: {
    type: Number,
    default: 0,
    min: 0,
    max: 100
  },
  totalVocabulary: {
    type: Number,
    default: 0,
    min: 0
  },
  masteredCount: {
    type: Number,
    default: 0,
    min: 0
  },
  reviewCount: {
    type: Number,
    default: 0,
    min: 0
  },
  learningCount: {
    type: Number,
    default: 0,
    min: 0
  },
  streakDays: {
    type: Number,
    default: 0,
    min: 0
  },
  lastAccess: {
    type: Date,
    default: Date.now
  },
  studyTimeMinutes: {
    type: Number,
    default: 0,
    min: 0
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes
UserProgressSchema.index({ userId: 1, topicId: 1 }, { unique: true });
UserProgressSchema.index({ userId: 1, completionStatus: 1 });
UserProgressSchema.index({ userId: 1, lastAccess: -1 });

// Virtual relationships
UserProgressSchema.virtual('user', {
  ref: 'User',
  localField: 'userId',
  foreignField: '_id',
  justOne: true
});

UserProgressSchema.virtual('topic', {
  ref: 'Topic',
  localField: 'topicId',
  foreignField: '_id',
  justOne: true
});

// Method to calculate completion percentage
UserProgressSchema.methods.calculateCompletion = function() {
  if (this.totalVocabulary === 0) return 0;
  return Math.round((this.masteredCount / this.totalVocabulary) * 100);
};

// Method to update progress stats
UserProgressSchema.methods.updateStats = function() {
  const progressMap = this.vocabularyProgress;
  let mastered = 0;
  let review = 0;
  let learning = 0;

  for (const [word, progress] of progressMap.entries()) {
    switch (progress.status) {
      case 'mastered':
        mastered++;
        break;
      case 'review':
        review++;
        break;
      case 'learning':
        learning++;
        break;
    }
  }

  this.masteredCount = mastered;
  this.reviewCount = review;
  this.learningCount = learning;
  this.completionPercentage = this.calculateCompletion();
  
  // Update completion status
  if (mastered === 0 && review === 0 && learning === 0) {
    this.completionStatus = 'not_started';
  } else if (mastered === this.totalVocabulary) {
    this.completionStatus = 'completed';
  } else {
    this.completionStatus = 'in_progress';
  }
};

export const UserProgress = mongoose.model<IUserProgress>('UserProgress', UserProgressSchema);