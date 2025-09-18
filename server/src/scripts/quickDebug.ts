import express from 'express';
import cors from 'cors';

const app = express();

// Enable CORS cho tất cả origins trong development
app.use(cors({
  origin: true,
  credentials: true
}));

app.use(express.json());

// Test endpoint đơn giản
app.get('/test', (req, res) => {
  res.json({
    success: true,
    message: 'Server is working!',
    timestamp: new Date().toISOString()
  });
});

// Test topics endpoint (không cần auth)
app.get('/api/topics/test', (req, res) => {
  res.json({
    success: true,
    data: {
      topics: [
        {
          _id: 'test1',
          name: 'Test Topic',
          nameVi: 'Chủ đề test',
          icon: '📚',
          color: '#3B82F6',
          vocabularyCount: 5
        }
      ],
      total: 1
    }
  });
});

const PORT = 3001; // Sử dụng port khác để test

app.listen(PORT, () => {
  console.log(`🧪 Debug server running on http://localhost:${PORT}`);
  console.log(`Test: http://localhost:${PORT}/test`);
  console.log(`Topics test: http://localhost:${PORT}/api/topics/test`);
});
