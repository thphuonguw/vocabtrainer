import React from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';

export default function AdminLayout() {
  const navigate = useNavigate();
  const userRaw = localStorage.getItem('user');
  const role = (() => {
    try { return userRaw ? (JSON.parse(userRaw)?.role || 'user') : 'user'; } catch { return 'user'; }
  })();

  if (role !== 'admin') {
    navigate('/home');
    return null;
  }

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.dispatchEvent(new Event('storage'));
    navigate('/home');
  };

  return (
    <div className="min-h-screen grid grid-cols-[240px_1fr] bg-[var(--bg-surface)]">
      <aside className="bg-white border-r">
        <div className="h-14 flex items-center justify-between px-4 font-black text-lg">
          <span>Admin</span>
          <Link to="/home" className="text-sm font-semibold text-blue-600 hover:text-blue-800">← Về trang chủ</Link>
        </div>
        <nav className="px-2 space-y-1">
          <NavLink to="/admin/users" className={({isActive})=>`block px-3 py-2 rounded ${isActive?'bg-blue-50 text-blue-700':'hover:bg-gray-50'}`}>Người dùng</NavLink>
          <NavLink to="/admin/topics" className={({isActive})=>`block px-3 py-2 rounded ${isActive?'bg-blue-50 text-blue-700':'hover:bg-gray-50'}`}>Chủ đề</NavLink>
          <NavLink to="/admin/stats" className={({isActive})=>`block px-3 py-2 rounded ${isActive?'bg-blue-50 text-blue-700':'hover:bg-gray-50'}`}>Thống kê</NavLink>
          <button onClick={logout} className="block w-full text-left px-3 py-2 rounded hover:bg-red-50 text-red-700 font-semibold">Đăng xuất</button>
        </nav>
      </aside>
      <main className="p-6">
        <Outlet />
      </main>
    </div>
  );
}


