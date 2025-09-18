
import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import { Search, Loader2, Volume2, Filter, Sparkles, BookOpen, Mic } from 'lucide-react';
import ToastContainer from '../components/ToastContainer';
import PronunciationPractice from '../components/PronunciationPractice';
import { useToast } from '../hooks/useToast';
import { useNotebook } from '../contexts/NotebookContext';

interface VocabItem {
  word: string;
  level?: string;
  meaning?: string;
  definition?: string;
  explanation?: string;
  example?: string;
  exampleVi?: string;
  audioUrl?: string;
  pronunciation?: string;
  partOfSpeech?: string;
  topic?: string;
  gloss?: string;
  sense?: string;
  collocations?: string[];
  exampleAi?: string;
  exampleAiVi?: string;
  cefrAi?: string;
  usefulness?: number;
  synonyms?: string[];
  antonyms?: string[];
}

const AnalysisResultNew: React.FC = () => {
  const navigate = useNavigate();
  const [text, setText] = useState<string>('');
  const [textError, setTextError] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [items, setItems] = useState<VocabItem[]>([]);
  const [translated, setTranslated] = useState<string>('');
  const fileRef = useRef<HTMLInputElement>(null);
  const [showPronunciationPractice, setShowPronunciationPractice] = useState(false);
  const [practiceWord, setPracticeWord] = useState<string>('');
  const [query, setQuery] = useState('');
  const [creatingQuiz, setCreatingQuiz] = useState(false);
  // selectMode no longer used (replaced by modal)
  const [selectMode] = useState<boolean>(false);
  const [selectedMap, setSelectedMap] = useState<Record<string, boolean>>({});
  const [quizTitle, setQuizTitle] = useState<string>('Quiz từ phân tích');
  const [showQuizModal, setShowQuizModal] = useState<boolean>(false);
  const [modalQuery, setModalQuery] = useState<string>('');
  const [level, setLevel] = useState<string>('all');
  const { toasts, removeToast, success, error } = useToast();
  const notebook = useNotebook();

  // Persist keys
  const STORAGE_KEY_ITEMS = 'analysis_items_last';
  const STORAGE_KEY_TRANSLATED = 'analysis_translated_last';
  const STORAGE_KEY_TEXT = 'analysis_text_last';

  // Load persisted result on mount
  useEffect(() => {
    try {
      const rawItems = localStorage.getItem(STORAGE_KEY_ITEMS);
      const rawTranslated = localStorage.getItem(STORAGE_KEY_TRANSLATED) || '';
      const rawText = localStorage.getItem(STORAGE_KEY_TEXT) || '';
      if (rawItems) {
        const parsed: VocabItem[] = JSON.parse(rawItems);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setItems(parsed);
          setTranslated(rawTranslated || '');
        }
      }
      if (rawText) setText(rawText);
    } catch {
      // ignore corrupted storage
    }
  }, []);

  const speak = async (url?: string, word?: string) => {
    // 1) Ưu tiên Web Speech API như trang Quiz
    if (word && typeof window !== 'undefined' && window.speechSynthesis) {
      try {
        const utter = new SpeechSynthesisUtterance(word);
        const voices = window.speechSynthesis.getVoices ? window.speechSynthesis.getVoices() : [];
        const en = voices.find(v => (v.lang || '').toLowerCase().startsWith('en'));
        if (en) utter.voice = en;
        utter.lang = en?.lang || 'en-US';
        window.speechSynthesis.cancel();
        window.speechSynthesis.speak(utter);
        return;
      } catch (err) {
        console.debug('WebSpeech pronounce failed', err);
      }
    }

    // 2) Fallback: audioUrl trả về
    if (url) {
      try { const audio = new Audio(url); await audio.play(); return; } catch (err) {
        console.debug('Audio playback failed', err);
      }
    }

    // 3) Fallback cuối: gọi TTS backend (nếu cấu hình)
    try {
      if (word) {
        const token = localStorage.getItem('token');
        const r = await fetch(`http://localhost:3000/api/vocabulary/tts?word=${encodeURIComponent(word)}`, {
          headers: token ? { 'Authorization': `Bearer ${token}` } : {}
        });
        const j = await r.json();
        if (j?.success && j.data?.audioContent) {
          const src = `data:audio/mp3;base64,${j.data.audioContent}`;
          const audio = new Audio(src);
          await audio.play();
          return;
        }
      }
    } catch (err) {
      console.debug('TTS fallback failed', err);
    }
  };

  async function enrichMissing(base: VocabItem[]): Promise<VocabItem[]> {
    const token = localStorage.getItem('token');
    const out: VocabItem[] = [...base];
    await Promise.all(out.map(async (it, idx) => {
      const need = !it.definition || (!it.synonyms || it.synonyms.length === 0) || !it.audioUrl || !it.pronunciation;
      if (!need) return;
      try {
        const r = await fetch(`http://localhost:3000/api/dictionary/lookup?word=${encodeURIComponent(it.word)}` ,{
          headers: { 'Authorization': `Bearer ${token}` }
        });
        const j = await r.json();
        if (j?.success) {
          const d = j.data;
          out[idx] = {
            ...it,
            pronunciation: d?.dictionary?.pronunciation || it.pronunciation,
            partOfSpeech: d?.dictionary?.partOfSpeech || it.partOfSpeech,
            definition: it.definition || d?.dictionary?.definition,
            meaning: it.meaning || d?.input?.translation,
            example: it.example || d?.dictionary?.examples?.[0],
            audioUrl: it.audioUrl || d?.audio?.url,
            synonyms: it.synonyms && it.synonyms.length ? it.synonyms : (d?.dictionary?.synonyms || []),
            antonyms: it.antonyms && it.antonyms.length ? it.antonyms : (d?.dictionary?.antonyms || []),
          };
        }
      } catch (err) {
        console.debug('Lookup via backend failed', err);
      }

      // Secondary fallback for IPA via public dictionaryapi.dev
      if (!out[idx].pronunciation) {
        try {
          const r2 = await fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(it.word)}`);
          const jj = await r2.json();
          const ipa = jj?.[0]?.phonetics?.find((p: { text?: string }) => p?.text)?.text || jj?.[0]?.phonetics?.[0]?.text || '';
          if (ipa) out[idx].pronunciation = ipa;
        } catch (err) {
          console.debug('Public IPA fetch failed', err);
        }
      }
    }));
    return out;
  }

  const analyze = async () => {
    const raw = text.replace(/\s+/g, ' ').trim();
    if (!raw) { setTextError('Vui lòng nhập đoạn văn tiếng Anh để phân tích.'); return; }
    if (raw.length < 20) { setTextError('Đoạn văn quá ngắn (≥ 20 ký tự). Hãy nhập câu/đoạn hoàn chỉnh.'); return; }
    if (!/[a-zA-Z]/.test(raw)) { setTextError('Đoạn văn phải chứa chữ cái tiếng Anh.'); return; }
    setTextError('');
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const resp = await fetch('http://localhost:3000/api/vocabulary/extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ text: raw })
      });
      const json = await resp.json();
      if (json?.success) {
        const base: VocabItem[] = json.data?.vocabularies || [];
        const merged = await enrichMissing(base);
        setItems(merged);
        setTranslated(json.data?.translatedText || '');
        if (json?.data?.aiLimited) {
          success('AI đang quá tải, hiển thị kết quả cơ bản (thiếu gợi ý AI)');
        }
        // persist latest successful analysis until next analyze
        try {
          localStorage.setItem(STORAGE_KEY_ITEMS, JSON.stringify(merged));
          localStorage.setItem(STORAGE_KEY_TRANSLATED, json.data?.translatedText || '');
          localStorage.setItem(STORAGE_KEY_TEXT, raw);
        } catch { /* ignore quota errors */ }
        success(`Đã phân tích ${json.data?.vocabularies?.length || 0} từ`);
      } else {
        error(json?.message || 'Phân tích thất bại');
      }
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Lỗi kết nối';
      error(msg);
    } finally {
      setLoading(false);
    }
  };

  // Persist input text as user types (lightweight)
  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY_TEXT, text || ''); } catch { /* ignore */ }
  }, [text]);

  const filtered = items.filter(it => {
    if (level !== 'all' && (it.level || '').toUpperCase() !== level) return false;
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return (
      it.word?.toLowerCase().includes(q) ||
      it.meaning?.toLowerCase().includes(q) ||
      it.definition?.toLowerCase().includes(q)
    );
  });

  const createQuizFromVocab = async () => {
    try {
      const selectedWords = (showQuizModal || selectMode)
        ? items.filter(i => selectedMap[i.word])
        : items;
      if (selectedWords.length === 0) { error('Chưa chọn từ nào.'); return; }
      setCreatingQuiz(true);
      const token = localStorage.getItem('token');
      if (!token) {
        error('Chưa đăng nhập');
        return;
      }
      const words = selectedWords.slice(0, 20).map(w => ({
        word: w.word,
        meaning: w.meaning || w.definition || '',
        level: (w.level as unknown as string) || 'intermediate'
      }));
      const resp = await api.post('/quiz/create-manual', {
        words,
        type: 'mixed',
        difficulty: 'medium',
        questionCount: Math.min(words.length, 20),
        title: (quizTitle || `Quiz từ phân tích văn bản - ${new Date().toLocaleDateString('vi-VN')}`)
      });
      if (resp.status === 200 || resp.status === 201) {
        success('Tạo quiz thành công!');
        // Ở lại trang phân tích, hiển thị toast và không điều hướng đi đâu
        // Có thể mở trang Quiz nếu cần: navigate('/quiz', { state: { quizId: data.data?.quizId } });
      } else {
        const d = resp.data || {};
        error(d.message || 'Không thể tạo quiz');
      }
    } catch (e) {
      error(e instanceof Error ? e.message : 'Lỗi khi tạo quiz');
    } finally {
      setCreatingQuiz(false);
    }
  };

  return (
    <>
    <div className="min-h-screen bg-gradient-to-br from-[var(--color-primary-50)] via-[var(--bg-body)] to-[var(--color-primary-100)]">
      <ToastContainer toasts={toasts} onRemove={removeToast} />

      {/* Header */}
      <div className="bg-[var(--bg-card)]/80 backdrop-blur border-b border-[var(--border-color)]">
        <div className="max-w-7xl mx-auto px-4 py-6">
          <div className="flex flex-col gap-4">
            <h1 className="text-3xl font-black text-[var(--text-primary)] flex items-center gap-2">
                <Sparkles className="w-7 h-7 text-purple-600" /> Phân tích từ vựng tự động
              </h1>
            <div className="flex items-center gap-3 mb-2">
              <button className="h-11 px-4 rounded-xl bg-[var(--color-primary-600)] text-white font-semibold">Nhập văn bản</button>
              <button
                onClick={() => fileRef.current?.click()}
                className="h-11 px-4 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] font-semibold hover:bg-[var(--bg-surface)]"
              >Tải file</button>
              <input ref={fileRef} type="file" accept=".txt" className="hidden" onChange={async (e)=>{
                const f = e.target.files?.[0];
                if (!f) return;
                const content = await f.text();
                setText(content);
                success('Đã tải tệp .txt, bạn có thể bấm Phân tích');
              }}/>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              <div className="lg:col-span-8">
                <textarea
                  value={text}
                  onChange={e => setText(e.target.value)}
                  placeholder="Dán đoạn văn tiếng Anh (≥ 20 ký tự, câu đầy đủ) rồi bấm Phân tích"
                  className="w-full h-28 p-4 border rounded-2xl focus:ring-2 focus:ring-[var(--color-primary-400)] bg-[var(--bg-card)] border-[var(--border-color)] text-[var(--text-primary)] placeholder-[var(--text-tertiary)]"
                />
                {textError && <div className="mt-2 text-sm text-red-600">{textError}</div>}
                <div className="mt-3 flex items-center gap-3">
                  {translated && (
                    <button onClick={()=> navigator.clipboard.writeText(translated)} className="text-sm px-3 py-2 border rounded-xl border-[var(--border-color)] hover:bg-[var(--bg-surface)]">Sao chép bản dịch</button>
                  )}
                </div>
              </div>
              <div className="lg:col-span-4 flex flex-col gap-3">
                <button onClick={analyze} disabled={loading}
                  className="h-12 rounded-2xl bg-gradient-to-r from-[var(--color-primary-600)] to-[var(--color-primary-700)] text-white font-semibold flex items-center justify-center gap-2 disabled:opacity-60">
                  {loading ? (<><Loader2 className="w-5 h-5 animate-spin"/> Đang phân tích...</>) : '🚀 Phân tích'}
                </button>
                {items.length > 0 && (
                  <>
                  <button
                    onClick={async ()=>{
                      const words = items.map(i=>i.word);
                      let saved = 0;
                      for (const w of words) {
                        const ok = await notebook.addFromWord(w);
                        if (ok) saved++;
                      }
                      success(`Đã lưu ${saved}/${items.length} từ vào Sổ tay`);
                    }}
                      className="h-11 rounded-xl bg-[var(--bg-card)] border border-[var(--border-color)] hover:bg-[var(--bg-surface)] font-medium"
                  >📒 Lưu tất cả vào Sổ tay</button>
                    <button
                      onClick={() => {
                        const selectedWords = items.map(i => ({
                          word: i.word,
                          pronunciation: i.pronunciation,
                          level: i.level,
                          meaning: i.meaning,
                          example: i.example,
                          synonyms: i.synonyms || []
                        }));
                        navigate('/flashcards', { state: { selectedWords } });
                      }}
                      className="h-11 rounded-xl bg-gradient-to-r from-[var(--color-primary-600)] to-[var(--color-primary-700)] text-white font-semibold"
                    >🎴 Tạo Flashcard</button>
                    <button
                      onClick={async ()=>{
                        setShowQuizModal(true);
                        // init default selection: all
                        const map: Record<string, boolean> = {}; items.forEach(i=> map[i.word] = true); setSelectedMap(map);
                      }}
                      disabled={creatingQuiz}
                      className="h-11 rounded-xl bg-gradient-to-r from-[var(--color-green-600)] to-[var(--color-teal-600)] text-white font-semibold disabled:opacity-60"
                    >{creatingQuiz ? 'Đang tạo Quiz...' : '📝 Tạo Quiz'}</button>
                  </>
                )}
                <div className="flex gap-3">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-tertiary)]"/>
                    <input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Tìm trong kết quả"
                      className="w-full h-11 pl-9 pr-3 border rounded-xl bg-[var(--bg-card)] border-[var(--border-color)] text-[var(--text-primary)] placeholder-[var(--text-tertiary)]"/>
                  </div>
                  <div className="relative w-36">
                    <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-tertiary)]"/>
                    <select value={level} onChange={e=>setLevel(e.target.value)} className="w-full h-11 pl-9 pr-3 border rounded-xl bg-[var(--bg-card)] border-[var(--border-color)] text-[var(--text-primary)]">
                      <option value="all">Tất cả CEFR</option>
                      {['A1','A2','B1','B2','C1','C2'].map(l=> <option key={l} value={l}>{l}</option>)}
                    </select>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Results */}
      <div className="max-w-7xl mx-auto px-4 py-8">
        {translated && (
          <div className="mb-8 p-4 bg-[var(--bg-card)] rounded-2xl border border-[var(--border-color)] shadow">
            <div className="text-sm font-semibold text-[var(--text-secondary)] mb-2">Bản dịch</div>
            <div className="text-[var(--text-primary)] whitespace-pre-wrap">{translated}</div>
          </div>
        )}
        {filtered.length === 0 ? (
          <div className="text-center text-[var(--text-secondary)]">Chưa có dữ liệu. Hãy nhập văn bản và bấm Phân tích.</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            {filtered.map((v, i) => (
              <div key={`${v.word}-${i}`} className="bg-[var(--bg-card)] rounded-2xl shadow-lg border border-[var(--border-color)] p-5 flex flex-col gap-3 hover:shadow-xl transition-shadow">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    {selectMode && (
                      <input type="checkbox" checked={!!selectedMap[v.word]} onChange={e=> setSelectedMap(m=> ({...m, [v.word]: e.target.checked}))} />
                    )}
                    <h2 className={`text-2xl font-bold ${selectedMap[v.word] ? 'text-green-700' : 'text-[var(--text-primary)]'}`}>{v.word}</h2>
                    {v.level && <span className="px-2 py-0.5 rounded-full text-xs bg-[var(--color-primary-100)] text-[var(--color-primary-900)]">{v.level}</span>}
                    {v.cefrAi && <span className="px-2 py-0.5 rounded-full text-xs bg-[var(--color-primary-100)] text-[var(--color-primary-900)]">AI:{v.cefrAi}</span>}
                  </div>
                  <div className="flex items-center gap-2">
                    <button aria-label="Thêm sổ tay" onClick={async ()=>{ const ok = await notebook.addFromWord(v.word); if (ok) { success('Đã lưu vào Sổ tay'); } else { error('Lưu thất bại'); } }} className="p-2 hover:bg-[var(--bg-surface)] rounded-lg">
                      <BookOpen className="w-5 h-5 text-purple-700"/>
                    </button>
                    <button aria-label="Phát âm" onClick={()=>speak(v.audioUrl, v.word)} className="p-2 hover:bg-[var(--bg-surface)] rounded-lg">
                      <Volume2 className="w-5 h-5 text-[var(--text-secondary)]"/>
                    </button>
                    <button aria-label="Luyện phát âm" title="Luyện phát âm" onClick={()=>{ setPracticeWord(v.word); setShowPronunciationPractice(true); }} className="p-2 rounded-lg border border-[var(--border-color)] hover:bg-[var(--bg-surface)] text-[var(--text-secondary)]">
                      <Mic className="w-5 h-5"/>
                    </button>
                  </div>
                </div>
                {/* Phiên âm ngay dưới từ */}
                {v.pronunciation && <div className="text-sm text-[var(--text-secondary)] font-mono">{v.pronunciation}</div>}
                {/* short meaning line with robust fallbacks */}
                <div className="text-[var(--text-primary)] font-semibold">
                  {v.word} - {v.meaning || v.definition || (v.explanation ? v.explanation.split(/[.;]/)[0] : '')}
                  </div>
                {v.meaning && (
                  <div className="text-[var(--text-primary)] font-medium">{v.meaning}</div>
                )}
                {!v.meaning && v.definition && (
                  <div className="text-[var(--text-primary)] font-medium">{v.definition}</div>
                )}
                {v.explanation && <div className="text-[var(--text-secondary)] text-sm">{v.explanation}</div>}
                {(v.example || v.exampleVi) && (
                  <div className="bg-gray-50 rounded-xl p-3 text-sm">
                    {v.example && <div className="text-gray-800 italic">“{v.example}”</div>}
                    {v.exampleVi && <div className="text-gray-600">{v.exampleVi}</div>}
                  </div>
                )}
                {/* synonyms / antonyms */}
                {(v.synonyms && v.synonyms.length > 0) && (
                  <div className="text-xs text-[var(--text-secondary)] flex flex-wrap gap-2">
                    {v.synonyms.slice(0,8).map((s, idx) => (
                      <span key={idx} className="px-2 py-0.5 bg-[var(--color-primary-100)] text-[var(--color-primary-900)] rounded">{s}</span>
                      ))}
                  </div>
                )}
                {(v.antonyms && v.antonyms.length > 0) && (
                  <div className="text-xs text-[var(--text-secondary)] flex flex-wrap gap-2">
                    {v.antonyms.slice(0,6).map((s, idx) => (
                      <span key={idx} className="px-2 py-0.5 bg-red-50 text-red-700 rounded">{s}</span>
                      ))}
                  </div>
                )}
                {(v.topic || v.gloss || v.sense) && (
                  <div className="text-xs text-[var(--text-secondary)] flex flex-wrap gap-2">
                    {v.topic && <span className="px-2 py-0.5 bg-[var(--color-primary-100)] text-[var(--color-primary-900)] rounded">{v.topic}</span>}
                    {v.gloss && <span className="px-2 py-0.5 bg-emerald-100 text-emerald-700 rounded">{v.gloss}</span>}
                    {v.sense && <span className="px-2 py-0.5 bg-orange-100 text-orange-700 rounded">{v.sense}</span>}
                  </div>
                )}
                {v.collocations && v.collocations.length > 0 && (
                  <div className="text-xs text-[var(--text-secondary)] flex flex-wrap gap-2">
                    {v.collocations.map((c, idx) => (
                      <span key={idx} className="px-2 py-0.5 bg-[var(--bg-surface)] rounded">{c}</span>
                      ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
      {/* Quiz selection Modal */}
      {showQuizModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-[var(--bg-card)] rounded-2xl w-full max-w-3xl border border-[var(--border-color)] p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="text-xl font-bold text-[var(--text-primary)]">Chọn từ để tạo Quiz</div>
              <button onClick={()=>setShowQuizModal(false)} className="btn">✕</button>
            </div>
            <div className="flex items-center gap-2 mb-3">
              <input value={quizTitle} onChange={e=>setQuizTitle(e.target.value)} placeholder="Tên quiz" className="flex-1 border rounded px-3 py-2" />
              <input value={modalQuery} onChange={e=>setModalQuery(e.target.value)} placeholder="Lọc theo từ..." className="w-60 border rounded px-3 py-2" />
              <button className="px-3 py-2 border rounded" onClick={()=>{ const map: Record<string, boolean> = {}; items.forEach(i=> map[i.word]=true); setSelectedMap(map); }}>Chọn tất cả</button>
              <button className="px-3 py-2 border rounded" onClick={()=> setSelectedMap({})}>Bỏ chọn</button>
            </div>
            <div className="max-h-[50vh] overflow-auto rounded border divide-y">
              {items.filter(i=> i.word.toLowerCase().includes(modalQuery.toLowerCase())).map(i => (
                <label key={i.word} className="flex items-center justify-between p-3">
                  <div className="flex items-center gap-3">
                    <input type="checkbox" checked={!!selectedMap[i.word]} onChange={e=> setSelectedMap(m=> ({...m, [i.word]: e.target.checked}))} />
                    <div className="font-semibold text-[var(--text-primary)]">{i.word}</div>
                    {i.level && <span className="px-2 py-0.5 rounded-full text-xs bg-[var(--color-primary-100)] text-[var(--color-primary-900)]">{i.level}</span>}
                  </div>
                  <div className="text-sm text-[var(--text-secondary)] line-clamp-1">{i.meaning || i.definition}</div>
                </label>
              ))}
            </div>
            <div className="mt-4 flex items-center justify-between">
              <div className="text-sm text-[var(--text-secondary)]">Đã chọn: {Object.values(selectedMap).filter(Boolean).length}</div>
              <div className="flex gap-2">
                <button onClick={()=>setShowQuizModal(false)} className="btn">Hủy</button>
                <button onClick={async()=>{ await createQuizFromVocab(); setShowQuizModal(false); }} disabled={creatingQuiz || Object.values(selectedMap).filter(Boolean).length===0} className="btn btn-primary">Tạo Quiz</button>
              </div>
            </div>
          </div>
        </div>
      )}
      {showPronunciationPractice && (
            <PronunciationPractice
              word={practiceWord}
        onResult={() => { /* no-op */ }}
        onClose={() => { setShowPronunciationPractice(false); setPracticeWord(''); }}
      />
    )}
    </>
  );
};

export default AnalysisResultNew;


