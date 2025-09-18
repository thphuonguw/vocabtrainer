"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const dotenv_1 = __importDefault(require("dotenv"));
const https_1 = __importDefault(require("https"));
const http_1 = __importDefault(require("http"));
const fs_1 = __importDefault(require("fs"));
dotenv_1.default.config();
const app_1 = __importDefault(require("./app"));
const database_1 = __importDefault(require("./config/database"));
// Connect to MongoDB
(0, database_1.default)();
const PORT = process.env.PORT || 3000;
const NODE_ENV = process.env.NODE_ENV || 'development';
// Create server with HTTPS in production
if (NODE_ENV === 'production' && process.env.SSL_CERT_PATH && process.env.SSL_KEY_PATH) {
    try {
        const privateKey = fs_1.default.readFileSync(process.env.SSL_KEY_PATH, 'utf8');
        const certificate = fs_1.default.readFileSync(process.env.SSL_CERT_PATH, 'utf8');
        const credentials = Object.assign({ key: privateKey, cert: certificate }, (process.env.SSL_CHAIN_PATH && {
            ca: fs_1.default.readFileSync(process.env.SSL_CHAIN_PATH, 'utf8')
        }));
        const httpsServer = https_1.default.createServer(credentials, app_1.default);
        httpsServer.listen(PORT, () => {
            console.log(`🚀 HTTPS Server is running on port ${PORT}`);
            console.log(`📱 Environment: ${NODE_ENV}`);
            console.log(`🔒 SSL/TLS enabled`);
        });
        // Redirect HTTP to HTTPS
        const httpApp = require('express')();
        httpApp.get('*', (req, res) => {
            var _a;
            const host = (_a = req.headers.host) === null || _a === void 0 ? void 0 : _a.replace(/:\d+$/, `:${PORT}`);
            res.redirect(301, `https://${host}${req.url}`);
        });
        http_1.default.createServer(httpApp).listen(80, () => {
            console.log('🔀 HTTP Redirect server is running on port 80');
        });
    }
    catch (error) {
        console.error('❌ Error creating HTTPS server:', error);
        console.log('🔄 Fallback to HTTP server...');
        // Fallback to HTTP
        const httpServer = http_1.default.createServer(app_1.default);
        httpServer.listen(PORT, () => {
            console.log(`🚀 HTTP Server is running on port ${PORT}`);
            console.log(`📱 Environment: ${NODE_ENV}`);
            console.log(`⚠️  Production mode but no SSL certificate`);
        });
    }
}
else {
    // Development or no SSL certificate
    const httpServer = http_1.default.createServer(app_1.default);
    httpServer.listen(PORT, () => {
        console.log(`🚀 HTTP Server is running on port ${PORT}`);
        console.log(`📱 Environment: ${NODE_ENV}`);
        if (NODE_ENV === 'development') {
            console.log(`🔧 Development mode - HTTP OK`);
            console.log(`📖 API Documentation: http://localhost:${PORT}/api-docs`);
        }
        else {
            console.log(`⚠️  Production mode but no SSL certificate`);
        }
    });
}
// Graceful shutdown
process.on('SIGTERM', () => {
    console.log('👋 SIGTERM signal received: Shutting down HTTP server');
    process.exit(0);
});
process.on('SIGINT', () => {
    console.log('👋 SIGINT signal received: Shutting down HTTP server');
    process.exit(0);
});
