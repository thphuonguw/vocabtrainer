# English Vocabulary App - Frontend

Ứng dụng học từ vựng tiếng Anh với các tính năng:

## ✨ Tính năng chính

- **Phân tích từ vựng**: Trích xuất và phân tích từ vựng từ văn bản
- **Từ điển thông minh**: Tra cứu từ vựng với phát âm, nghĩa, ví dụ
- **Quiz tương tác**: Tạo và làm quiz từ vựng theo chủ đề
- **Luyện phát âm**: Ghi âm và đánh giá phát âm với AI
- **Thống kê học tập**: Theo dõi tiến độ học tập cá nhân
- **Dark mode**: Giao diện tối ưu cho mọi thời điểm

## 🚀 Cài đặt

```bash
# Cài đặt dependencies
npm install

# Chạy development server
npm run dev

# Build cho production
npm run build
```

## 🛠️ Công nghệ sử dụng

- **React 18** với TypeScript
- **Vite** - Build tool nhanh
- **Tailwind CSS** - Styling
- **Recharts** - Biểu đồ thống kê
- **Lucide React** - Icons
- **React Router DOM** - Routing

## 📱 Responsive Design

Ứng dụng được thiết kế responsive, tối ưu cho:
- Desktop (1024px+)
- Tablet (768px - 1023px)  
- Mobile (320px - 767px)

## 🎨 Theme

Hỗ trợ Dark mode và Light mode với CSS variables, tự động lưu preference của người dùng.

## 📊 Thống kê

- Thống kê từ vựng học hôm nay
- Biểu đồ tiến độ theo ngày
- Thống kê quiz và phát âm
- Danh sách từ vựng đã học

## 🔧 Environment Variables

Tạo file `.env.local`:

```env
VITE_API_BASE_URL=http://localhost:3000/api
VITE_FIREBASE_API_KEY=your_firebase_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your_project_id
```

## 📝 Scripts

- `npm run dev` - Chạy development server
- `npm run build` - Build production
- `npm run preview` - Preview build
- `npm run lint` - Chạy ESLint
