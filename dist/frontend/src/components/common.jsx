"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.Logo = Logo;
exports.PromoPanel = PromoPanel;
exports.default = AuthLayout;
const react_1 = __importDefault(require("react"));
// Biểu tượng SVG cho logo
function Logo() {
    return (<svg width="32" height="32" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M6 26L6 6C6 5.46957 6.21071 4.96086 6.58579 4.58579C6.96086 4.21071 7.46957 4 8 4H24C24.5304 4 25.0391 4.21071 25.4142 4.58579C25.7893 4.96086 26 5.46957 26 6V26L16 21L6 26Z" fill="currentColor" className="text-primary"/>
      <path d="M13 10H19" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-white"/>
      <path d="M16 10V16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-white"/>
    </svg>);
}
function PromoPanel() {
    return (<div className="w-full h-full bg-gradient-to-br from-[var(--color-primary-700)] to-[var(--color-primary-500)] flex flex-col items-center justify-center p-12 text-white text-center">
      <div className="z-10 relative">
        <h2 className="text-4xl font-black mb-4 leading-tight">
          Học thông minh hơn, <br /> không chỉ chăm chỉ hơn.
        </h2>
        <p className="text-lg text-primary-200 max-w-md mx-auto">
          Tham gia cùng hàng nghìn người học và chinh phục tiếng Anh với các bài học tương tác và phản hồi từ AI.
        </p>
      </div>
    </div>);
}
function AuthLayout({ children }) {
    return (<div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-primary-400 to-primary-600 relative overflow-hidden">
      <div className="absolute inset-0 opacity-20 pointer-events-none">
        <PromoPanel />
      </div>
      <div className="relative z-10 bg-white p-8 rounded-2xl shadow-xl w-full max-w-md border border-gray-200">
        {children}
      </div>
    </div>);
}
