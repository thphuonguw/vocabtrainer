import mongoose from 'mongoose';
import { Topic } from '../models/Topic';
import { Vocabulary } from '../models/Vocabulary';
import { vocabularyGenerationService } from '../services/vocabularyGenerationService';

// Seed data for initial topics
const seedTopics = [
  {
    name: 'Family & Relationships',
    nameVi: 'Gia đình và các mối quan hệ',
    description: 'Learn vocabulary about family members, relationships, and personal connections',
    descriptionVi: 'Học từ vựng về các thành viên trong gia đình, các mối quan hệ và kết nối cá nhân',
    icon: '👨‍👩‍👧‍👦',
    color: '#FF6B6B',
    level: 'A1' as const,
    difficulty: 'beginner' as const,
    tags: ['basic', 'daily-life'],
    sortOrder: 1,
    initialWords: [
      'mother', 'father', 'sister', 'brother', 'grandmother', 'grandfather',
      'aunt', 'uncle', 'cousin', 'daughter', 'son', 'wife', 'husband',
      'friend', 'neighbor', 'family', 'parents', 'children', 'baby', 'love'
    ]
  },
  {
    name: 'Food & Cooking',
    nameVi: 'Thức ăn và nấu ăn',
    description: 'Vocabulary for food items, cooking methods, and dining experiences',
    descriptionVi: 'Từ vựng về các món ăn, phương pháp nấu nướng và trải nghiệm ăn uống',
    icon: '🍳',
    color: '#4ECDC4',
    level: 'A1' as const,
    difficulty: 'beginner' as const,
    tags: ['basic', 'daily-life'],
    sortOrder: 2,
    initialWords: [
      'apple', 'banana', 'bread', 'rice', 'chicken', 'fish', 'vegetable',
      'fruit', 'water', 'milk', 'coffee', 'tea', 'sugar', 'salt', 'cook',
      'eat', 'drink', 'breakfast', 'lunch', 'dinner', 'restaurant', 'kitchen'
    ]
  },
  {
    name: 'Travel & Transportation',
    nameVi: 'Du lịch và giao thông',
    description: 'Essential vocabulary for traveling, transportation, and exploring new places',
    descriptionVi: 'Từ vựng thiết yếu cho việc du lịch, giao thông và khám phá những nơi mới',
    icon: '✈️',
    color: '#45B7D1',
    level: 'A2' as const,
    difficulty: 'beginner' as const,
    tags: ['travel', 'transport'],
    sortOrder: 3,
    initialWords: [
      'airplane', 'train', 'bus', 'car', 'taxi', 'hotel', 'passport', 'ticket',
      'luggage', 'airport', 'station', 'map', 'tourist', 'vacation', 'trip',
      'journey', 'destination', 'guide', 'camera', 'souvenir'
    ]
  },
  {
    name: 'Work & Career',
    nameVi: 'Công việc và sự nghiệp',
    description: 'Professional vocabulary for workplace communication and career development',
    descriptionVi: 'Từ vựng chuyên nghiệp cho giao tiếp nơi làm việc và phát triển sự nghiệp',
    icon: '💼',
    color: '#96CEB4',
    level: 'B1' as const,
    difficulty: 'intermediate' as const,
    tags: ['professional', 'business'],
    sortOrder: 4,
    initialWords: [
      'job', 'work', 'office', 'manager', 'employee', 'salary', 'meeting',
      'project', 'deadline', 'client', 'customer', 'business', 'company',
      'interview', 'resume', 'career', 'promotion', 'colleague', 'boss', 'team'
    ]
  },
  {
    name: 'Health & Fitness',
    nameVi: 'Sức khỏe và thể dục',
    description: 'Vocabulary related to health, medical terms, and physical fitness',
    descriptionVi: 'Từ vựng liên quan đến sức khỏe, thuật ngữ y tế và thể dục thể thao',
    icon: '🏥',
    color: '#FECA57',
    level: 'A2' as const,
    difficulty: 'intermediate' as const,
    tags: ['health', 'medical'],
    sortOrder: 5,
    initialWords: [
      'doctor', 'hospital', 'medicine', 'healthy', 'sick', 'pain', 'exercise',
      'sport', 'gym', 'running', 'swimming', 'diet', 'vitamin', 'treatment',
      'appointment', 'patient', 'nurse', 'fever', 'headache', 'injury'
    ]
  },
  {
    name: 'Education & Learning',
    nameVi: 'Giáo dục và học tập',
    description: 'Academic vocabulary for students, teachers, and lifelong learners',
    descriptionVi: 'Từ vựng học thuật cho học sinh, giáo viên và người học suốt đời',
    icon: '🎓',
    color: '#FF9FF3',
    level: 'B1' as const,
    difficulty: 'intermediate' as const,
    tags: ['academic', 'school'],
    sortOrder: 6,
    initialWords: [
      'school', 'student', 'teacher', 'class', 'lesson', 'homework', 'exam',
      'test', 'grade', 'university', 'college', 'degree', 'study', 'learn',
      'book', 'library', 'research', 'knowledge', 'education', 'subject'
    ]
  },
  {
    name: 'Technology & Internet',
    nameVi: 'Công nghệ và Internet',
    description: 'Modern vocabulary for digital communication and technology',
    descriptionVi: 'Từ vựng hiện đại cho giao tiếp kỹ thuật số và công nghệ',
    icon: '💻',
    color: '#54A0FF',
    level: 'B2' as const,
    difficulty: 'intermediate' as const,
    tags: ['technology', 'digital'],
    sortOrder: 7,
    initialWords: [
      'computer', 'internet', 'website', 'email', 'smartphone', 'app',
      'software', 'download', 'upload', 'social', 'media', 'online',
      'digital', 'password', 'login', 'click', 'search', 'browser', 'wifi', 'data'
    ]
  },
  {
    name: 'Nature & Environment',
    nameVi: 'Thiên nhiên và môi trường',
    description: 'Vocabulary about nature, weather, animals, and environmental topics',
    descriptionVi: 'Từ vựng về thiên nhiên, thời tiết, động vật và các chủ đề môi trường',
    icon: '🌳',
    color: '#5F27CD',
    level: 'A2' as const,
    difficulty: 'beginner' as const,
    tags: ['nature', 'environment'],
    sortOrder: 8,
    initialWords: [
      'tree', 'flower', 'animal', 'bird', 'cat', 'dog', 'weather', 'rain',
      'sun', 'cloud', 'wind', 'snow', 'hot', 'cold', 'warm', 'cool',
      'forest', 'mountain', 'river', 'ocean', 'beach', 'park', 'garden'
    ]
  }
];

async function seedTopicsAndVocabulary() {
  try {
    console.log('🌱 Starting topics and vocabulary seeding...');

    // Connect to MongoDB if not already connected
    if (mongoose.connection.readyState === 0) {
      const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/english-vocab';
      await mongoose.connect(mongoUri);
      console.log('📦 Connected to MongoDB');
    }

    // Clear existing topics (optional - comment out if you want to keep existing data)
    // await Topic.deleteMany({});
    // await Vocabulary.deleteMany({});
    // console.log('🗑️  Cleared existing topics and vocabulary');

    let createdCount = 0;
    let skippedCount = 0;

    for (const topicData of seedTopics) {
      // Check if topic already exists
      const existingTopic = await Topic.findOne({
        $or: [
          { name: topicData.name },
          { nameVi: topicData.nameVi }
        ]
      });

      if (existingTopic) {
        console.log(`⏭️  Topic "${topicData.name}" already exists, skipping...`);
        skippedCount++;
        continue;
      }

      // Create topic
      const { initialWords, ...topicInfo } = topicData;
      const topic = new Topic({
        ...topicInfo,
        vocabularyCount: 0,
        isActive: true
      });

      await topic.save();
      console.log(`✅ Created topic: ${topic.name} (${topic.nameVi})`);

      // Generate vocabulary for this topic
      if (initialWords && initialWords.length > 0) {
        console.log(`📚 Generating vocabulary for "${topic.name}" with ${initialWords.length} seed words...`);
        
        const result = await vocabularyGenerationService.generateVocabularyForTopic(
          topic._id as string,
          initialWords.length,
          initialWords
        );

        console.log(`📊 Vocabulary generation result:`, {
          wordsAdded: result.wordsAdded,
          wordsSkipped: result.wordsSkipped,
          errors: result.errors.length
        });

        if (result.errors.length > 0) {
          console.log('⚠️  Errors during vocabulary generation:', result.errors);
        }
      }

      createdCount++;

      // Add delay between topics to be respectful to external APIs
      if (createdCount < seedTopics.length) {
        console.log('⏳ Waiting 3 seconds before next topic...');
        await new Promise(resolve => setTimeout(resolve, 3000));
      }
    }

    console.log('\n🎉 Seeding completed successfully!');
    console.log(`📊 Summary:`);
    console.log(`   - Topics created: ${createdCount}`);
    console.log(`   - Topics skipped: ${skippedCount}`);
    console.log(`   - Total topics: ${createdCount + skippedCount}`);

    // Get final counts
    const totalTopics = await Topic.countDocuments({ isActive: true });
    const totalVocabulary = await Vocabulary.countDocuments({ isActive: true });
    
    console.log(`\n📈 Database status:`);
    console.log(`   - Active topics: ${totalTopics}`);
    console.log(`   - Total vocabulary: ${totalVocabulary}`);

  } catch (error: any) {
    console.error('❌ Seeding failed:', error);
    throw error;
  }
}

// Run seeding if this file is executed directly
if (require.main === module) {
  seedTopicsAndVocabulary()
    .then(() => {
      console.log('✅ Seeding completed successfully');
      process.exit(0);
    })
    .catch((error) => {
      console.error('❌ Seeding failed:', error);
      process.exit(1);
    });
}

export { seedTopicsAndVocabulary };
