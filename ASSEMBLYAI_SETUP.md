# 🎤 Cấu hình AssemblyAI cho chức năng phát âm

## 🚀 Giới thiệu

Chức năng phát âm sử dụng [AssemblyAI](https://www.assemblyai.com/) - một dịch vụ AI chuyên về speech-to-text với độ chính xác cao và hỗ trợ tốt cho phát âm tiếng Anh.

## 🔧 Cài đặt và cấu hình

### Bước 1: Tạo tài khoản AssemblyAI

1. Truy cập [AssemblyAI](https://www.assemblyai.com/)
2. Đăng ký tài khoản miễn phí
3. Vào **Dashboard** để lấy API key

### Bước 2: Lấy API Key

1. Đăng nhập vào [AssemblyAI Dashboard](https://app.assemblyai.com/)
2. Vào **API Keys** section
3. Copy **API Key** của bạn

### Bước 3: Cấu hình môi trường

Thêm vào file `.env` trong thư mục `server/`:

```env
# AssemblyAI Configuration
ASSEMBLYAI_API_KEY=your-assemblyai-api-key-here

# Gemini AI (cho phân tích phát âm)
GEMINI_API_KEY=your-gemini-api-key-here
```

### Bước 4: Kiểm tra cấu hình

Chạy server và kiểm tra log:

```bash
cd server
npm run dev
```

Nếu cấu hình đúng, bạn sẽ thấy:
```
✅ AssemblyAI API key found, pronunciation scoring enabled
```

## 🎯 Tính năng chính

### ✨ **Speech-to-Text chính xác**
- Sử dụng model mới nhất của AssemblyAI
- Hỗ trợ nhiều format audio (MP3, WAV, WEBM, etc.)
- Độ chính xác cao cho tiếng Anh

### 🧠 **AI Phân tích phát âm**
- Sử dụng Gemini AI để phân tích chi tiết
- Đưa ra gợi ý cải thiện cụ thể
- Phân tích trọng âm, nhịp điệu, ngữ điệu

### 📊 **Thống kê tiến bộ**
- Theo dõi điểm số qua thời gian
- Phân tích từ luyện nhiều nhất
- Biểu đồ tiến bộ 7 ngày gần nhất

## 🔌 API Endpoints

### POST `/api/pronunciation/score`
Chấm điểm phát âm cho một từ

**Request:**
```javascript
const formData = new FormData();
formData.append('word', 'hello');
formData.append('audio', audioFile);

fetch('/api/pronunciation/score', {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${token}`
  },
  body: formData
});
```

**Response:**
```json
{
  "success": true,
  "data": {
    "scoreId": "64f1a2b3c4d5e6f7g8h9i0j1",
    "word": "hello",
    "accuracy": 85,
    "transcript": "hello",
    "confidence": 0.95,
    "feedback": "Phát âm tốt! Hãy chú ý đến trọng âm ở âm tiết đầu.",
    "overallRating": "good",
    "attempts": 3,
    "bestScore": 90
  }
}
```

## 💰 Chi phí

### AssemblyAI Pricing
- **Free Tier**: 5 giờ audio/tháng
- **Starter**: $0.00065/phút (khoảng $0.04/giờ)
- **Professional**: $0.0004/phút (khoảng $0.024/giờ)

### Gemini AI Pricing
- **Free Tier**: 15 requests/phút
- **Paid**: $0.0005/1K characters

## 🎯 Cách sử dụng

### 1. Luyện phát âm từ vựng
1. Vào trang **"Học từ vựng"**
2. Tìm từ muốn luyện phát âm
3. Nhấn nút **🎤 Luyện phát âm** (icon microphone xanh)
4. Chọn phương thức:
   - **Ghi âm**: Sử dụng microphone
   - **Upload**: Tải file audio lên
5. Phát âm từ và nhận kết quả chấm điểm

### 2. Xem thống kê
1. Vào menu **"Phát âm"** từ navbar
2. Xem tổng quan tiến bộ
3. Phân tích chi tiết theo từng từ

## 🔧 Troubleshooting

### Lỗi thường gặp

**1. "Thiếu ASSEMBLYAI_API_KEY"**
- Kiểm tra file `.env` có đúng API key không
- Restart server sau khi thêm API key

**2. "Lỗi nhận diện giọng nói"**
- Kiểm tra kết nối internet
- Thử với file audio khác
- Kiểm tra format audio có được hỗ trợ không

**3. "Không có quyền truy cập microphone"**
- Cấp quyền microphone cho trình duyệt
- Sử dụng tính năng upload file thay thế

### Debug mode

Thêm vào `.env` để bật debug:
```env
DEBUG=pronunciation:*
```

## 🚀 Tính năng nâng cao

### Word Timestamps
AssemblyAI cung cấp thông tin chi tiết về thời gian phát âm từng từ:

```json
{
  "wordTimestamps": [
    {
      "word": "hello",
      "start": 0.5,
      "end": 1.2,
      "confidence": 0.95
    }
  ]
}
```

### Enhanced Models
Sử dụng model nâng cao cho độ chính xác cao hơn:
- `latest_long`: Cho audio dài
- `enhanced`: Cho chất lượng cao hơn

## 📞 Hỗ trợ

Nếu gặp vấn đề:
1. Kiểm tra [AssemblyAI Documentation](https://www.assemblyai.com/docs)
2. Xem log server để debug
3. Thử với file audio mẫu trước

## 🔗 Liên kết hữu ích

- [AssemblyAI Dashboard](https://app.assemblyai.com/)
- [AssemblyAI Documentation](https://www.assemblyai.com/docs)
- [AssemblyAI Pricing](https://www.assemblyai.com/pricing)
- [Gemini AI Documentation](https://ai.google.dev/docs)
