import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import { setupSwagger } from "./config/swagger";
import "./config/firebase"; // Import để khởi tạo Firebase

// Import middleware
import { errorHandler, requestId } from "./middleware/errorHandler";
import { generalLimiter } from "./middleware/rateLimiter";
import authRoutes from "./routes/auth";
import textAnalysisRoutes from "./routes/textAnalysis";
import vocabularyRoutes from "./routes/vocabulary";
import translationRoutes from "./routes/translation";
import flashcardRoutes from "./routes/flashcards";
import quizRoutes from "./routes/quiz";
import pronunciationRoutes from "./routes/pronunciation";
import newsRoutes from "./routes/news";
import dictionaryRoutes from "./routes/dictionary";
import topicsRouter from './routes/topics';
import recommendationsRouter from './routes/recommendations';
import aiVocabularyRouter from './routes/aiVocabulary';
import notebookRouter from './routes/notebook';
import adminRoutes from './routes/admin';
import userRoutes from './routes/user';

const app = express();

// Trust proxy for accurate IP addresses
app.set('trust proxy', 1);

// Request ID middleware (should be first)
app.use(requestId);

// Simple logging middleware
app.use((req, res, next) => {
  console.log(`${req.method} ${req.url} - ${new Date().toISOString()}`);
  next();
});

// Security middleware
app.use(helmet());

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(cookieParser());

// Rate limiting
app.use(generalLimiter);

// Preflight được xử lý bởi cors() bên dưới

const allowedOrigins = [
  'http://localhost:3000',
  'http://localhost:5173',
  'http://127.0.0.1:3000',
  'http://127.0.0.1:5173'
];

app.use(cors({
  origin: (origin, callback) => {
    // Cho phép requests không có origin (mobile apps, Postman, etc.)
    if (!origin) return callback(null, true);
    
    if (allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    
    // Trong development, cho phép tất cả localhost
    if (process.env.NODE_ENV === 'development' && origin.includes('localhost')) {
      return callback(null, true);
    }
    
    callback(new Error('Not allowed by CORS'));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'Accept', 'Origin'],
  exposedHeaders: ['Content-Length', 'X-Requested-With'],
  optionsSuccessStatus: 200, // Để hỗ trợ legacy browsers
  preflightContinue: false // Để Express xử lý preflight
}));

// Tăng cache cho preflight để giảm OPTIONS dồn dập
app.use((req, res, next) => {
  if (req.method === 'OPTIONS') {
    res.setHeader('Access-Control-Max-Age', '600'); // 10 phút
  }
  next();
});

// Health check endpoints
app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "English Vocabulary API is running!",
    timestamp: new Date().toISOString(),
    version: process.env.API_VERSION || "1.0.0"
  });
});

app.get("/health", (req, res) => {
  res.json({
    success: true,
    status: "healthy",
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    memory: process.memoryUsage(),
    environment: process.env.NODE_ENV || "development"
  });
});

app.get("/healthz", (req, res) => {
  res.status(200).send("OK");
});

app.get("/readyz", (req, res) => {
  res.status(200).send("Ready");
});

app.get('/api/health/firebase', async (req, res) => {
  try {
    // Import Firebase admin sau khi đã khởi tạo
    const { adminDb } = await import('./config/firebase');
    const admin = await import('firebase-admin');
    
    const ref = adminDb.collection('_health').doc('ping');
    await ref.set({ ping: 'pong', at: admin.default.firestore.FieldValue.serverTimestamp() }, { merge: true });
    const snap = await ref.get();
    res.json({
      success: true,
      exists: snap.exists,
      data: snap.data(),
      projectId: process.env.FIREBASE_PROJECT_ID || (admin.default.app()?.options as any)?.projectId || null
    });
  } catch (e: any) {
    console.error('[health] firebase error', e);
    res.status(500).json({ success: false, message: e.message || 'Firebase error' });
  }
});

app.get('/api/debug/firebase', async (req, res) => {
  try {
    const admin = await import('firebase-admin');
    const app = admin.default.app();
    const options = app?.options;
    res.json({
      success: true,
      appInitialized: !!app,
      projectId: options?.projectId,
      databaseURL: options?.databaseURL,
      storageBucket: options?.storageBucket,
      env: {
        FIREBASE_PROJECT_ID: !!process.env.FIREBASE_PROJECT_ID,
        FIREBASE_CLIENT_EMAIL: !!process.env.FIREBASE_CLIENT_EMAIL,
        FIREBASE_PRIVATE_KEY: !!process.env.FIREBASE_PRIVATE_KEY,
        GOOGLE_APPLICATION_CREDENTIALS: process.env.GOOGLE_APPLICATION_CREDENTIALS || 'not set'
      }
    });
  } catch (e: any) {
    res.status(500).json({ success: false, message: e.message });
  }
});

app.use('/api/auth', authRoutes);
app.use('/api/text-analysis', textAnalysisRoutes as any);
app.use('/api/vocabulary', vocabularyRoutes as any);
app.use('/api/translate', translationRoutes);
app.use('/api/flashcards', flashcardRoutes as any);
app.use('/api/quiz', quizRoutes);
app.use('/api/pronunciation', pronunciationRoutes);
app.use('/api/news', newsRoutes);
app.use('/api/dictionary', dictionaryRoutes);
app.use('/api/topics', topicsRouter);
app.use('/api/recommendations', recommendationsRouter);
app.use('/api/ai-vocabulary', aiVocabularyRouter);
app.use('/api/notebook', notebookRouter);
app.use('/api/admin', adminRoutes);
app.use('/api/user', userRoutes);

// Setup Swagger documentation
setupSwagger(app);

// Global error handler (should be last middleware)
app.use(errorHandler);

// Handle 404 routes
app.use((req, res) => {
  console.log(`Route not found: ${req.method} ${req.originalUrl}`);
  
  res.status(404).json({
    success: false,
    message: 'Route not found',
    path: req.originalUrl,
    method: req.method,
    timestamp: new Date().toISOString()
  });
});

console.log('Application middleware setup completed');

export default app;

