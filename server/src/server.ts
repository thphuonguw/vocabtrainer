import dotenv from "dotenv";
import https from "https";
import http from "http";
import fs from "fs";
import path from "path";

dotenv.config();

import app from "./app";
import connectDB from "./config/database";
import "./models/UserProgress";
import { dailyVocabularyUpdateService } from './scripts/dailyVocabularyUpdate';

// Connect to MongoDB
connectDB();

const PORT = process.env.PORT || 3000;
const NODE_ENV = process.env.NODE_ENV || 'development';

// Create server with HTTPS in production
let runningServer: http.Server | https.Server | null = null;

if (NODE_ENV === 'production' && process.env.SSL_CERT_PATH && process.env.SSL_KEY_PATH) {
  try {
    const privateKey = fs.readFileSync(process.env.SSL_KEY_PATH, 'utf8');
    const certificate = fs.readFileSync(process.env.SSL_CERT_PATH, 'utf8');

    const credentials = {
      key: privateKey,
      cert: certificate,
      ...(process.env.SSL_CHAIN_PATH && {
        ca: fs.readFileSync(process.env.SSL_CHAIN_PATH, 'utf8')
      })
    };

    const httpsServer = https.createServer(credentials, app);

    // Thiết lập keep-alive để tránh reset kết nối sớm
    httpsServer.keepAliveTimeout = 65000; // 65s
    httpsServer.headersTimeout = 66000;   // 66s

    httpsServer.listen(PORT, () => {
      console.log(`🚀 HTTPS Server is running on port ${PORT}`);
      console.log(`📱 Environment: ${NODE_ENV}`);
      console.log(`🔒 SSL/TLS enabled`);
    });
    runningServer = httpsServer;

    // Redirect HTTP to HTTPS
    const httpApp = require('express')();
    httpApp.get('*', (req: any, res: any) => {
      const host = req.headers.host?.replace(/:\d+$/, `:${PORT}`);
      res.redirect(301, `https://${host}${req.url}`);
    });

    http.createServer(httpApp).listen(80, () => {
      console.log('🔀 HTTP Redirect server is running on port 80');
    });

  } catch (error) {
    console.error('❌ Error creating HTTPS server:', error);
    console.log('🔄 Fallback to HTTP server...');

    // Fallback to HTTP
    const httpServer = http.createServer(app);
    // Thiết lập keep-alive cho fallback HTTP
    httpServer.keepAliveTimeout = 65000;
    httpServer.headersTimeout = 66000;

    httpServer.listen(PORT, () => {
      console.log(`🚀 HTTP Server is running on port ${PORT}`);
      console.log(`📱 Environment: ${NODE_ENV}`);
      console.log(`⚠️  Production mode but no SSL certificate`);
    });
    runningServer = httpServer;
  }
} else {
  // Development or no SSL certificate
  const httpServer = http.createServer(app);
  // Thiết lập keep-alive trong dev
  httpServer.keepAliveTimeout = 65000;
  httpServer.headersTimeout = 66000;
  httpServer.listen(PORT, () => {
    console.log(`🚀 HTTP Server is running on port ${PORT}`);
    console.log(`📱 Environment: ${NODE_ENV}`);
    if (NODE_ENV === 'development') {
      console.log(`🔧 Development mode - HTTP OK`);
      console.log(`📖 API Documentation: http://localhost:${PORT}/api-docs`);
    } else {
      console.log(`⚠️  Production mode but no SSL certificate`);
    }
    
    // Khởi động daily vocabulary update service
    dailyVocabularyUpdateService.startCronJob();
    console.log(`🕐 Daily vocabulary update service started`);
  });
  runningServer = httpServer;
}

// Graceful shutdown
const shutdown = (signal: string) => {
  console.log(`👋 ${signal} received: Shutting down HTTP server gracefully`);
  if (runningServer) {
    runningServer.close(() => {
      console.log('✅ Server closed');
      process.exit(0);
    });
  } else {
    process.exit(0);
  }
};

process.on('SIGTERM', () => shutdown('SIGTERM'));
// Tránh tự thoát server trong môi trường development khi có SIGINT (ví dụ file watcher)
if (NODE_ENV !== 'development') {
  process.on('SIGINT', () => shutdown('SIGINT'));
}