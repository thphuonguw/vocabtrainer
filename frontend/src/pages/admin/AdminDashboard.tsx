import React, { useEffect, useState } from 'react';
import api from '../../services/api';
import { Users, Layers3, FileBadge2, BookOpen } from 'lucide-react';

export default function AdminDashboard() {
  const [summary, setSummary] = useState<{users:number; topics:number; quizzes:number; flashcards:number} | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const res = await api.get('/admin/stats/summary');
        setSummary(res.data?.data || null);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) return (
    <div>
      <h1 className="text-2xl font-black mb-4">Tổng quan</h1>
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_,i)=>(
          <div key={i} className="p-4 rounded border bg-white animate-pulse">
            <div className="h-4 w-24 bg-gray-200 rounded mb-2" />
            <div className="h-8 w-16 bg-gray-200 rounded" />
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <div>
      <h1 className="text-2xl font-black mb-4">Tổng quan</h1>
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl border bg-gradient-to-br from-blue-50 to-white">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-semibold text-blue-700">Người dùng</span>
            <Users className="w-5 h-5 text-blue-600" />
          </div>
          <div className="text-4xl font-black text-blue-900">{summary?.users ?? '-'}</div>
        </div>
        <div className="p-5 rounded-2xl border bg-gradient-to-br from-purple-50 to-white">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-semibold text-purple-700">Chủ đề</span>
            <Layers3 className="w-5 h-5 text-purple-600" />
          </div>
          <div className="text-4xl font-black text-purple-900">{summary?.topics ?? '-'}</div>
        </div>
        <div className="p-5 rounded-2xl border bg-gradient-to-br from-emerald-50 to-white">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-semibold text-emerald-700">Quiz</span>
            <FileBadge2 className="w-5 h-5 text-emerald-600" />
          </div>
          <div className="text-4xl font-black text-emerald-900">{summary?.quizzes ?? '-'}</div>
        </div>
        <div className="p-5 rounded-2xl border bg-gradient-to-br from-amber-50 to-white">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-semibold text-amber-700">Flashcards</span>
            <BookOpen className="w-5 h-5 text-amber-600" />
          </div>
          <div className="text-4xl font-black text-amber-900">{summary?.flashcards ?? '-'}</div>
        </div>
      </div>
    </div>
  );
}


