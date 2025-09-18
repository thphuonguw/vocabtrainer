# Hướng dẫn tích hợp NewsAPI

## 1. Đăng ký NewsAPI

1. Truy cập [NewsAPI.org](https://newsapi.org/)
2. Đăng ký tài khoản miễn phí
3. Lấy API key từ dashboard

## 2. Cấu hình Environment Variables

Thêm vào file `.env` của server:

```env
NEWS_API_KEY=your_newsapi_key_here
```

## 3. Các tính năng đã tích hợp

### Backend APIs

- `GET /api/news/latest` - Lấy tin tức mới nhất
- `GET /api/news/topic/:topic` - Lấy tin tức theo chủ đề
- `GET /api/news/category/:category` - Lấy tin tức theo danh mục
- `GET /api/news/search` - Tìm kiếm tin tức
- `POST /api/news/analyze-vocabulary` - Phân tích từ vựng từ bài báo
- `POST /api/news/generate-quiz` - Tạo quiz từ từ vựng
- `POST /api/news/generate-flashcards` - Tạo flashcards
- `POST /api/news/assess-difficulty` - Đánh giá độ khó bài báo
- `GET /api/news/sources` - Lấy danh sách nguồn tin

### Frontend Features

- **Giao diện đẹp**: Modal với gradient background, animation mượt mà
- **Tìm kiếm tin tức**: Theo chủ đề, danh mục, từ khóa
- **Highlight từ vựng**: Tự động highlight các từ quan trọng trong bài báo
- **Click để xem chi tiết**: Click vào từ để xem định nghĩa, phát âm, ví dụ
- **Phân tích AI**: Sử dụng Gemini AI để phân tích từ vựng
- **Lưu từ vựng**: Lưu từ vào bộ sưu tập cá nhân
- **Responsive**: Tối ưu cho mobile và desktop

## 4. Cách sử dụng

1. Truy cập `/hoc-tu-tin-tuc` trên website
2. Chọn bài báo từ danh sách bên trái
3. Click "Phân tích từ vựng" để AI phân tích
4. Click vào các từ được highlight để xem chi tiết
5. Lưu từ vựng quan trọng vào bộ sưu tập

## 5. Cấu trúc dữ liệu

### NewsArticle
```typescript
interface NewsArticle {
  id: string;
  title: string;
  description: string;
  content: string;
  source: string;
  publishedAt: string;
  url: string;
  urlToImage: string | null;
  wordCount: number;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  estimatedReadTime: number;
}
```

### VocabularyItem
```typescript
interface VocabularyItem {
  word: string;
  definition: string;
  pronunciation: string;
  partOfSpeech: string;
  cefrLevel: 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';
  difficulty: 'easy' | 'medium' | 'hard';
  context: string;
  example: string;
  synonyms: string[];
  antonyms: string[];
  relatedWords: string[];
  frequency: number;
  position: number;
}
```

## 6. Tính năng nâng cao

### Highlight từ vựng
- Tự động highlight các từ quan trọng trong nội dung bài báo
- Click để xem chi tiết từ vựng
- Hover effect mượt mà

### AI Analysis
- Sử dụng Gemini AI để phân tích từ vựng
- Đánh giá độ khó theo CEFR (A1-C2)
- Cung cấp định nghĩa, phát âm, ví dụ
- Tìm từ đồng nghĩa, trái nghĩa

### Responsive Design
- Tối ưu cho mobile và desktop
- Layout linh hoạt theo kích thước màn hình
- Touch-friendly cho mobile

## 7. Lưu ý

- NewsAPI có giới hạn 1000 requests/ngày cho tài khoản miễn phí
- Cần API key hợp lệ để sử dụng
- Một số nguồn tin có thể không có hình ảnh
- Nội dung được làm sạch tự động (loại bỏ HTML tags)

## 8. Troubleshooting

### Lỗi "NEWS_API_KEY không được cấu hình"
- Kiểm tra file .env có chứa NEWS_API_KEY
- Restart server sau khi thêm environment variable

### Lỗi "Lỗi khi lấy tin tức từ NewsAPI"
- Kiểm tra API key có hợp lệ
- Kiểm tra kết nối internet
- Kiểm tra giới hạn requests

### Không có tin tức hiển thị
- Kiểm tra tham số tìm kiếm
- Thử với chủ đề khác
- Kiểm tra logs server để xem lỗi chi tiết


