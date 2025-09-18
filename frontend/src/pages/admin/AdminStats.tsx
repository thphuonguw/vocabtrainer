import React, { useEffect, useMemo, useState } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, BarChart, Bar } from 'recharts';
import api from '../../services/api';

export default function AdminStats() {
  const [summary, setSummary] = useState<{users:number; topics:number; quizzes:number; flashcards:number} | null>(null);
  const [loading, setLoading] = useState(true);
  const [days, setDays] = useState(14);
  const [series, setSeries] = useState<{usersByDay:Array<{_id:string;count:number}>; quizzesByDay:Array<{_id:string;count:number}>} | null>(null);
  const [analysisSeries, setAnalysisSeries] = useState<{ byDay: Array<{ _id:string; count:number; completed:number }> } | null>(null);
  const [quizSummary, setQuizSummary] = useState<{ totals: { total:number; completed:number; avgScore:number }; byDifficulty: Array<{ _id:string; count:number }>; timeseries: Array<{ _id:string; count:number; completed:number; avgScore:number }> } | null>(null);
  const [userPage, setUserPage] = useState(1);
  const [userSearch, setUserSearch] = useState('');
  const [userStats, setUserStats] = useState<{ items: Array<{ _id:string; email:string; name:string; role:string; totalPronunciationAttempts:number; avgPronunciationAccuracy:number; excellentPronunciations:number; quizzes:number; flashcardSets:number; dictionaryLookups:number }>; total:number; page:number; limit:number } | null>(null);
  const [categoryStats, setCategoryStats] = useState<{ topics: Array<{ topicId:string; name:string; nameVi:string; count:number }>; levels: Array<{ level:string; count:number }>; difficulties: Array<{ difficulty:string; count:number }> } | null>(null);
  const [tab, setTab] = useState<'overview' | 'users' | 'categories'>('overview');

  const mergedDates = useMemo(()=>{
    if (!series) return [] as string[];
    return Array.from(new Set([...(series.usersByDay||[]).map(d=>d._id), ...(series.quizzesByDay||[]).map(d=>d._id)])).sort();
  }, [series]);

  const chartData = useMemo(()=>{
    const labels = mergedDates;
    const users = labels.map(d => series?.usersByDay.find(x=>x._id===d)?.count || 0);
    const quizzes = labels.map(d => series?.quizzesByDay.find(x=>x._id===d)?.count || 0);
    const maxVal = Math.max(1, ...users, ...quizzes);
    return { labels, users, quizzes, maxVal };
  }, [mergedDates, series]);

  useEffect(() => {
    (async () => {
      try {
        const res = await api.get('/admin/stats/summary');
        setSummary(res.data?.data || null);
      } finally { setLoading(false); }
    })();
  }, []);

  useEffect(() => {
    (async () => {
      const r = await api.get('/admin/stats/timeseries', { params: { days } });
      setSeries(r.data?.data || null);
    })();
  }, [days]);

  useEffect(() => {
    (async () => {
      const [a, q] = await Promise.all([
        api.get('/admin/stats/analysis/timeseries', { params: { days } }),
        api.get('/admin/stats/quiz/summary', { params: { days } })
      ]);
      setAnalysisSeries(a.data?.data || null);
      setQuizSummary(q.data?.data || null);
    })();
  }, [days]);

  useEffect(() => {
    (async () => {
      const r = await api.get('/admin/stats/users', { params: { page: userPage, limit: 10, search: userSearch || undefined } });
      setUserStats(r.data?.data || null);
    })();
  }, [userPage, userSearch]);

  useEffect(() => {
    (async () => {
      const r = await api.get('/admin/stats/categories');
      setCategoryStats(r.data?.data || null);
    })();
  }, []);

  if (loading) return (
    <div>
      <h1 className="text-2xl font-black mb-4">Thống kê</h1>
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_,i)=>(
          <div key={i} className="p-4 rounded border bg-white animate-pulse">
            <div className="h-4 w-24 bg-gray-200 rounded mb-2" />
            <div className="h-8 w-16 bg-gray-200 rounded" />
          </div>
        ))}
      </div>
      <div className="mt-6 p-4 rounded border bg-white animate-pulse h-64" />
    </div>
  );
  return (
    <div>
      <h1 className="text-2xl font-black mb-4">Thống kê</h1>

      {/* Tabs */}
      <div className="mb-4 flex items-center gap-2">
        <button onClick={()=>setTab('overview')} className={`px-3 py-2 rounded border ${tab==='overview'?'bg-blue-50 border-blue-200 text-blue-700':'bg-white'}`}>Tổng quan</button>
        <button onClick={()=>setTab('users')} className={`px-3 py-2 rounded border ${tab==='users'?'bg-blue-50 border-blue-200 text-blue-700':'bg-white'}`}>Người dùng</button>
        <button onClick={()=>setTab('categories')} className={`px-3 py-2 rounded border ${tab==='categories'?'bg-blue-50 border-blue-200 text-blue-700':'bg-white'}`}>Danh mục</button>
      </div>

      {tab==='overview' && (
      <div>
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="p-4 bg-white border rounded">
          <div className="text-sm text-gray-500">Người dùng</div>
          <div className="text-3xl font-black">{summary?.users ?? '-'}</div>
        </div>
        <div className="p-4 bg-white border rounded">
          <div className="text-sm text-gray-500">Chủ đề</div>
          <div className="text-3xl font-black">{summary?.topics ?? '-'}</div>
        </div>
        <div className="p-4 bg-white border rounded">
          <div className="text-sm text-gray-500">Quiz</div>
          <div className="text-3xl font-black">{summary?.quizzes ?? '-'}</div>
        </div>
        <div className="p-4 bg-white border rounded">
          <div className="text-sm text-gray-500">Flashcards</div>
          <div className="text-3xl font-black">{summary?.flashcards ?? '-'}</div>
        </div>
      </div>

      <div className="mt-6 p-4 bg-white border rounded">
        <div className="flex items-center justify-between mb-3">
          <div className="font-semibold">Biểu đồ theo ngày</div>
          <select value={days} onChange={e=>setDays(parseInt(e.target.value))} className="border rounded px-2 py-1">
            <option value={7}>7 ngày</option>
            <option value={14}>14 ngày</option>
            <option value={30}>30 ngày</option>
            <option value={60}>60 ngày</option>
          </select>
        </div>
        <div className="mb-3">
          <button onClick={async()=>{ const res = await api.get('/admin/stats/timeseries/export', { params: { days }, responseType: 'blob' }); const blob = new Blob([res.data], { type: 'text/csv' }); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'timeseries.csv'; a.click(); }} className="btn">Xuất CSV</button>
        </div>
        {!series ? 'Đang tải...' : (
          <div className="overflow-x-auto">
            <div className="mb-4 h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={mergedDates.map(d=>({ date:d, users: series.usersByDay.find(x=>x._id===d)?.count||0, quizzes: series.quizzesByDay.find(x=>x._id===d)?.count||0 }))}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Legend />
                  <Line type="monotone" dataKey="users" stroke="#3b82f6" strokeWidth={2} dot={false} />
                  <Line type="monotone" dataKey="quizzes" stroke="#10b981" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="text-left p-2">Ngày</th>
                  <th className="text-left p-2">Users</th>
                  <th className="text-left p-2">Quizzes</th>
                </tr>
              </thead>
              <tbody>
                {mergedDates.map(d => (
                  <tr key={d} className="border-t">
                    <td className="p-2">{d}</td>
                    <td className="p-2">{series.usersByDay.find(x=>x._id===d)?.count || 0}</td>
                    <td className="p-2">{series.quizzesByDay.find(x=>x._id===d)?.count || 0}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Analysis timeseries */}
      <div className="mt-6 p-4 bg-white border rounded">
        <div className="font-semibold mb-3">Phân tích từ vựng theo ngày</div>
        {!analysisSeries ? 'Đang tải...' : (
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={(analysisSeries.byDay||[]).map(d=>({ date: d._id, total: d.count, completed: d.completed }))}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="total" stroke="#6366f1" strokeWidth={2} dot={false} name="Tổng phân tích" />
                <Line type="monotone" dataKey="completed" stroke="#22c55e" strokeWidth={2} dot={false} name="Hoàn tất" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Quiz summary */}
      <div className="mt-6 p-4 bg-white border rounded">
        <div className="font-semibold mb-3">Tổng quan Quiz</div>
        {!quizSummary ? 'Đang tải...' : (
          <div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
              <div className="p-4 border rounded bg-white"><div className="text-sm text-gray-500">Tổng Quiz</div><div className="text-2xl font-bold">{quizSummary.totals.total || 0}</div></div>
              <div className="p-4 border rounded bg-white"><div className="text-sm text-gray-500">Hoàn thành</div><div className="text-2xl font-bold">{quizSummary.totals.completed || 0}</div></div>
              <div className="p-4 border rounded bg-white"><div className="text-sm text-gray-500">Điểm TB</div><div className="text-2xl font-bold">{Number.isFinite(quizSummary.totals.avgScore)? quizSummary.totals.avgScore.toFixed(1): '0.0'}%</div></div>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="h-64 bg-white border rounded p-2">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={(quizSummary.byDifficulty||[]).map(d=>({ name: d._id || 'unknown', count: d.count }))}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis allowDecimals={false} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#06b6d4" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="h-64 bg-white border rounded p-2">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={(quizSummary.timeseries||[]).map(d=>({ date: d._id, total: d.count, completed: d.completed, avgScore: d.avgScore }))}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" />
                    <YAxis yAxisId="left" allowDecimals={false} />
                    <YAxis yAxisId="right" orientation="right" domain={[0,100]} />
                    <Tooltip />
                    <Legend />
                    <Line yAxisId="left" type="monotone" dataKey="total" stroke="#3b82f6" dot={false} name="Tổng" />
                    <Line yAxisId="left" type="monotone" dataKey="completed" stroke="#10b981" dot={false} name="Hoàn thành" />
                    <Line yAxisId="right" type="monotone" dataKey="avgScore" stroke="#f59e0b" dot={false} name="Điểm TB (%)" />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        )}
      </div>
      </div>
      )}

      {tab==='users' && (
      <div className="mt-6 p-4 bg-white border rounded">
        <div className="flex items-center justify-between mb-3">
          <div className="font-semibold">Thống kê theo người dùng</div>
          <div className="flex items-center gap-2">
            <input value={userSearch} onChange={e=>{ setUserSearch(e.target.value); setUserPage(1);} } placeholder="Tìm email/tên" className="border rounded px-2 py-1" />
          </div>
        </div>
        {!userStats ? 'Đang tải...' : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="p-2 text-left">User</th>
                  <th className="p-2 text-left">Role</th>
                  <th className="p-2 text-right">Pron. Attempts</th>
                  <th className="p-2 text-right">Avg Acc (%)</th>
                  <th className="p-2 text-right">Excellent</th>
                  <th className="p-2 text-right">Quizzes</th>
                  <th className="p-2 text-right">Flashcards</th>
                  <th className="p-2 text-right">Dict Lookups</th>
                </tr>
              </thead>
              <tbody>
                {userStats.items.map(u => (
                  <tr key={u._id} className="border-t">
                    <td className="p-2">
                      <div className="font-semibold">{u.name}</div>
                      <div className="text-gray-500">{u.email}</div>
                    </td>
                    <td className="p-2">{u.role}</td>
                    <td className="p-2 text-right">{u.totalPronunciationAttempts}</td>
                    <td className="p-2 text-right">{Number.isFinite(u.avgPronunciationAccuracy) ? u.avgPronunciationAccuracy.toFixed(1) : '0.0'}</td>
                    <td className="p-2 text-right">{u.excellentPronunciations}</td>
                    <td className="p-2 text-right">{u.quizzes}</td>
                    <td className="p-2 text-right">{u.flashcardSets}</td>
                    <td className="p-2 text-right">{u.dictionaryLookups}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="flex items-center gap-2 mt-3">
              <button className="btn" disabled={!userStats || userStats.page<=1} onClick={()=>setUserPage(p=>Math.max(1, p-1))}>Trước</button>
              <div>Trang {userStats?.page || 1}</div>
              <button className="btn" disabled={!userStats || userStats.page* (userStats.limit||10) >= (userStats.total||0)} onClick={()=>setUserPage(p=>p+1)}>Sau</button>
            </div>
          </div>
        )}
      </div>
      )}

      {tab==='categories' && (
      <div className="mt-6 grid grid-cols-1 gap-4">
        <div className="p-4 bg-white border rounded">
          <div className="font-semibold mb-3">Top chủ đề theo số từ</div>
          {!categoryStats ? 'Đang tải...' : (
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={categoryStats.topics.slice(0,10).map(t=>({ name: t.nameVi || t.name || String(t.topicId), count: t.count }))}>
                  <defs>
                    <linearGradient id="gradBlue" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#60a5fa" stopOpacity={0.9} />
                      <stop offset="100%" stopColor="#60a5fa" stopOpacity={0.3} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" tick={{ fontSize: 12 }} interval={0} angle={-20} textAnchor="end" height={60} />
                  <YAxis allowDecimals={false} />
                  <Tooltip wrapperStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: 12 }} cursor={{ fill: 'rgba(0,0,0,0.05)' }} />
                  <Bar dataKey="count" fill="url(#gradBlue)" radius={[8,8,0,0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="p-4 bg-white border rounded">
            <div className="font-semibold mb-3">Phân bố level</div>
            {!categoryStats ? 'Đang tải...' : (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={categoryStats.levels.map(l=>({ name: l.level || 'unknown', count: l.count }))}>
                    <defs>
                      <linearGradient id="gradGreen" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#34d399" stopOpacity={0.9} />
                        <stop offset="100%" stopColor="#34d399" stopOpacity={0.3} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis allowDecimals={false} />
                    <Tooltip wrapperStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: 12 }} cursor={{ fill: 'rgba(0,0,0,0.05)' }} />
                    <Bar dataKey="count" fill="url(#gradGreen)" radius={[8,8,0,0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
          <div className="p-4 bg-white border rounded">
            <div className="font-semibold mb-3">Phân bố độ khó</div>
            {!categoryStats ? 'Đang tải...' : (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={categoryStats.difficulties.map(d=>({ name: d.difficulty || 'unknown', count: d.count }))}>
                    <defs>
                      <linearGradient id="gradOrange" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#f59e0b" stopOpacity={0.9} />
                        <stop offset="100%" stopColor="#f59e0b" stopOpacity={0.3} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis allowDecimals={false} />
                    <Tooltip wrapperStyle={{ background: 'var(--bg-card)', border: '1px solid var(--border-color)', borderRadius: 12 }} cursor={{ fill: 'rgba(0,0,0,0.05)' }} />
                    <Bar dataKey="count" fill="url(#gradOrange)" radius={[8,8,0,0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>
      </div>
      )}
    </div>
  );
}


