"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.authenticate = void 0;
const jwt_1 = require("../utils/jwt");
const authenticate = (req, res, next) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        console.log('=== authenticate middleware called ===');
        console.log('Headers:', req.headers);
        const header = req.headers.authorization;
        const token = (header === null || header === void 0 ? void 0 : header.startsWith('Bearer ')) ? header.slice(7) : undefined;
        console.log('Authorization header:', header);
        console.log('Extracted token:', token ? token.substring(0, 20) + '...' : 'none');
        if (!token) {
            console.log('No token provided');
            return res.status(401).json({ success: false, message: 'Thiếu token' });
        }
        console.log('Verifying token...');
        const payload = (0, jwt_1.verifyAccessToken)(token);
        console.log('Token payload:', payload);
        if (!payload.mongoUserId) {
            console.log('Token missing mongoUserId');
            return res.status(401).json({ success: false, message: 'Token không có mongoUserId' });
        }
        console.log('Setting req.user with:', {
            uid: payload.uid,
            email: payload.email,
            role: payload.role,
            id: payload.mongoUserId
        });
        req.user = {
            uid: payload.uid,
            email: payload.email,
            role: payload.role,
            id: payload.mongoUserId
        };
        console.log('req.user set successfully, calling next()');
        next();
    }
    catch (e) {
        console.error('Authentication error:', e);
        console.error('Error stack:', e.stack);
        return res.status(401).json({ success: false, message: e.message || 'Token không hợp lệ' });
    }
});
exports.authenticate = authenticate;
