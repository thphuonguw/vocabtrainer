# Setup UI Login + Register with Tailwind (run INSIDE ./frontend)
$ErrorActionPreference = "Stop"
function Section($m){ Write-Host "`n=== $m ===" -ForegroundColor Cyan }

# 0) Kiểm tra package.json
if (!(Test-Path ".\package.json")) {
  Write-Host "❌ Hãy chạy script này bên trong thư mục frontend (nơi có package.json)" -ForegroundColor Red
  exit 1
}

Section "Cài dependencies"
npm i
npm i react-router-dom
npm i -D @types/react-router-dom
npm i -D tailwindcss postcss autoprefixer

Section "Khởi tạo Tailwind (không dùng npx)"
$twCli = ".\node_modules\tailwindcss\lib\cli.js"
if (!(Test-Path $twCli)) { Write-Host "❌ Không tìm thấy Tailwind CLI: $twCli" -ForegroundColor Red; exit 1 }
node $twCli init -p

Section "Ghi cấu hình Tailwind/PostCSS"
@"
/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html","./src/**/*.{js,ts,jsx,tsx}"],
  theme: { extend: {} },
  plugins: [],
}
"@ | Set-Content -Encoding UTF8 -NoNewline .\tailwind.config.cjs

@"
export default { plugins: { tailwindcss: {}, autoprefixer: {} } }
"@ | Set-Content -Encoding UTF8 -NoNewline .\postcss.config.cjs

Section "Tạo src/index.css (import Tailwind)"
if (!(Test-Path .\src)) { New-Item -ItemType Directory .\src | Out-Null }
@"
@tailwind base;
@tailwind components;
@tailwind utilities;

/* base */
html, body, #root { height: 100%; }
body { @apply bg-gray-100 text-gray-900; }
"@ | Set-Content -Encoding UTF8 -NoNewline .\src\index.css

Section "Đảm bảo main.tsx import index.css"
$mainPath = ".\src\main.tsx"
if (Test-Path $mainPath) {
  $main = Get-Content $mainPath -Raw
  if ($main -notmatch 'index\.css') {
    $main = $main -replace '(import\s+App\s+from\s+["'']\.\/App["''];?)', "`$1`r`nimport `"./index.css`";"
    $main | Set-Content -Encoding UTF8 -NoNewline $mainPath
  }
} else {
@"
import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "./index.css";
ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode><App /></React.StrictMode>
);
"@ | Set-Content -Encoding UTF8 -NoNewline $mainPath
}

Section "Tạo Router + Trang Login/Register"
if (!(Test-Path .\src\pages)) { New-Item -ItemType Directory .\src\pages | Out-Null }

# App.tsx
@"
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Login from "./pages/Login";
import Register from "./pages/Register";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
      </Routes>
    </BrowserRouter>
  );
}
"@ | Set-Content -Encoding UTF8 -NoNewline .\src\App.tsx

# Login.tsx
@"
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

export default function Login() {
  const nav = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    // TODO: gọi API thật sau
    if (email && password) {
      alert("Đăng nhập demo thành công!");
      nav("/register");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-xl p-8">
        <h1 className="text-2xl font-bold text-center mb-6">Đăng nhập</h1>
        <form onSubmit={submit} className="space-y-4">
          <div>
            <label className="block mb-1 text-sm font-medium">Email</label>
            <input
              type="email"
              className="w-full rounded-xl border px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-400"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <div>
            <label className="block mb-1 text-sm font-medium">Mật khẩu</label>
            <input
              type="password"
              className="w-full rounded-xl border px-3 py-2 outline-none focus:ring-2 focus:ring-indigo-400"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={6}
            />
          </div>
          <button
            type="submit"
            className="w-full rounded-xl bg-indigo-600 text-white py-2.5 font-medium hover:bg-indigo-700 transition"
          >
            Đăng nhập
          </button>
        </form>
        <p className="text-center text-sm mt-4">
          Chưa có tài khoản?{" "}
          <Link to="/register" className="text-indigo-600 hover:underline">Đăng ký</Link>
        </p>
      </div>
    </div>
  );
}
"@ | Set-Content -Encoding UTF8 -NoNewline .\src\pages\Login.tsx

# Register.tsx
@"
import { useState } from "react";
import { Link } from "react-router-dom";

export default function Register() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    // TODO: gọi API thật sau
    if (name && email && password) {
      alert("Đăng ký demo thành công!");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-emerald-50 to-teal-100 p-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-xl p-8">
        <h1 className="text-2xl font-bold text-center mb-6">Đăng ký</h1>
        <form onSubmit={submit} className="space-y-4">
          <div>
            <label className="block mb-1 text-sm font-medium">Họ và tên</label>
            <input
              className="w-full rounded-xl border px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-400"
              placeholder="Nguyễn Văn A"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>
          <div>
            <label className="block mb-1 text-sm font-medium">Email</label>
            <input
              type="email"
              className="w-full rounded-xl border px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-400"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <div>
            <label className="block mb-1 text-sm font-medium">Mật khẩu</label>
            <input
              type="password"
              className="w-full rounded-xl border px-3 py-2 outline-none focus:ring-2 focus:ring-emerald-400"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={6}
            />
          </div>
          <button
            type="submit"
            className="w-full rounded-xl bg-emerald-600 text-white py-2.5 font-medium hover:bg-emerald-700 transition"
          >
            Đăng ký
          </button>
        </form>
        <p className="text-center text-sm mt-4">
          Đã có tài khoản?{" "}
          <Link to="/login" className="text-emerald-700 hover:underline">Đăng nhập</Link>
        </p>
      </div>
    </div>
  );
}
"@ | Set-Content -Encoding UTF8 -NoNewline .\src\pages\Register.tsx

Section "Hoàn tất"
Write-Host "✅ Đã cài đặt và tạo form. Chạy: npm run dev (mở /login, /register)" -ForegroundColor Green
