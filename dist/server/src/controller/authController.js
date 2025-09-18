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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.refreshUserData = exports.verifyFirebaseToken = void 0;
const firebase_1 = __importDefault(require("../config/firebase"));
const jwt_1 = require("../utils/jwt");
const User_1 = require("../models/User");
const verifyFirebaseToken = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { idToken } = req.body;
        if (!idToken) {
            res.status(400).json({ success: false, message: 'Thiếu Firebase ID token' });
            return;
        }
        // Verify Firebase ID token
        const decodedToken = yield firebase_1.default.auth().verifyIdToken(idToken);
        const { uid, email, name, picture } = decodedToken;
        if (!uid || !email) {
            res.status(401).json({ success: false, message: 'Token không hợp lệ' });
            return;
        }
        // Tìm hoặc tạo user trong MongoDB
        let user = yield User_1.User.findOne({ firebaseUid: uid });
        if (!user) {
            // Tạo user mới trong MongoDB
            user = new User_1.User({
                firebaseUid: uid,
                email,
                name: name || email.split('@')[0] || 'User',
                role: 'user',
                avatar: picture || null
            });
            yield user.save();
        }
        else {
            // Cập nhật thông tin user nếu cần
            user.email = email;
            user.name = name || user.name;
            user.avatar = picture || user.avatar;
            user.lastLoginAt = new Date();
            yield user.save();
        }
        // Tạo JWT token cho session
        const token = (0, jwt_1.signAccessToken)({
            uid,
            email,
            role: user.role,
            mongoUserId: user._id.toString()
        });
        res.json({
            success: true,
            data: {
                token,
                user: {
                    id: user._id,
                    firebaseUid: uid,
                    email: user.email,
                    name: user.name,
                    role: user.role,
                    avatar: user.avatar
                }
            }
        });
    }
    catch (e) {
        console.error('Firebase token verification error:', e);
        res.status(401).json({ success: false, message: 'Token không hợp lệ' });
    }
});
exports.verifyFirebaseToken = verifyFirebaseToken;
// Endpoint để refresh user data
const refreshUserData = (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { uid } = req.user;
        const user = yield User_1.User.findOne({ firebaseUid: uid });
        if (!user) {
            res.status(404).json({ success: false, message: 'User không tồn tại' });
            return;
        }
        res.json({
            success: true,
            data: {
                user: {
                    id: user._id,
                    firebaseUid: uid,
                    email: user.email,
                    name: user.name,
                    role: user.role,
                    avatar: user.avatar
                }
            }
        });
    }
    catch (e) {
        console.error('Refresh user data error:', e);
        res.status(500).json({ success: false, message: 'Lỗi server' });
    }
});
exports.refreshUserData = refreshUserData;
