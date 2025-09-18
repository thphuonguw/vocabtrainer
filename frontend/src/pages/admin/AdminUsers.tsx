import React, { useEffect, useState } from 'react';
import api from '../../services/api';

interface UserItem { _id: string; email: string; name: string; role: 'user'|'admin'; status?: 'active'|'blocked'; createdAt: string; }

export default function AdminUsers() {
  const [items, setItems] = useState<UserItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [role, setRole] = useState<'all'|'user'|'admin'>('all');
  const [sort, setSort] = useState<'createdAt'|'-createdAt'|'email'|'-email'>('-createdAt');
  const [savingId, setSavingId] = useState<string | null>(null);
  const [newUser, setNewUser] = useState<{email:string; name:string}>({ email: '', name: '' });

  const load = async (p = page, s = search) => {
    setLoading(true);
    try {
      const res = await api.get('/admin/users', { params: { page: p, limit, search: s, role: role==='all'? undefined: role, sort } });
      setItems(res.data?.data?.items || []);
      setTotal(res.data?.data?.total || 0);
      setPage(res.data?.data?.page || 1);
    } finally { setLoading(false); }
  };

  useEffect(() => { load(1, ''); }, []);

  const changeRole = async (id: string, role: 'user'|'admin') => {
    setSavingId(id);
    try {
      await api.patch(`/admin/users/${id}/role`, { role });
      await load();
    } finally { setSavingId(null); }
  };

  const toggleStatus = async (id: string, status?: 'active'|'blocked') => {
    setSavingId(id);
    try {
      await api.patch(`/admin/users/${id}/status`, { status: status==='blocked' ? 'active' : 'blocked' });
      await load();
    } catch (e: any) {
      console.error('Toggle status failed', e);
      alert(e?.message || 'Không thể thay đổi trạng thái');
    } finally { setSavingId(null); }
  };

  const removeUser = async (id: string) => {
    if (!confirm('Xóa người dùng này?')) return;
    setSavingId(id);
    try {
      await api.delete(`/admin/users/${id}`);
      await load();
    } finally { setSavingId(null); }
  };

  return (
    <div>
      <h1 className="text-2xl font-black mb-4">Quản lý tài khoản</h1>
      <div className="flex flex-wrap gap-2 mb-4 items-center bg-[var(--bg-card)] p-4 rounded-2xl border border-[var(--border-color)]">
        <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Tìm theo email/tên" className="border border-[var(--border-color)] bg-[var(--bg-surface)] text-[var(--text-primary)] rounded px-3 py-2" />
        <select value={role} onChange={e=>{setRole(e.target.value as any); setTimeout(()=>load(1, search));}} className="border border-[var(--border-color)] bg-[var(--bg-surface)] text-[var(--text-primary)] rounded px-3 py-2">
          <option value="all">Tất cả vai trò</option>
          <option value="user">user</option>
          <option value="admin">admin</option>
        </select>
        <select value={sort} onChange={e=>{setSort(e.target.value as any); setTimeout(()=>load(1, search));}} className="border border-[var(--border-color)] bg-[var(--bg-surface)] text-[var(--text-primary)] rounded px-3 py-2">
          <option value="-createdAt">Mới nhất</option>
          <option value="createdAt">Cũ nhất</option>
          <option value="email">Email A-Z</option>
          <option value="-email">Email Z-A</option>
        </select>
        <button onClick={()=>load(1, search)} className="px-3 py-2 rounded-lg border border-[var(--border-color)] bg-[var(--bg-surface)] hover:bg-[var(--bg-card)]">Lọc</button>
        <button onClick={async()=>{ const url = `/admin/users/export?${new URLSearchParams({ role: role==='all'?'':role })}`; const res = await api.get(url, { responseType: 'blob' }); const blob = new Blob([res.data], { type: 'text/csv' }); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'users.csv'; a.click(); }} className="px-3 py-2 rounded-lg border border-[var(--border-color)] bg-[var(--bg-surface)] hover:bg-[var(--bg-card)]">Xuất CSV</button>
      </div>
      <div className="bg-[var(--bg-card)] rounded-2xl border border-[var(--border-color)] overflow-hidden">
        <div className="p-4 border-b border-[var(--border-color)] flex flex-wrap gap-2 items-center">
          <input className="input-base" placeholder="Email" value={newUser.email} onChange={e=>setNewUser(u=>({...u, email:e.target.value}))} />
          <input className="input-base" placeholder="Tên" value={newUser.name} onChange={e=>setNewUser(u=>({...u, name:e.target.value}))} />
          <button className="btn btn-primary" disabled={!newUser.email||!newUser.name} onClick={()=>alert('Tạo user qua Firebase Console hoặc endpoint chuyên dụng (khuyến nghị).')}>Tạo nhanh</button>
        </div>
        <table className="w-full text-sm">
          <thead className="sticky top-0 z-10">
            <tr className="border-b border-[var(--border-color)] bg-[var(--bg-surface)]">
              <th className="text-left p-3">Email</th>
              <th className="text-left p-3">Tên</th>
              <th className="text-left p-3">Vai trò</th>
              <th className="text-left p-3">Trạng thái</th>
              <th className="text-left p-3">Hành động</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td className="p-3" colSpan={4}>Đang tải...</td></tr>
            ) : items.length === 0 ? (
              <tr><td className="p-3" colSpan={4}>Không có dữ liệu</td></tr>
            ) : items.map(u => (
              <tr key={u._id} className="border-t border-[var(--border-color)] odd:bg-[color:var(--bg-surface)]">
                <td className="p-3">{u.email}</td>
                <td className="p-3">
                  <input className="border rounded px-2 py-1" defaultValue={u.name} onBlur={async(e)=>{ if (e.target.value!==u.name){ setSavingId(u._id); try{ await api.patch(`/admin/users/${u._id}/role`, { role: u.role }); } finally { setSavingId(null); } } }} />
                </td>
                <td className="p-3">
                  <span className={`px-2 py-1 rounded-full text-xs font-semibold ${u.role==='admin'?'bg-blue-100 text-blue-700':'bg-gray-100 text-gray-700'}`}>{u.role}</span>
                </td>
                <td className="p-3">
                  <span className={`px-2 py-1 rounded-full text-xs font-semibold ${u.status==='blocked'?'bg-red-100 text-red-700':'bg-emerald-100 text-emerald-700'}`}>{u.status || 'active'}</span>
                </td>
                <td className="p-3 flex flex-wrap gap-2 items-center">
                  <select value={u.role} onChange={e=>changeRole(u._id, e.target.value as any)} disabled={savingId===u._id} className="border border-[var(--border-color)] bg-[var(--bg-surface)] rounded px-2 py-1">
                    <option value="user">user</option>
                    <option value="admin">admin</option>
                  </select>
                  <button onClick={()=>toggleStatus(u._id, u.status)} disabled={savingId===u._id} className={`px-3 py-1 rounded border border-[var(--border-color)] ${u.status==='blocked'?'text-emerald-600':'text-red-600'} hover:bg-[var(--bg-card)]`}>{u.status==='blocked' ? 'Mở khóa' : 'Khóa'}</button>
                  <button onClick={()=>removeUser(u._id)} disabled={savingId===u._id} className="px-3 py-1 rounded border border-[var(--border-color)] text-red-600 hover:bg-[var(--bg-card)]">Xóa</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex items-center gap-2 mt-3">
        <button disabled={page<=1} onClick={()=>load(page-1, search)} className="btn">Trước</button>
        <div>Trang {page}</div>
        <button disabled={page*limit>=total} onClick={()=>load(page+1, search)} className="btn">Sau</button>
      </div>
    </div>
  );
}


