import mongoose from 'mongoose';
import { Topic } from '../models/Topic';
import { Vocabulary } from '../models/Vocabulary';
import { UserProgress } from '../models/UserProgress';
import { seedTopicsAndVocabulary } from './seedTopics';

async function resetAndReseed() {
  try {
    const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/english-vocab';
    await mongoose.connect(mongoUri);
    console.log('📦 Connected to MongoDB');

    console.log('🗑️  Deleting existing collections...');
    await Promise.all([
      Topic.deleteMany({}),
      Vocabulary.deleteMany({}),
      UserProgress.deleteMany({})
    ]);
    console.log('✅ Cleared Topic, Vocabulary, UserProgress');

    console.log('🌱 Reseeding topics and vocabulary...');
    await seedTopicsAndVocabulary();

    console.log('🎉 Reset + Reseed completed successfully');
    process.exit(0);
  } catch (e: any) {
    console.error('❌ Reset + Reseed failed:', e);
    process.exit(1);
  }
}

if (require.main === module) {
  resetAndReseed();
}

export { resetAndReseed };




