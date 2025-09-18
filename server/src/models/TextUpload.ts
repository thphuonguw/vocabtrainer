import mongoose, { Document, Schema } from 'mongoose';

export interface ITextUpload extends Document {
  userId: mongoose.Types.ObjectId;
  firebaseUid: string;
  content: string;
  source: 'textarea' | 'file';
  fileName?: string;
  fileSize?: number;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  analysisResult?: any; // Kết quả từ UC02
  metadata?: {
    wordCount?: number;
    characterCount?: number;
    submittedAt?: Date;
    uploadedAt?: Date;
    originalFileName?: string;
    processingTime?: number;
    [key: string]: any;
  };
  createdAt: Date;
  updatedAt: Date;
}

const textUploadSchema = new Schema<ITextUpload>({
  userId: { 
    type: Schema.Types.ObjectId, 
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
    type: Schema.Types.Mixed, // Flexible schema cho kết quả UC02
    default: null
  },
  metadata: {
    type: Schema.Types.Mixed,
    default: {}
  }
}, {
  timestamps: true,
  collection: 'text_uploads'
});

// Enhanced indexes for better performance
textUploadSchema.index({ userId: 1, createdAt: -1 }); // User's uploads by date
textUploadSchema.index({ firebaseUid: 1, createdAt: -1 }); // Firebase user uploads
textUploadSchema.index({ firebaseUid: 1, status: 1 }); // Firebase user by status
textUploadSchema.index({ status: 1, createdAt: -1 }); // Status with date
textUploadSchema.index({ source: 1 }); // Filter by source type

export const TextUpload = mongoose.model<ITextUpload>('TextUpload', textUploadSchema);
