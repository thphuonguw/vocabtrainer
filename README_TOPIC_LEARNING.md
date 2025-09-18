# 🎯 Chức năng Học từ vựng theo chủ đề

## Tổng quan

Chức năng học từ vựng theo chủ đề cho phép người dùng học từ vựng tiếng Anh được phân loại theo các chủ đề cụ thể với hỗ trợ AI, theo dõi tiến độ và nhiều chế độ học tập khác nhau.

## ✨ Tính năng chính

### 🎨 Frontend
- **Trang danh sách chủ đề**: Grid hiển thị các chủ đề với icon, màu sắc, tiến độ
- **Trang chi tiết chủ đề**: 3 chế độ học tập (Flashcard, Danh sách, Quiz)
- **Flashcard tương tác**: Lật thẻ, phát âm, đánh dấu trạng thái
- **Theo dõi tiến độ**: Progress bar, thống kê chi tiết
- **Bộ lọc và tìm kiếm**: Theo level, độ khó, từ khóa
- **Audio phát âm**: Tích hợp âm thanh từ Dictionary API

### 🔧 Backend
- **API RESTful**: Đầy đủ CRUD operations với Swagger docs
- **Authentication**: JWT token cho tất cả endpoints
- **Progress tracking**: Spaced repetition algorithm
- **AI Integration**: 
  - Dictionary API cho định nghĩa và phát âm
  - DeepL cho dịch thuật Anh-Việt
  - Groq AI cho phân loại và gợi ý từ vựng
- **Cron job**: Tự động cập nhật từ vựng hằng ngày
- **MongoDB**: Models tối ưu với indexes

## 🏗️ Kiến trúc

### Models
```typescript
Topic: {
  name, nameVi, description, icon, color, level, difficulty,
  vocabularyCount, tags, isActive, sortOrder
}

Vocabulary: {
  topicId, word, phonetic, audioUrl, meanings[],
  synonyms[], antonyms[], level, difficulty, source
}

UserProgress: {
  userId, topicId, vocabularyProgress: Map<word, {
    status, lastReviewed, correctAttempts, nextReviewDate
  }>, completionPercentage, streakDays
}
```

### Services
- **dictionaryApiService**: Lấy định nghĩa từ Dictionary API
- **deeplTranslationService**: Dịch Anh-Việt với DeepL
- **groqTopicCategorizerService**: AI phân loại và gợi ý từ Groq
- **vocabularyGenerationService**: Pipeline tạo từ vựng tự động
- **dailyVocabularyUpdateService**: Cron job cập nhật hằng ngày

### API Endpoints
```
GET    /api/topics                     - Lấy danh sách chủ đề
GET    /api/topics/:id/vocabulary      - Lấy từ vựng theo chủ đề  
GET    /api/topics/:id/progress        - Lấy tiến độ học tập
GET    /api/topics/:id/review          - Lấy từ cần ôn tập
POST   /api/topics/progress/update     - Cập nhật tiến độ
POST   /api/topics                     - Tạo chủ đề mới (Admin)
POST   /api/topics/:id/generate        - Tạo từ vựng cho chủ đề
```

## 🚀 Setup và Chạy

### 1. Environment Variables
```bash
# Backend (.env)
DEEPL_API_KEY=your_deepl_key
GROQ_API_KEY=your_groq_key
MONGODB_URI=mongodb://localhost:27017/english-vocab

# Cron job settings
DAILY_VOCAB_UPDATE_ENABLED=true
DAILY_VOCAB_CRON=0 2 * * *
WORDS_PER_TOPIC_PER_DAY=3
MAX_WORDS_PER_TOPIC=100
```

### 2. Khởi tạo dữ liệu
```bash
# Chạy seed script
cd server
npm run seed:topics

# Hoặc chạy thủ công
npx ts-node src/scripts/seedTopics.ts
```

### 3. Chạy ứng dụng
```bash
# Backend
cd server
npm run dev

# Frontend
cd frontend  
npm run dev
```

### 4. Test API
```bash
# Test tất cả endpoints
cd server
TEST_TOKEN=your_jwt_token npm run test:topics

# Hoặc chạy thủ công
TEST_TOKEN=your_jwt_token npx ts-node src/scripts/testTopicAPI.ts
```

## 📊 Dữ liệu mẫu

Hệ thống được seed với 8 chủ đề cơ bản:
1. **Gia đình & các mối quan hệ** 👨‍👩‍👧‍👦 (A1, Cơ bản)
2. **Thức ăn & nấu ăn** 🍳 (A1, Cơ bản)  
3. **Du lịch & giao thông** ✈️ (A2, Cơ bản)
4. **Công việc & sự nghiệp** 💼 (B1, Trung bình)
5. **Sức khỏe & thể dục** 🏥 (A2, Trung bình)
6. **Giáo dục & học tập** 🎓 (B1, Trung bình)
7. **Công nghệ & Internet** 💻 (B2, Trung bình)
8. **Thiên nhiên & môi trường** 🌳 (A2, Cơ bản)

Mỗi chủ đề có 15-20 từ vựng seed ban đầu, sau đó tự động mở rộng qua cron job.

## 🔄 Workflow học tập

1. **Chọn chủ đề**: User browse và chọn chủ đề quan tâm
2. **Chế độ Flashcard**: 
   - Hiển thị từ vựng → User đoán nghĩa
   - Lật thẻ xem đáp án → Đánh dấu "Đã nhớ" hoặc "Ôn lại"
   - Hệ thống cập nhật progress và lên lịch spaced repetition
3. **Chế độ Danh sách**: Xem tất cả từ vựng với filter/search
4. **Progress tracking**: Real-time update completion percentage

## 🎯 Spaced Repetition Algorithm

- **Learning**: Từ mới, hiển thị thường xuyên
- **Review**: Từ đã học nhưng cần ôn, interval tăng dần (1, 3, 7, 14, 30 ngày)
- **Mastered**: Từ đã thuộc, ít hiển thị, interval dài

## 🤖 AI Integration

### Dictionary API
- Lấy định nghĩa, phát âm, ví dụ từ https://dictionaryapi.dev
- Tự động extract phonetic và audio URL
- Fallback graceful khi API không khả dụng

### DeepL Translation  
- Dịch definition và example từ Anh sang Việt
- Batch processing để tối ưu API calls
- Support cả free và paid tiers

### Groq AI
- Phân loại từ vựng vào chủ đề phù hợp
- Gợi ý từ vựng mới cho mỗi chủ đề
- Generate topic ideas mới

## 🕐 Cron Job

Daily vocabulary update chạy lúc 2AM mỗi ngày:
- Duyệt qua tất cả active topics
- Thêm 3-5 từ vựng mới cho mỗi chủ đề (tối đa 100 từ/chủ đề)
- Sử dụng Groq AI để gợi ý từ phù hợp
- Log chi tiết và error handling

## 📱 UI/UX Features

- **Responsive design**: Mobile-first approach
- **Loading states**: Skeleton và spinner animations  
- **Error handling**: Toast notifications
- **Accessibility**: ARIA labels, keyboard navigation
- **Performance**: Lazy loading, pagination
- **Visual feedback**: Progress bars, status badges, hover effects

## 🔧 Customization

### Thêm chủ đề mới
```typescript
// Chỉnh sửa server/src/scripts/seedTopics.ts
const newTopic = {
  name: 'Sports & Recreation',
  nameVi: 'Thể thao & Giải trí', 
  icon: '⚽',
  color: '#FF6B6B',
  level: 'A2',
  difficulty: 'beginner',
  initialWords: ['football', 'basketball', 'swimming', ...]
};
```

### Tuỳ chỉnh cron job
```bash
# Thay đổi tần suất cập nhật
DAILY_VOCAB_CRON=0 */6 * * *  # Mỗi 6 tiếng
WORDS_PER_TOPIC_PER_DAY=5     # 5 từ mỗi lần
```

### Custom UI theme
```css
/* Chỉnh sửa màu sắc trong Tailwind config */
colors: {
  primary: { 500: '#your-color' }
}
```

## 🐛 Troubleshooting

### Lỗi API không hoạt động
- Kiểm tra API keys (DEEPL_API_KEY, GROQ_API_KEY)
- Verify MongoDB connection
- Check JWT token validity

### Cron job không chạy  
- Set `DAILY_VOCAB_UPDATE_ENABLED=true`
- Verify cron expression format
- Check server logs for errors

### Frontend không load dữ liệu
- Verify API endpoint URLs
- Check browser network tab for 401/403 errors  
- Ensure user is logged in with valid token

## 🚀 Roadmap

- [ ] Quiz mode implementation trong TopicDetail
- [ ] Offline support với Service Worker
- [ ] Voice recognition cho pronunciation practice
- [ ] Social features (chia sẻ tiến độ, leaderboard)
- [ ] Custom topic creation cho users
- [ ] Export/import progress data
- [ ] Advanced spaced repetition với SuperMemo 2 algorithm

---

**Phát triển bởi**: AI Assistant  
**Ngày tạo**: September 2025  
**Phiên bản**: 1.0.0




