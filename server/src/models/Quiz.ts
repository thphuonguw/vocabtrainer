import mongoose, { Schema, Document } from 'mongoose';

export interface IQuiz extends Document {
  userId: string;
  title: string;
  description?: string;
  type: 'multiple_choice' | 'fill_blank' | 'matching' | 'mixed' | 'ai-generated';
  difficulty: 'easy' | 'medium' | 'hard';
  questions: IQuizQuestion[];
  questionCount: number; // Số câu hỏi trong quiz
  timeLimit?: number; // in minutes
  totalScore: number;
  maxScore: number;
  completedAt?: Date;
  status: 'draft' | 'active' | 'completed' | 'paused';
  isManual?: boolean; // Đánh dấu quiz được tạo thủ công
  createdBy?: string; // ID người tạo quiz
  createdAt: Date;
  updatedAt: Date;
}

export interface IQuizQuestion {
  id: string;
  type: 'multiple_choice' | 'fill_blank' | 'matching';
  question: string;
  options?: string[]; // for multiple choice
  correctAnswer: string | string[];
  explanation?: string;
  points: number;
  timeLimit?: number; // in seconds
  difficulty: 'easy' | 'medium' | 'hard';
  vocabularyId?: string; // reference to vocabulary
  userAnswer?: string | string[];
  isCorrect?: boolean;
  answeredAt?: Date;
}

export interface IQuizSession extends Document {
  userId: string;
  quizId: string;
  currentQuestionIndex: number;
  answers: IQuizAnswer[];
  startTime: Date;
  endTime?: Date;
  status: 'in_progress' | 'completed' | 'abandoned';
  score?: number;
  timeSpent: number; // in seconds
}

export interface IQuizAnswer {
  questionId: string;
  answer: string | string[];
  isCorrect: boolean;
  points: number;
  timeSpent: number; // in seconds
  answeredAt: Date;
}

export interface IQuizAnalytics extends Document {
  userId: string;
  quizId: string;
  totalQuizzes: number;
  averageScore: number;
  totalTimeSpent: number;
  accuracyByDifficulty: {
    easy: number;
    medium: number;
    hard: number;
  };
  accuracyByType: {
    multiple_choice: number;
    fill_blank: number;
    matching: number;
  };
  weakAreas: string[]; // vocabulary words that need improvement
  strongAreas: string[]; // vocabulary words that are mastered
  lastUpdated: Date;
}

const QuizQuestionSchema = new Schema<IQuizQuestion>({
  id: { type: String, required: true },
  type: { 
    type: String, 
    enum: ['multiple_choice', 'fill_blank', 'matching'], 
    required: true 
  },
  question: { type: String, required: true },
  options: [{ type: String }],
  correctAnswer: { type: Schema.Types.Mixed, required: true },
  explanation: { type: String },
  points: { type: Number, required: true, default: 1 },
  timeLimit: { type: Number },
  difficulty: { 
    type: String, 
    enum: ['easy', 'medium', 'hard'], 
    required: true 
  },
  vocabularyId: { type: String },
  userAnswer: { type: Schema.Types.Mixed },
  isCorrect: { type: Boolean },
  answeredAt: { type: Date }
}, { _id: false });

const QuizSchema = new Schema<IQuiz>({
  userId: { type: String, required: true, index: true },
  title: { type: String, required: true },
  description: { type: String },
  type: { 
    type: String, 
    enum: ['multiple_choice', 'fill_blank', 'matching', 'mixed', 'ai-generated'], 
    required: true 
  },
  difficulty: { 
    type: String, 
    enum: ['easy', 'medium', 'hard'], 
    required: true 
  },
  questions: [QuizQuestionSchema],
  questionCount: { type: Number, required: true },
  timeLimit: { type: Number },
  totalScore: { type: Number, default: 0 },
  maxScore: { type: Number, required: true },
  completedAt: { type: Date },
  status: { 
    type: String, 
    enum: ['draft', 'active', 'completed', 'paused'], 
    default: 'draft' 
  },
  isManual: { type: Boolean, default: false },
  createdBy: { type: String }
}, {
  timestamps: true
});

// Optimized indexes for better query performance
QuizSchema.index({ userId: 1, createdAt: -1 }); // User's quizzes by date
QuizSchema.index({ userId: 1, status: 1 }); // User's quizzes by status
QuizSchema.index({ type: 1, difficulty: 1 }); // Filter by type and difficulty
QuizSchema.index({ title: 'text' }); // Text search on title
QuizSchema.index({ createdAt: -1 }); // Recent quizzes

const QuizSessionSchema = new Schema<IQuizSession>({
  userId: { type: String, required: true, index: true },
  quizId: { type: String, required: true, index: true },
  currentQuestionIndex: { type: Number, default: 0 },
  answers: [{
    questionId: { type: String, required: true },
    answer: { type: Schema.Types.Mixed, required: true },
    isCorrect: { type: Boolean, required: true },
    points: { type: Number, required: true },
    timeSpent: { type: Number, required: true },
    answeredAt: { type: Date, required: true }
  }],
  startTime: { type: Date, required: true },
  endTime: { type: Date },
  status: { 
    type: String, 
    enum: ['in_progress', 'completed', 'abandoned'], 
    default: 'in_progress' 
  },
  score: { type: Number },
  timeSpent: { type: Number, default: 0 }
}, {
  timestamps: true
});

// QuizSession indexes
QuizSessionSchema.index({ userId: 1, createdAt: -1 }); // User's sessions by date
QuizSessionSchema.index({ userId: 1, status: 1 }); // User's sessions by status
QuizSessionSchema.index({ quizId: 1 }); // Sessions for a specific quiz
QuizSessionSchema.index({ status: 1, createdAt: -1 }); // Active sessions
// TTL index to automatically delete old completed sessions after 30 days
QuizSessionSchema.index({ createdAt: 1 }, { expireAfterSeconds: 30 * 24 * 60 * 60, partialFilterExpression: { status: 'completed' } });

const QuizAnalyticsSchema = new Schema<IQuizAnalytics>({
  userId: { type: String, required: true, index: true },
  quizId: { type: String, required: true, index: true },
  totalQuizzes: { type: Number, default: 0 },
  averageScore: { type: Number, default: 0 },
  totalTimeSpent: { type: Number, default: 0 },
  accuracyByDifficulty: {
    easy: { type: Number, default: 0 },
    medium: { type: Number, default: 0 },
    hard: { type: Number, default: 0 }
  },
  accuracyByType: {
    multiple_choice: { type: Number, default: 0 },
    fill_blank: { type: Number, default: 0 },
    matching: { type: Number, default: 0 }
  },
  weakAreas: [{ type: String }],
  strongAreas: [{ type: String }],
  lastUpdated: { type: Date, default: Date.now }
}, {
  timestamps: true
});

// QuizAnalytics indexes
QuizAnalyticsSchema.index({ userId: 1 }); // User's analytics
QuizAnalyticsSchema.index({ userId: 1, quizId: 1 }, { unique: true }); // Unique user-quiz analytics

export const Quiz = mongoose.model<IQuiz>('Quiz', QuizSchema);
export const QuizSession = mongoose.model<IQuizSession>('QuizSession', QuizSessionSchema);
export const QuizAnalytics = mongoose.model<IQuizAnalytics>('QuizAnalytics', QuizAnalyticsSchema);
