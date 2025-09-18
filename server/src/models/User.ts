import mongoose, { Document, Schema } from 'mongoose';

export interface IUser extends Document {
  firebaseUid: string;
  email: string;
  name: string;
  role: string;
  status?: 'active' | 'blocked';
  avatar?: string;
  lastLoginAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IUser>({
  firebaseUid: { 
    type: String, 
    required: true, 
    unique: true
  },
  email: { 
    type: String, 
    required: true, 
    unique: true,
    lowercase: true,
    trim: true
  },
  name: { 
    type: String, 
    required: true,
    trim: true
  },
  role: { 
    type: String, 
    default: 'user',
    enum: ['user', 'admin']
  },
  status: {
    type: String,
    default: 'active',
    enum: ['active','blocked']
  },
  avatar: {
    type: String,
    default: null
  },
  lastLoginAt: {
    type: Date,
    default: null
  }
}, {
  timestamps: true, // Tự động tạo createdAt, updatedAt
  collection: 'users'
});

// Optimized indexes for better query performance
userSchema.index({ firebaseUid: 1 }, { unique: true }); // Unique Firebase UID
userSchema.index({ email: 1 }, { unique: true }); // Unique email
userSchema.index({ role: 1 }); // Filter by role
userSchema.index({ lastLoginAt: -1 }); // Recent login tracking
userSchema.index({ createdAt: -1 }); // Recent registrations

export const User = mongoose.model<IUser>('User', userSchema);
