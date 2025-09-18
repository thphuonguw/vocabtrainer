#!/bin/bash

echo "🔍 Checking English Vocabulary Learning System..."

# Check if Node.js is installed
echo "1. Checking Node.js..."
if command -v node &> /dev/null; then
    echo "✅ Node.js version: $(node --version)"
else
    echo "❌ Node.js is not installed"
    exit 1
fi

# Check if npm is installed
echo "2. Checking npm..."
if command -v npm &> /dev/null; then
    echo "✅ npm version: $(npm --version)"
else
    echo "❌ npm is not installed"
    exit 1
fi

# Check server dependencies
echo "3. Checking server dependencies..."
cd server
if [ -f "package.json" ]; then
    echo "✅ Server package.json found"
    if [ -d "node_modules" ]; then
        echo "✅ Server node_modules found"
    else
        echo "⚠️ Server node_modules not found, installing..."
        npm install
    fi
else
    echo "❌ Server package.json not found"
    exit 1
fi

# Check frontend dependencies
echo "4. Checking frontend dependencies..."
cd ../frontend
if [ -f "package.json" ]; then
    echo "✅ Frontend package.json found"
    if [ -d "node_modules" ]; then
        echo "✅ Frontend node_modules found"
    else
        echo "⚠️ Frontend node_modules not found, installing..."
        npm install
    fi
else
    echo "❌ Frontend package.json not found"
    exit 1
fi

# Check environment files
echo "5. Checking environment configuration..."
cd ../server
if [ -f ".env" ]; then
    echo "✅ Server .env file found"
else
    echo "⚠️ Server .env file not found"
    echo "Please create .env file with required variables"
fi

echo "6. Checking key files..."
# Check important files
files=(
    "server/src/models/Topic.ts"
    "server/src/models/Vocabulary.ts"
    "server/src/controller/topicController.ts"
    "server/src/routes/topics.ts"
    "server/src/scripts/initTopics.ts"
    "frontend/src/pages/TopicLearning.tsx"
)

cd ..
for file in "${files[@]}"; do
    if [ -f "$file" ]; then
        echo "✅ $file exists"
    else
        echo "❌ $file missing"
    fi
done

echo ""
echo "🎯 System check completed!"
echo ""
echo "To start the system:"
echo "1. cd server && npx ts-node src/scripts/initTopics.ts"
echo "2. cd server && npm run dev"
echo "3. cd frontend && npm run dev (in another terminal)"
```

## Các bước khắc phục:

### 1. **Đảm bảo cài đặt dependencies:**
```bash
<code_block_to_apply_changes_from>
```

### 2. **Kiểm tra file .env trong server:**
```env
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
NODE_ENV=development
```

### 3. **Chạy script khởi tạo chủ đề:**
```bash
cd server
npx ts-node src/scripts/initTopics.ts
```

### 4. **Khởi động server:**
```bash
cd server
npm run dev
```

### 5. **Khởi động frontend (terminal mới):**
```bash
cd frontend
npm run dev
```

### 6. **Kiểm tra console logs:**
- Mở Developer Tools (F12) trong browser
- Kiểm tra tab Console và Network
- Truy cập `http://localhost:5173/hoc-theo-chu-de`

**Hãy cho tôi biết:**
1. Bạn đã chạy script khởi tạo chưa?
2. Server có khởi động thành công không?
3. Có thông báo lỗi nào trong console không?
4. URL bạn đang truy cập là gì?

Tôi sẽ giúp bạn debug cụ thể dựa trên thông tin này!