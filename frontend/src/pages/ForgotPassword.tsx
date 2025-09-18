import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { sendPasswordResetEmail } from 'firebase/auth';
import { auth } from '../config/firebase';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    if (!email.trim()) {
      setMessage('Vui lòng nhập email');
      return;
    }
    setSending(true);
    try {
      await sendPasswordResetEmail(auth, email.trim());
      setMessage('Đã gửi email đặt lại mật khẩu. Vui lòng kiểm tra hộp thư.');
    } catch (err: any) {
      if (err?.code === 'auth/user-not-found') {
        setMessage('Email không tồn tại trong hệ thống');
      } else if (err?.code === 'auth/invalid-email') {
        setMessage('Email không hợp lệ');
      } else {
        setMessage('Không thể gửi email. Vui lòng thử lại sau.');
      }
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="min-h-screen font-sans flex items-center justify-center bg-[var(--bg-body)] p-4">
      <div className="w-full max-w-lg bg-[var(--bg-card)] rounded-[var(--border-radius)] shadow-lg p-8">
        <h1 className="text-3xl font-black text-[var(--text-primary)] mb-2">Quên mật khẩu</h1>
        <p className="text-[var(--text-secondary)] mb-6">Nhập email đã đăng ký để nhận liên kết đặt lại mật khẩu.</p>

        {message && (
          <div className={`mb-4 p-3 rounded-lg text-sm font-medium ${message.includes('Đã gửi') ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-800'}`}>
            {message}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-bold text-[var(--text-primary)] mb-2">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="input-base"
              required
              disabled={sending}
            />
          </div>

          <button type="submit" className="btn btn-primary w-full py-3" disabled={sending}>
            {sending ? 'Đang gửi...' : 'Gửi liên kết đặt lại mật khẩu'}
          </button>
        </form>

        <div className="text-center mt-6">
          <Link to="/login" className="font-bold text-[var(--text-link)] hover:text-[var(--color-primary-700)]">
            Quay lại đăng nhập
          </Link>
        </div>
      </div>
    </div>
  );
}


