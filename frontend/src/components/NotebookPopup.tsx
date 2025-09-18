import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNotebook } from '../contexts/NotebookContext';

const NotebookPopup: React.FC = () => {
  const { isOpen, close, items, fetch, remove, addFromWord } = useNotebook();
  const [q, setQ] = useState('');
  const [sort, setSort] = useState<'createdAt' | 'word' | 'difficulty'>('createdAt');
  const [newWord, setNewWord] = useState('');
  const audioRef = useRef<HTMLAudioElement>(null);
  const [playingId, setPlayingId] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) fetch();
  }, [isOpen, fetch]);

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    let arr = items;
    if (query) arr = items.filter(i => i.word.toLowerCase().includes(query) || (i.notes || '').toLowerCase().includes(query));
    switch (sort) {
      case 'word':
        return [...arr].sort((a, b) => a.word.localeCompare(b.word));
      case 'difficulty':
        const rank: Record<string, number> = { easy: 1, medium: 2, hard: 3 };
        return [...arr].sort((a, b) => (rank[a.difficulty || 'medium'] - rank[b.difficulty || 'medium']));
      default:
        return [...arr].sort((a, b) => new Date(b.createdAt || '').getTime() - new Date(a.createdAt || '').getTime());
    }
  }, [items, q, sort]);

  const playAudio = async (url?: string, id?: string) => {
    if (!url || !audioRef.current) return;
    try {
      setPlayingId(id || null);
      audioRef.current.src = url;
      await audioRef.current.play();
    } catch (e) {
      console.error('Play audio error', e);
      setPlayingId(null);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <audio ref={audioRef} onEnded={() => setPlayingId(null)} />
      <div className="absolute inset-0 bg-gradient-to-br from-blue-500/30 via-purple-500/30 to-pink-500/30 backdrop-blur-sm" onClick={close}></div>
      <div className="relative w-full max-w-4xl mx-4 bg-white rounded-3xl shadow-2xl overflow-hidden">
        <div className="bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 text-white px-6 py-4 flex items-center justify-between">
          <h3 className="text-xl font-bold">Sổ tay từ vựng</h3>
          <button onClick={close} className="px-3 py-1 rounded-lg bg-white/20 hover:bg-white/30">Đóng</button>
        </div>

        <div className="p-4 border-b flex gap-2 items-center flex-wrap">
          <input value={q} onChange={e => setQ(e.target.value)} placeholder="Tìm kiếm từ, ghi chú..." className="flex-1 border rounded-xl px-3 py-2" />
          <select value={sort} onChange={e => setSort(e.target.value as any)} className="border rounded-xl px-3 py-2">
            <option value="createdAt">Mới nhất</option>
            <option value="word">Theo từ</option>
            <option value="difficulty">Độ khó</option>
          </select>
          <div className="flex items-center gap-2 ml-auto">
            <input value={newWord} onChange={e => setNewWord(e.target.value)} placeholder="Nhập từ để thêm..." className="border rounded-xl px-3 py-2" />
            <button onClick={() => { addFromWord(newWord.trim()); setNewWord(''); }} className="px-3 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 text-white">Thêm từ</button>
          </div>
        </div>

        <div className="max-h-[60vh] overflow-auto p-4 grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map(item => (
            <div key={item._id || item.word} className="rounded-2xl border shadow-sm p-4 bg-gradient-to-br from-white to-gray-50">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-lg font-bold text-gray-900 flex items-center gap-2">
                    <span>{item.word}</span>
                    {item.audioUrl && (
                      <button
                        title="Phát âm"
                        onClick={() => playAudio(item.audioUrl, item._id || item.word)}
                        className="p-1.5 rounded-full bg-blue-100 hover:bg-blue-200 text-blue-700"
                      >
                        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
                          <path d="M3 10v4h4l5 5V5L7 10H3z" />
                          <path d="M16 7.82v8.36A6 6 0 0016 7.82z" />
                          <path d="M18 5a9 9 0 010 14V5z" />
                        </svg>
                      </button>
                    )}
                    {playingId === (item._id || item.word) && <span className="text-xs text-blue-600">Đang phát...</span>}
                  </div>
                  {item.phonetic && <div className="text-gray-500">/{item.phonetic}/</div>}
                </div>
                <div className="text-xs px-2 py-1 rounded-full bg-blue-100 text-blue-700">
                  {item.cefrLevel || 'A1'}
                </div>
              </div>
              <div className="mt-2 text-sm text-gray-700 line-clamp-3">{item.meanings?.[0]?.vi?.definition || item.meanings?.[0]?.definition}</div>
              {item.notes && <div className="mt-2 text-xs text-gray-500">Ghi chú: {item.notes}</div>}
              <div className="mt-3 flex justify-end gap-2">
                {item._id && (
                  <button onClick={() => remove(item._id!)} className="px-3 py-1 rounded-lg border text-red-600 hover:bg-red-50">Xóa</button>
                )}
              </div>
            </div>
          ))}
          {filtered.length === 0 && (
            <div className="col-span-full text-center text-gray-500">Chưa có mục nào</div>
          )}
        </div>
      </div>
    </div>
  );
};

export default NotebookPopup;


