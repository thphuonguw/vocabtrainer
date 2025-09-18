import mongoose from 'mongoose';
import { Topic } from '../models/Topic';
import { Vocabulary } from '../models/Vocabulary';
import { connectDB } from '../config/database';

// Dữ liệu từ vựng cho từng chủ đề
const vocabularyData = {
	'Family': [
		{
			word: 'mother',
			meaning: 'mẹ',
			englishMeaning: 'a female parent',
			example: 'My mother cooks delicious meals.',
			exampleVi: 'Mẹ tôi nấu những bữa ăn ngon.',
			pronunciation: '/ˈmʌðər/',
			partOfSpeech: 'noun',
			partOfSpeechVi: 'DANH TỪ',
			level: 'A1',
			difficulty: 'easy',
			synonyms: ['mom', 'mama'],
			antonyms: ['father']
		},
		{
			word: 'father',
			meaning: 'bố',
			englishMeaning: 'a male parent',
			example: 'My father works in an office.',
			exampleVi: 'Bố tôi làm việc trong văn phòng.',
			pronunciation: '/ˈfɑːðər/',
			partOfSpeech: 'noun',
			partOfSpeechVi: 'DANH TỪ',
			level: 'A1',
			difficulty: 'easy',
			synonyms: ['dad', 'papa'],
			antonyms: ['mother']
		},
		{
			word: 'brother',
			meaning: 'anh trai/em trai',
			englishMeaning: 'a male sibling',
			example: 'I have an older brother.',
			exampleVi: 'Tôi có một người anh trai.',
			pronunciation: '/ˈbrʌðər/',
			partOfSpeech: 'noun',
			partOfSpeechVi: 'DANH TỪ',
			level: 'A1',
			difficulty: 'easy',
			synonyms: [],
			antonyms: ['sister']
		},
		{
			word: 'sister',
			meaning: 'chị gái/em gái',
			englishMeaning: 'a female sibling',
			example: 'My sister is studying medicine.',
			exampleVi: 'Em gái tôi đang học y khoa.',
			pronunciation: '/ˈsɪstər/',
			partOfSpeech: 'noun',
			partOfSpeechVi: 'DANH TỪ',
			level: 'A1',
			difficulty: 'easy',
			synonyms: [],
			antonyms: ['brother']
		},
		{
			word: 'grandmother',
			meaning: 'bà',
			englishMeaning: 'the mother of one\'s parent',
			example: 'My grandmother tells great stories.',
			exampleVi: 'Bà tôi kể những câu chuyện hay.',
			pronunciation: '/ˈɡrænmʌðər/',
			partOfSpeech: 'noun',
			partOfSpeechVi: 'DANH TỪ',
			level: 'A1',
			difficulty: 'easy',
			synonyms: ['grandma', 'granny'],
			antonyms: ['grandfather']
		}
	],
	'Food & Drink': [
		{
			word: 'apple',
			meaning: 'táo',
			englishMeaning: 'a round fruit with red or green skin',
			example: 'I eat an apple every day.',
			exampleVi: 'Tôi ăn một quả táo mỗi ngày.',
			pronunciation: '/ˈæpəl/',
			partOfSpeech: 'noun',
			partOfSpeechVi: 'DANH TỪ',
			level: 'A1',
			difficulty: 'easy',
			synonyms: [],
			antonyms: []
		},
		{
			word: 'water',
			meaning: 'nước',
			englishMeaning: 'a clear liquid that has no color, taste, or smell',
			example: 'I drink eight glasses of water daily.',
			exampleVi: 'Tôi uống tám cốc nước mỗi ngày.',
			pronunciation: '/ˈwɔːtər/',
			partOfSpeech: 'noun',
			partOfSpeechVi: 'DANH TỪ',
			level: 'A1',
			difficulty: 'easy',
			synonyms: ['H2O'],
			antonyms: []
		},
		{
			word: 'bread',
			meaning: 'bánh mì',
			englishMeaning: 'food made from flour, water, and yeast',
			example: 'I have bread and butter for breakfast.',
			exampleVi: 'Tôi ăn bánh mì và bơ cho bữa sáng.',
			pronunciation: '/bred/',
			partOfSpeech: 'noun',
			partOfSpeechVi: 'DANH TỪ',
			level: 'A1',
			difficulty: 'easy',
			synonyms: ['loaf'],
			antonyms: []
		},
		{
			word: 'coffee',
			meaning: 'cà phê',
			englishMeaning: 'a hot drink made from roasted coffee beans',
			example: 'I need coffee to wake up in the morning.',
			exampleVi: 'Tôi cần cà phê để thức dậy vào buổi sáng.',
			pronunciation: '/ˈkɔːfi/',
			partOfSpeech: 'noun',
			partOfSpeechVi: 'DANH TỪ',
			level: 'A1',
			difficulty: 'easy',
			synonyms: ['java'],
			antonyms: []
		},
		{
			word: 'restaurant',
			meaning: 'nhà hàng',
			englishMeaning: 'a place where people pay to eat meals',
			example: 'We went to a nice restaurant last night.',
			exampleVi: 'Chúng tôi đã đến một nhà hàng đẹp tối qua.',
			pronunciation: '/ˈrestərɑːnt/',
			partOfSpeech: 'noun',
			partOfSpeechVi: 'DANH TỪ',
			level: 'A2',
			difficulty: 'medium',
			synonyms: ['eatery', 'diner'],
			antonyms: []
		}
	],
	'Travel': [
		{
			word: 'airport',
			meaning: 'sân bay',
			englishMeaning: 'a place where aircraft take off and land',
			example: 'We arrived at the airport two hours early.',
			exampleVi: 'Chúng tôi đến sân bay sớm hai tiếng.',
			pronunciation: '/ˈerpɔːrt/',
			partOfSpeech: 'noun',
			partOfSpeechVi: 'DANH TỪ',
			level: 'A2',
			difficulty: 'easy',
			synonyms: ['airfield'],
			antonyms: []
		},
		{
			word: 'passport',
			meaning: 'hộ chiếu',
			englishMeaning: 'an official document for international travel',
			example: 'Don\'t forget to bring your passport.',
			exampleVi: 'Đừng quên mang hộ chiếu của bạn.',
			pronunciation: '/ˈpæspɔːrt/',
			partOfSpeech: 'noun',
			partOfSpeechVi: 'DANH TỪ',
			level: 'A2',
			difficulty: 'easy',
			synonyms: [],
			antonyms: []
		},
		{
			word: 'hotel',
			meaning: 'khách sạn',
			englishMeaning: 'a building where travelers can pay to stay overnight',
			example: 'We booked a hotel near the beach.',
			exampleVi: 'Chúng tôi đặt một khách sạn gần bãi biển.',
			pronunciation: '/hoʊˈtel/',
			partOfSpeech: 'noun',
			partOfSpeechVi: 'DANH TỪ',
			level: 'A1',
			difficulty: 'easy',
			synonyms: ['inn', 'motel'],
			antonyms: []
		},
		{
			word: 'luggage',
			meaning: 'hành lý',
			englishMeaning: 'bags and cases that you carry when traveling',
			example: 'My luggage is too heavy.',
			exampleVi: 'Hành lý của tôi quá nặng.',
			pronunciation: '/ˈlʌɡɪdʒ/',
			partOfSpeech: 'noun',
			partOfSpeechVi: 'DANH TỪ',
			level: 'A2',
			difficulty: 'medium',
			synonyms: ['baggage', 'suitcase'],
			antonyms: []
		},
		{
			word: 'vacation',
			meaning: 'kỳ nghỉ',
			englishMeaning: 'a period of time devoted to rest or pleasure',
			example: 'We had a wonderful vacation in Japan.',
			exampleVi: 'Chúng tôi đã có một kỳ nghỉ tuyệt vời ở Nhật Bản.',
			pronunciation: '/veɪˈkeɪʃən/',
			partOfSpeech: 'noun',
			partOfSpeechVi: 'DANH TỪ',
			level: 'A2',
			difficulty: 'medium',
			synonyms: ['holiday', 'break'],
			antonyms: ['work']
		}
	],
	'Work & Career': [
		{
			word: 'office',
			meaning: 'văn phòng',
			englishMeaning: 'a place where people work at desks',
			example: 'I work in an office downtown.',
			exampleVi: 'Tôi làm việc trong một văn phòng ở trung tâm thành phố.',
			pronunciation: '/ˈɔːfɪs/',
			partOfSpeech: 'noun',
			partOfSpeechVi: 'DANH TỪ',
			level: 'A1',
			difficulty: 'easy',
			synonyms: ['workplace'],
			antonyms: []
		},
		{
			word: 'manager',
			meaning: 'quản lý',
			englishMeaning: 'a person who controls or administers a business',
			example: 'My manager is very supportive.',
			exampleVi: 'Quản lý của tôi rất hỗ trợ.',
			pronunciation: '/ˈmænɪdʒər/',
			partOfSpeech: 'noun',
			partOfSpeechVi: 'DANH TỪ',
			level: 'B1',
			difficulty: 'medium',
			synonyms: ['supervisor', 'boss'],
			antonyms: ['employee']
		},
		{
			word: 'salary',
			meaning: 'lương',
			englishMeaning: 'money paid regularly for work',
			example: 'She negotiated a higher salary.',
			exampleVi: 'Cô ấy đã thương lượng để có mức lương cao hơn.',
			pronunciation: '/ˈsæləri/',
			partOfSpeech: 'noun',
			partOfSpeechVi: 'DANH TỪ',
			level: 'B1',
			difficulty: 'medium',
			synonyms: ['wage', 'pay'],
			antonyms: []
		},
		{
			word: 'meeting',
			meaning: 'cuộc họp',
			englishMeaning: 'a gathering of people for discussion',
			example: 'We have a team meeting at 3 PM.',
			exampleVi: 'Chúng tôi có một cuộc họp nhóm lúc 3 giờ chiều.',
			pronunciation: '/ˈmiːtɪŋ/',
			partOfSpeech: 'noun',
			partOfSpeechVi: 'DANH TỪ',
			level: 'A2',
			difficulty: 'easy',
			synonyms: ['conference', 'gathering'],
			antonyms: []
		},
		{
			word: 'interview',
			meaning: 'phỏng vấn',
			englishMeaning: 'a formal meeting to assess someone for a job',
			example: 'I have a job interview tomorrow.',
			exampleVi: 'Tôi có một cuộc phỏng vấn xin việc vào ngày mai.',
			pronunciation: '/ˈɪntərvjuː/',
			partOfSpeech: 'noun',
			partOfSpeechVi: 'DANH TỪ',
			level: 'B1',
			difficulty: 'medium',
			synonyms: [],
			antonyms: []
		}
	],
	'Health & Medicine': [
		{
			word: 'doctor',
			meaning: 'bác sĩ',
			englishMeaning: 'a person who treats sick people',
			example: 'I need to see a doctor about my headache.',
			exampleVi: 'Tôi cần gặp bác sĩ về cơn đau đầu của mình.',
			pronunciation: '/ˈdɑːktər/',
			partOfSpeech: 'noun',
			partOfSpeechVi: 'DANH TỪ',
			level: 'A1',
			difficulty: 'easy',
			synonyms: ['physician'],
			antonyms: ['patient']
		},
		{
			word: 'medicine',
			meaning: 'thuốc',
			englishMeaning: 'a substance used to treat illness',
			example: 'Take this medicine twice a day.',
			exampleVi: 'Uống thuốc này hai lần một ngày.',
			pronunciation: '/ˈmedɪsən/',
			partOfSpeech: 'noun',
			partOfSpeechVi: 'DANH TỪ',
			level: 'A2',
			difficulty: 'easy',
			synonyms: ['medication', 'drug'],
			antonyms: []
		},
		{
			word: 'hospital',
			meaning: 'bệnh viện',
			englishMeaning: 'a place where sick people are treated',
			example: 'She was taken to the hospital after the accident.',
			exampleVi: 'Cô ấy được đưa đến bệnh viện sau tai nạn.',
			pronunciation: '/ˈhɑːspɪtəl/',
			partOfSpeech: 'noun',
			partOfSpeechVi: 'DANH TỪ',
			level: 'A1',
			difficulty: 'easy',
			synonyms: ['clinic'],
			antonyms: []
		},
		{
			word: 'healthy',
			meaning: 'khỏe mạnh',
			englishMeaning: 'in good physical condition',
			example: 'Eating vegetables keeps you healthy.',
			exampleVi: 'Ăn rau củ giúp bạn khỏe mạnh.',
			pronunciation: '/ˈhelθi/',
			partOfSpeech: 'adjective',
			partOfSpeechVi: 'TÍNH TỪ',
			level: 'A1',
			difficulty: 'easy',
			synonyms: ['fit', 'well'],
			antonyms: ['sick', 'unhealthy']
		},
		{
			word: 'exercise',
			meaning: 'tập thể dục',
			englishMeaning: 'physical activity to stay fit',
			example: 'I exercise every morning.',
			exampleVi: 'Tôi tập thể dục mỗi sáng.',
			pronunciation: '/ˈeksərsaɪz/',
			partOfSpeech: 'noun/verb',
			partOfSpeechVi: 'DANH TỪ/ĐỘNG TỪ',
			level: 'A2',
			difficulty: 'medium',
			synonyms: ['workout', 'training'],
			antonyms: ['rest']
		}
	],
	'Technology': [
		{
			word: 'computer',
			meaning: 'máy tính',
			englishMeaning: 'an electronic device for processing data',
			example: 'I use my computer for work and entertainment.',
			exampleVi: 'Tôi sử dụng máy tính cho công việc và giải trí.',
			pronunciation: '/kəmˈpjuːtər/',
			partOfSpeech: 'noun',
			partOfSpeechVi: 'DANH TỪ',
			level: 'A1',
			difficulty: 'easy',
			synonyms: ['PC'],
			antonyms: []
		},
		{
			word: 'internet',
			meaning: 'mạng internet',
			englishMeaning: 'a global network of computers',
			example: 'The internet has changed how we communicate.',
			exampleVi: 'Internet đã thay đổi cách chúng ta giao tiếp.',
			pronunciation: '/ˈɪntərnet/',
			partOfSpeech: 'noun',
			partOfSpeechVi: 'DANH TỪ',
			level: 'A2',
			difficulty: 'easy',
			synonyms: ['web', 'net'],
			antonyms: []
		},
		{
			word: 'smartphone',
			meaning: 'điện thoại thông minh',
			englishMeaning: 'a mobile phone with computer features',
			example: 'My smartphone has many useful apps.',
			exampleVi: 'Điện thoại thông minh của tôi có nhiều ứng dụng hữu ích.',
			pronunciation: '/ˈsmɑːrtfoʊn/',
			partOfSpeech: 'noun',
			partOfSpeechVi: 'DANH TỪ',
			level: 'A2',
			difficulty: 'medium',
			synonyms: ['mobile phone'],
			antonyms: []
		},
		{
			word: 'software',
			meaning: 'phần mềm',
			englishMeaning: 'computer programs and applications',
			example: 'This software helps me edit photos.',
			exampleVi: 'Phần mềm này giúp tôi chỉnh sửa ảnh.',
			pronunciation: '/ˈsɔːftwer/',
			partOfSpeech: 'noun',
			partOfSpeechVi: 'DANH TỪ',
			level: 'B2',
			difficulty: 'medium',
			synonyms: ['program', 'application'],
			antonyms: ['hardware']
		},
		{
			word: 'artificial intelligence',
			meaning: 'trí tuệ nhân tạo',
			englishMeaning: 'computer systems that can perform tasks requiring human intelligence',
			example: 'Artificial intelligence is changing many industries.',
			exampleVi: 'Trí tuệ nhân tạo đang thay đổi nhiều ngành công nghiệp.',
			pronunciation: '/ˌɑːrtɪˈfɪʃəl ɪnˈtelɪdʒəns/',
			partOfSpeech: 'noun',
			partOfSpeechVi: 'DANH TỪ',
			level: 'B2',
			difficulty: 'hard',
			synonyms: ['AI'],
			antonyms: []
		}
	]
};

async function addVocabularyToTopics() {
	try {
		await connectDB();
		console.log('🔗 Connected to MongoDB');

		// Tạo một user giả để test (trong thực tế sẽ lấy từ user thật)
		const testUserId = new mongoose.Types.ObjectId();
		const testFirebaseUid = 'test-user-123';

		let totalAdded = 0;

		for (const [topicName, vocabularies] of Object.entries(vocabularyData)) {
			console.log(`\n📚 Processing topic: ${topicName}`);
			
			// Tìm topic trong database
			const topic = await Topic.findOne({ name: topicName });
			if (!topic) {
				console.log(`⚠️ Topic "${topicName}" not found, skipping...`);
				continue;
			}

			console.log(`✅ Found topic: ${topic.nameVi} (${topic.name})`);

			// Thêm từng từ vựng
			for (const vocabData of vocabularies) {
				try {
					// Kiểm tra xem từ đã tồn tại chưa
					const existingVocab = await Vocabulary.findOne({
						word: vocabData.word.toLowerCase(),
						topicId: topic._id
					});

					if (existingVocab) {
						console.log(`   ⏭️  "${vocabData.word}" already exists, skipping...`);
						continue;
					}

					// Tạo từ vựng mới
					const vocabulary = new Vocabulary({
						userId: testUserId,
						firebaseUid: testFirebaseUid,
						word: vocabData.word.toLowerCase(),
						meaning: vocabData.meaning,
						englishMeaning: vocabData.englishMeaning,
						example: vocabData.example,
						exampleVi: vocabData.exampleVi,
						pronunciation: vocabData.pronunciation,
						partOfSpeech: vocabData.partOfSpeech,
						partOfSpeechVi: vocabData.partOfSpeechVi,
						level: vocabData.level,
						difficulty: vocabData.difficulty,
						synonyms: vocabData.synonyms,
						antonyms: vocabData.antonyms,
						topicId: topic._id,
						topicName: topic.name,
						source: 'topic-initialization',
						isSaved: true
					});

					await vocabulary.save();
					console.log(`   ✅ Added "${vocabData.word}" -> "${vocabData.meaning}"`);
					totalAdded++;

				} catch (error: any) {
					console.log(`   ❌ Error adding "${vocabData.word}": ${error.message}`);
				}
			}
		}

		console.log(`\n🎉 Successfully added ${totalAdded} vocabulary words to topics!`);

		// Hiển thị thống kê
		console.log('\n📊 Topic Statistics:');
		const topics = await Topic.find({ isActive: true }).sort({ sortOrder: 1 });
		for (const topic of topics) {
			const count = await Vocabulary.countDocuments({ topicId: topic._id });
			console.log(`${topic.icon} ${topic.nameVi}: ${count} từ`);
		}

		process.exit(0);
	} catch (error) {
		console.error('❌ Error adding vocabulary to topics:', error);
		process.exit(1);
	}
}

addVocabularyToTopics();
