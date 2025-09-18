import mongoose from 'mongoose';
import { Topic } from '../models/Topic';
import { connectDB } from '../config/database';

const topics = [
	{
		name: 'Family',
		nameVi: 'Gia đình',
		description: 'Words related to family members and relationships',
		descriptionVi: 'Từ vựng liên quan đến các thành viên trong gia đình và mối quan hệ',
		icon: '👨‍👩‍👧‍👦',
		color: '#F59E0B',
		level: 'A1',
		sortOrder: 1,
	},
	{
		name: 'Food & Drink',
		nameVi: 'Đồ ăn & Thức uống',
		description: 'Vocabulary about food, drinks, and dining',
		descriptionVi: 'Từ vựng về thức ăn, đồ uống và ăn uống',
		icon: '🍽️',
		color: '#EF4444',
		level: 'A1',
		sortOrder: 2,
	},
	{
		name: 'Travel',
		nameVi: 'Du lịch',
		description: 'Travel-related vocabulary and phrases',
		descriptionVi: 'Từ vựng và cụm từ liên quan đến du lịch',
		icon: '✈️',
		color: '#3B82F6',
		level: 'A2',
		sortOrder: 3,
	},
	{
		name: 'Work & Career',
		nameVi: 'Công việc & Sự nghiệp',
		description: 'Professional vocabulary and workplace terms',
		descriptionVi: 'Từ vựng chuyên nghiệp và thuật ngữ nơi làm việc',
		icon: '💼',
		color: '#6366F1',
		level: 'B1',
		sortOrder: 4,
	},
	{
		name: 'Health & Medicine',
		nameVi: 'Sức khỏe & Y tế',
		description: 'Medical and health-related vocabulary',
		descriptionVi: 'Từ vựng y tế và liên quan đến sức khỏe',
		icon: '🏥',
		color: '#10B981',
		level: 'B2',
		sortOrder: 5,
	},
	{
		name: 'Technology',
		nameVi: 'Công nghệ',
		description: 'Modern technology and digital terms',
		descriptionVi: 'Công nghệ hiện đại và thuật ngữ số',
		icon: '💻',
		color: '#8B5CF6',
		level: 'B2',
		sortOrder: 6,
	},
	{
		name: 'Education',
		nameVi: 'Giáo dục',
		description: 'Educational terms and academic vocabulary',
		descriptionVi: 'Thuật ngữ giáo dục và từ vựng học thuật',
		icon: '📚',
		color: '#F97316',
		level: 'B1',
		sortOrder: 7,
	},
	{
		name: 'Nature & Environment',
		nameVi: 'Thiên nhiên & Môi trường',
		description: 'Environmental and nature-related vocabulary',
		descriptionVi: 'Từ vựng về môi trường và thiên nhiên',
		icon: '🌱',
		color: '#22C55E',
		level: 'B2',
		sortOrder: 8,
	},
	{
		name: 'Sports & Fitness',
		nameVi: 'Thể thao & Thể hình',
		description: 'Sports, fitness, and physical activity terms',
		descriptionVi: 'Thuật ngữ thể thao, thể hình và hoạt động thể chất',
		icon: '⚽',
		color: '#EC4899',
		level: 'A2',
		sortOrder: 9,
	},
	{
		name: 'Arts & Culture',
		nameVi: 'Nghệ thuật & Văn hóa',
		description: 'Artistic and cultural vocabulary',
		descriptionVi: 'Từ vựng nghệ thuật và văn hóa',
		icon: '🎨',
		color: '#A855F7',
		level: 'C1',
		sortOrder: 10,
	},
];

async function initTopics() {
	try {
		await connectDB();
		console.log('🔗 Connected to MongoDB');

		// Xóa tất cả topics cũ (nếu muốn reset)
		// await Topic.deleteMany({});
		// console.log('🗑️ Cleared existing topics');

		// Thêm topics mới (sử dụng upsert để tránh duplicate)
		for (const topicData of topics) {
			await Topic.findOneAndUpdate(
				{ name: topicData.name },
				topicData,
				{ upsert: true, new: true }
			);
		}

		console.log(`✅ Successfully initialized ${topics.length} topics`);
		
		const allTopics = await Topic.find({}).sort({ sortOrder: 1 });
		console.log('\n📋 Topics in database:');
		allTopics.forEach((topic, index) => {
			console.log(`${index + 1}. ${topic.icon} ${topic.nameVi} (${topic.name}) - ${topic.level}`);
		});

		process.exit(0);
	} catch (error) {
		console.error('❌ Error initializing topics:', error);
		process.exit(1);
	}
}

initTopics();
