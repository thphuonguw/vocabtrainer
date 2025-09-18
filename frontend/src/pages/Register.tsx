import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { EyeIcon, EyeSlashIcon } from '@heroicons/react/24/outline';
import { Logo, PromoPanel } from '../components/common';
import { createUserWithEmailAndPassword, signInWithPopup, GoogleAuthProvider, updateProfile } from 'firebase/auth';
import { auth } from '../config/firebase';
import api from '../services/api';

export default function Register() {
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    password: '',
    confirmPassword: ''
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleEmailRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (formData.password !== formData.confirmPassword) {
      setMessage('Mật khẩu xác nhận không khớp!');
      return;
    }
    setLoading(true);
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, formData.email, formData.password);
      const user = userCredential.user;
      await updateProfile(user, { displayName: formData.fullName });
      const idToken = await user.getIdToken();
      const res = await api.post('/auth/verify-token', { idToken });
      if (res.data?.success) {
        localStorage.setItem('token', res.data.data.token);
        localStorage.setItem('user', JSON.stringify(res.data.data.user));
        window.dispatchEvent(new Event('storage'));
        setMessage('Đăng ký thành công!');
        setTimeout(() => { navigate('/home'); }, 1000);
      } else {
        setMessage(res.data?.message || 'Đăng ký thất bại');
      }
    } catch (err: any) {
      console.error('Register error:', err);
      if (err.code === 'auth/email-already-in-use') setMessage('Email đã được sử dụng');
      else if (err.code === 'auth/weak-password') setMessage('Mật khẩu quá yếu (cần ít nhất 6 ký tự)');
      else if (err.code === 'auth/invalid-email') setMessage('Email không hợp lệ');
      else setMessage('Lỗi đăng ký: ' + err.message);
    } finally { setLoading(false); }
  };

  const handleGoogleRegister = async () => {
    setLoading(true);
    try {
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(auth, provider);
      const user = result.user;
      const idToken = await user.getIdToken();
      const res = await api.post('/auth/verify-token', { idToken });
      if (res.data?.success) {
        localStorage.setItem('token', res.data.data.token);
        localStorage.setItem('user', JSON.stringify(res.data.data.user));
        window.dispatchEvent(new Event('storage'));
        setMessage('Đăng ký thành công!');
        setTimeout(() => { navigate('/home'); }, 1000);
      } else {
        setMessage(res.data?.message || 'Đăng ký thất bại');
      }
    } catch (err: any) {
      console.error('Google register error:', err);
      setMessage('Lỗi đăng ký Google: ' + err.message);
    } finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen font-sans flex items-center justify-center bg-[var(--bg-body)] p-4">
      <div className="w-full max-w-4xl flex flex-row rounded-[var(--border-radius)] shadow-lg overflow-hidden">
        {/* Form */}
        <div className="w-full lg:w-1/2 p-8 sm:p-12 bg-[var(--bg-card)] flex flex-col justify-center">
          <div className="max-w-md w-full mx-auto">
            <div className="flex items-center space-x-3 mb-8">
              <div className="w-12 h-12 bg-gradient-to-br from-[var(--color-primary-600)] to-[var(--color-primary-400)] rounded-xl flex items-center justify-center shadow-lg">
                <Logo />
              </div>
              <span className="text-3xl font-black text-[var(--text-primary)]">EnglishVocab</span>
            </div>
            <h1 className="text-3xl font-black text-[var(--text-primary)] mb-2">Tạo tài khoản mới</h1>
            <p className="text-[var(--text-secondary)] text-lg mb-8">Bắt đầu hành trình học tiếng Anh hiệu quả.</p>

            {message && (
              <p className={`text-center p-3 rounded-lg mb-4 font-medium ${message.includes('thành công') ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                {message}
              </p>
            )}

            <form onSubmit={handleEmailRegister} className="space-y-5">
              <div>
                <label className="block text-sm font-bold text-[var(--text-primary)] mb-2">Họ và tên</label>
                <input type="text" name="fullName" value={formData.fullName} onChange={handleChange} placeholder="Nguyễn Văn A" className="input-base" required disabled={loading} />
              </div>
              <div>
                <label className="block text-sm font-bold text-[var(--text-primary)] mb-2">Email</label>
                <input type="email" name="email" value={formData.email} onChange={handleChange} placeholder="you@example.com" className="input-base" required disabled={loading} />
              </div>
              <div>
                <label className="block text-sm font-bold text-[var(--text-primary)] mb-2">Mật khẩu</label>
                <div className="relative">
                  <input type={showPassword ? 'text' : 'password'} name="password" value={formData.password} onChange={handleChange} placeholder="••••••••" className="input-base pr-12" required disabled={loading} />
                  <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute inset-y-0 right-0 flex items-center pr-4 text-gray-400 hover:text-gray-600" disabled={loading}>
                    {showPassword ? <EyeSlashIcon className="h-5 w-5" /> : <EyeIcon className="h-5 w-5" />}
                  </button>
                </div>
              </div>
              <div>
                <label className="block text-sm font-bold text-[var(--text-primary)] mb-2">Xác nhận mật khẩu</label>
                <div className="relative">
                  <input type={showConfirmPassword ? 'text' : 'password'} name="confirmPassword" value={formData.confirmPassword} onChange={handleChange} placeholder="••••••••" className="input-base pr-12" required disabled={loading} />
                  <button type="button" onClick={() => setShowConfirmPassword(!showConfirmPassword)} className="absolute inset-y-0 right-0 flex items-center pr-4 text-gray-400 hover:text-gray-600" disabled={loading}>
                    {showConfirmPassword ? <EyeSlashIcon className="h-5 w-5" /> : <EyeIcon className="h-5 w-5" />}
                  </button>
                </div>
              </div>
              <button type="submit" className="btn btn-primary w-full py-3" disabled={loading}>{loading ? 'Đang đăng ký...' : 'Đăng ký'}</button>
            </form>

            <div className="mt-4">
              <button onClick={handleGoogleRegister} className="btn btn-secondary w-full py-3 flex items-center justify-center space-x-2" disabled={loading}>
                <svg className="w-5 h-5" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
                </svg>
                <span>{loading ? 'Đang đăng ký...' : 'Đăng ký bằng Google'}</span>
              </button>
            </div>

            <div className="text-center mt-6">
              <p className="text-[var(--text-secondary)] text-base">
                Đã có tài khoản?{' '}
                <Link to="/login" className="font-bold text-[var(--text-link)] hover:text-[var(--color-primary-700)]">Đăng nhập ngay</Link>
              </p>
            </div>
          </div>
        </div>

        <div className="hidden lg:flex w-1/2">
            <PromoPanel />
        </div>
      </div>
    </div>
  );
}