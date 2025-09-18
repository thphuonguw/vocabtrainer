"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.verifyAccessToken = exports.signAccessToken = void 0;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const signAccessToken = (payload) => {
    const secret = process.env.JWT_SECRET;
    if (!secret)
        throw new Error('Missing JWT_SECRET');
    const expires = (process.env.JWT_EXPIRES_IN && process.env.JWT_EXPIRES_IN.length > 0)
        ? process.env.JWT_EXPIRES_IN
        : '1h';
    const options = {
        expiresIn: expires,
        issuer: 'english-vocab-app',
    };
    return jsonwebtoken_1.default.sign(payload, secret, options);
};
exports.signAccessToken = signAccessToken;
const verifyAccessToken = (token) => {
    const secret = process.env.JWT_SECRET;
    if (!secret)
        throw new Error('Missing JWT_SECRET');
    return jsonwebtoken_1.default.verify(token, secret);
};
exports.verifyAccessToken = verifyAccessToken;
