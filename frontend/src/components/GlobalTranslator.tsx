import React, { useEffect, useRef, useState } from 'react';
import api from '../services/api';
import { translateWithGemini, analyzeVocabularyWithGemini } from '../services/geminiService';

type Keyword = {
  keyword: string;
  definition: string;
  vietnamese: string;
  partOfSpeech: string;
  synonyms?: string[];
  antonyms?: string[];
  example?: string;
  exampleTranslation?: string;
};

export const GlobalTranslator: React.FC = () => {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);
  const [translated, setTranslated] = useState('');
  const [keywords, setKeywords] = useState<Keyword[]>([]);
  const [error, setError] = useState('');
  const boxRef = useRef<HTMLDivElement>(null);
  const posRef = useRef({ x: 100, y: 100 });
  const dragRef = useRef({ dx: 0, dy: 0, drag: false });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'l') {
        const sel = window.getSelection()?.toString() || '';
        setText(sel.trim());
        setOpen(true);
        e.preventDefault();
      } else if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        if (open) handleAnalyze();
      } else if (e.key === 'Escape') {
        if (open) setOpen(false);
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, text]);

  const startDrag = (e: React.MouseEvent) => {
    dragRef.current.drag = true;
    dragRef.current.dx = e.clientX - posRef.current.x;
    dragRef.current.dy = e.clientY - posRef.current.y;
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', endDrag);
  };
  const onMove = (e: MouseEvent) => {
    if (!dragRef.current.drag) return;
    posRef.current.x = e.clientX - dragRef.current.dx;
    posRef.current.y = e.clientY - dragRef.current.dy;
    if (boxRef.current) {
      boxRef.current.style.left = posRef.current.x + 'px';
      boxRef.current.style.top = posRef.current.y + 'px';
    }
  };
  const endDrag = () => {
    dragRef.current.drag = false;
    document.removeEventListener('mousemove', onMove);
    document.removeEventListener('mouseup', endDrag);
  };

  const handleTranslate = async () => {
    if (!text.trim()) return;
    setLoading(true);
    setError('');
    try {
      const out = await translateWithGemini(text, 'Vietnamese', 'English');
      setTranslated(out);
    } catch (e:any) {
      setError(e?.message || 'Lỗi dịch');
    } finally { setLoading(false); }
  };

  const handleAnalyze = async () => {
    if (!text.trim()) return;
    setLoading(true);
    setError('');
    setTranslated('');
    setKeywords([]);
    try {
      const res = await analyzeVocabularyWithGemini(text, 'Vietnamese', 'English');
      setTranslated(res.translation || '');
      setKeywords(Array.isArray(res.keywords) ? res.keywords : []);
    } catch (e:any) {
      setError(e?.message || 'Lỗi phân tích');
    } finally { setLoading(false); }
  };

  const handleQuickAdd = async (w: string) => {
    try {
      const token = localStorage.getItem('token') || '';
      await api.post('/vocabulary/quick-add', { word: w }, { headers: { Authorization: `Bearer ${token}` } });
      alert('Đã thêm vào bộ từ');
    } catch (e:any) {
      alert(e?.response?.data?.message || 'Không thêm được');
    }
  };

  const onFile = async (file: File) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setText(String(reader.result || ''));
    reader.readAsText(file);
  };

  if (!open) return null;
  return (
    <div ref={boxRef} style={{position:'fixed', left:posRef.current.x, top:posRef.current.y, zIndex:10000}}
         className="w-[720px] max-h-[80vh] overflow-hidden shadow-2xl rounded-xl border bg-white">
      <div onMouseDown={startDrag} className="cursor-move select-none px-4 py-2 rounded-t-xl bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-semibold flex items-center justify-between">
        <span>🧠 Dịch & Phân tích từ vựng (Ctrl+Enter phân tích, Esc đóng)</span>
        <button onClick={()=>setOpen(false)} className="opacity-80 hover:opacity-100">✕</button>
      </div>
      <div className="p-4 grid grid-cols-1 gap-4 overflow-auto" style={{maxHeight:'calc(80vh - 48px)'}}>
        {/* Input area with file upload */}
        <div className="bg-white rounded-lg border p-3 space-y-2">
          <textarea value={text} onChange={e=>setText(e.target.value)} rows={4}
                    className="w-full p-3 border rounded-md outline-none focus:ring-2 focus:ring-indigo-500"
                    placeholder="Nhập đoạn văn tiếng Anh hoặc kéo thả file .txt..." />
          <div className="flex items-center justify-between">
            <div>
              <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
                <input type="file" accept=".txt,text/plain" onChange={(e)=>{const f=e.target.files?.[0]; if(f) onFile(f);}} className="hidden" />
                <span className="px-3 py-1.5 rounded-md border bg-gray-50 hover:bg-gray-100">Tải file .txt</span>
              </label>
            </div>
            <div className="flex gap-2">
              <button onClick={handleTranslate} disabled={loading || !text.trim()} className="px-4 py-2 rounded-md bg-blue-600 text-white disabled:opacity-50">Chỉ dịch</button>
              <button onClick={handleAnalyze} disabled={loading || !text.trim()} className="px-4 py-2 rounded-md bg-indigo-600 text-white disabled:opacity-50">Dịch & Phân tích</button>
            </div>
          </div>
          {error && <div className="text-sm text-red-600">{error}</div>}
        </div>

        {/* Translation panel */}
        {translated && (
          <div className="bg-blue-50 border-l-4 border-blue-400 rounded-md p-4">
            <div className="font-bold text-gray-800 mb-2">Bản dịch:</div>
            <div className="text-gray-800 whitespace-pre-wrap">{translated}</div>
          </div>
        )}

        {/* Vocabulary analysis cards */}
        {keywords.length > 0 && (
          <div className="bg-purple-50/40 border rounded-lg p-3">
            <div className="font-bold text-gray-800 mb-3">Phân tích từ vựng:</div>
            <div className="space-y-3">
              {keywords.map((k) => (
                <div key={k.keyword} className="bg-white rounded-lg border p-4 flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <div className="text-xl font-bold text-gray-900">{k.keyword}</div>
                    <button onClick={()=>handleQuickAdd(k.keyword)} className="px-3 py-1.5 rounded-md bg-green-600 text-white text-sm">+ Thêm vào bộ từ</button>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div>
                      <div className="text-sm text-gray-500 font-semibold">Định nghĩa:</div>
                      <div className="text-gray-800">{k.definition}</div>
                    </div>
                    <div>
                      <div className="text-sm text-gray-500 font-semibold">Tiếng Việt:</div>
                      <div className="text-gray-800">{k.vietnamese}</div>
                    </div>
                    <div>
                      <div className="text-sm text-gray-500 font-semibold">Loại từ:</div>
                      <div className="inline-block text-xs px-2 py-1 rounded-full bg-blue-100 text-blue-700">{k.partOfSpeech}</div>
                    </div>
                    {k.synonyms && k.synonyms.length>0 && (
                      <div>
                        <div className="text-sm text-gray-500 font-semibold">Đồng nghĩa:</div>
                        <div className="text-xs text-gray-700">{k.synonyms.join(', ')}</div>
                      </div>
                    )}
                    <div className="md:col-span-2">
                      <div className="text-sm text-gray-500 font-semibold">Ví dụ:</div>
                      <div className="italic text-gray-800">{k.example}</div>
                      {k.exampleTranslation && <div className="text-gray-700">{k.exampleTranslation}</div>}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

