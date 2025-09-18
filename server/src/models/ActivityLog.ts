import mongoose, { Schema, Document } from 'mongoose';

export interface IActivityLog extends Document {
  actorId: string;
  action: string;
  targetType: string;
  targetId?: string;
  meta?: Record<string, any>;
  createdAt: Date;
}

const ActivityLogSchema = new Schema<IActivityLog>({
  actorId: { type: String, required: true, index: true },
  action: { type: String, required: true },
  targetType: { type: String, required: true, index: true },
  targetId: { type: String },
  meta: { type: Schema.Types.Mixed },
}, { timestamps: { createdAt: true, updatedAt: false }, collection: 'activity_logs' });

ActivityLogSchema.index({ createdAt: -1 });

export const ActivityLog = mongoose.model<IActivityLog>('ActivityLog', ActivityLogSchema);


