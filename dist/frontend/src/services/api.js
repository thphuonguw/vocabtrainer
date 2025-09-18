"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const axios_1 = __importDefault(require("axios"));
const api = axios_1.default.create({
    baseURL: (import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000') + '/api',
    withCredentials: false,
});
exports.default = api;
