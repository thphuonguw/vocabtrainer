import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import PronunciationPractice from '../components/PronunciationPractice';
import { useToast } from '../hooks/useToast';
import ToastContainer from '../components/ToastContainer';

interface Vocabulary {
  _id: string;
  word: string;
  pronunciation: string;
  partOfSpeech: string;
  partOfSpeechVi?: string;
  level: string;
  meaning: string;
  definition?: string; // Định nghĩa chi tiết từ Groq
  explanation?: string; // Explanation tiếng Anh từ dictionary
  example: string;
  exampleVi?: string;
  synonyms: string[];
  antonyms: string[];
  difficulty: string;
  isSaved: boolean;
  // AI
  topic?: string;
  sense?: string;
  gloss?: string;
  collocations?: string[];
  exampleAi?: string;
  exampleAiVi?: string;
  cefrAi?: string;
  usefulness?: number;
  audioUrl?: string;
}

interface AnalysisResult {
  totalWords: number;
  totalSentences: number;
  difficultWords: number;
  vocabularies: Vocabulary[];
  source: string;
  originalText: string;
  translatedText?: string;
  cefrDistribution?: Record<string, number>;
}

// API response types for extract endpoint
interface ExtractPayload {
  vocabularies: Vocabulary[];
  source: string;
  originalText: string;
  translatedText?: string;
  cefrDistribution?: Record<string, number>;
  aiLimited?: boolean;
}

interface ApiExtractResponse {
  success: boolean;
  message?: string;
  data: ExtractPayload;
}

const VocabularyResult = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  // Modal state
  const [showModal, setShowModal] = useState(false);
  const [selected, setSelected] = useState<Record<string, boolean>>({});
  const selectedCount = Object.values(selected).filter(Boolean).length;
  // Add-to-flashcard modal state
  const [showSetModal, setShowSetModal] = useState(false);
  const [sets, setSets] = useState<{ id: string; name: string }[]>([]);
  const [newSetName, setNewSetName] = useState('');
  const [addingWord, setAddingWord] = useState<null | (Vocabulary & { _id?: string })>(null);
  const [busyAdd, setBusyAdd] = useState(false);
  // Pronunciation practice state
  const [showPronunciationPractice, setShowPronunciationPractice] = useState(false);
  const [practiceWord, setPracticeWord] = useState<string>('');
  const [showQuizList, setShowQuizList] = useState(false);
  const [quizzes, setQuizzes] = useState<Array<{ _id: string; title: string; createdAt: string; questionCount: number; difficulty: string; status: string }>>([]);
  const [loadingQuizzes, setLoadingQuizzes] = useState(false);
  // Sanitize helper: loại bỏ dấu " thừa, khoảng trắng bất thường
  const sanitizeText = (s?: string): string => {
    if (!s) return '';
    let out = String(s).trim();
    // bỏ cặp \"\" bao quanh hoặc lặp lại
    out = out.replace(/^"+|"+$/g, '');
    // thu gọn khoảng trắng
    out = out.replace(/\s+/g, ' ').trim();
    return out;
  };


  // Toast system
  const { toasts, success, error: showError, warning, removeToast } = useToast();

  // Storage keys
  const STORAGE_KEY_VOCAB_RESULT = 'vocab_result_last';
  const STORAGE_KEY_VOCAB_SOURCE = 'vocab_result_source'; // textUploadId or content hash

  // Load cached result on mount (if any and no new state provided)
  useEffect(() => {
    try {
      const hasIncoming = !!(location.state && ((location.state as { textUploadId?: string; content?: string }).textUploadId || (location.state as { content?: string }).content));
      if (hasIncoming) return; // Will analyze fresh below
      const cached = localStorage.getItem(STORAGE_KEY_VOCAB_RESULT);
      if (cached) {
        const parsed: AnalysisResult = JSON.parse(cached);
        if (parsed && parsed.vocabularies && parsed.vocabularies.length > 0) {
          setResult(parsed);
          setLoading(false);
        }
      }
    } catch {
      // ignore
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Phát âm từ: ưu tiên audioUrl trả về, fallback Web Speech API
  const speakWord = async (text: string, audioUrl?: string) => {
    try {
      if (audioUrl) {
        const audio = new Audio(audioUrl);
        await audio.play();
        return;
      }
      const synth: SpeechSynthesis | undefined = (typeof window !== 'undefined' ? window.speechSynthesis : undefined);
      const hasUtter = typeof (window as unknown as Record<string, unknown>).SpeechSynthesisUtterance !== 'undefined';
      if (synth && hasUtter) {
        const utter = new (window as unknown as { SpeechSynthesisUtterance: new (t: string) => SpeechSynthesisUtterance }).SpeechSynthesisUtterance(text);
        const voices: SpeechSynthesisVoice[] = synth.getVoices ? synth.getVoices() : [];
        const en = voices.find((v) => (v.lang || '').toLowerCase().startsWith('en'));
        if (en) utter.voice = en;
        utter.lang = en?.lang || 'en-US';
        synth.cancel();
        synth.speak(utter);
        return;
      }
      showError('Không phát âm được');
    } catch {
      showError('Không phát âm được');
    }
  };

  const fetchQuizzes = async () => {
    setLoadingQuizzes(true);
    try {
      const token = localStorage.getItem('token');
      if (!token) return;

      const response = await fetch('http://localhost:3000/api/quiz/list', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const data = await response.json();
        setQuizzes(data.data?.quizzes || []);
      }
    } catch (error) {
      console.error('Error fetching quizzes:', error);
    } finally {
      setLoadingQuizzes(false);
    }
  };

  const createQuizFromVocab = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token || !result) return;

      const words = result.vocabularies.slice(0, 10).map(v => ({
        word: v.word,
        meaning: v.meaning,
        level: v.level || 'intermediate'
      }));

      console.log('Creating quiz from vocab:', { words, result });

      const response = await fetch('http://localhost:3000/api/quiz/create-manual', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          words,
          type: 'mixed',
          difficulty: 'medium',
          questionCount: Math.min(words.length, 10),
          title: `Quiz từ phân tích văn bản - ${new Date().toLocaleDateString('vi-VN')}`
        })
      });

      console.log('Quiz creation response:', response.status, response.statusText);

      if (response.ok) {
        const data = await response.json();
        console.log('Quiz created successfully:', data);
        success('Tạo quiz thành công!');
        // Refresh quiz list và giữ nguyên trang kết quả
        await fetchQuizzes();
        setShowQuizList(true);
      } else {
        const errorData = await response.json();
        console.error('Quiz creation failed:', errorData);
        showError(`Lỗi: ${errorData.message || 'Không thể tạo quiz'}`);
      }
    } catch (error) {
      console.error('Error creating quiz:', error);
      showError('Lỗi khi tạo quiz');
    }
  };

  // Quick-add word to vocabulary
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const quickAdd = async (word: string) => {
    try {
      const token = localStorage.getItem('token') || '';
      const resp = await fetch('http://localhost:3000/api/vocabulary/quick-add', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ word })
      });
      const data = await resp.json();
      if (resp.ok && data.success) {
        success('Đã thêm vào bộ từ');
      } else {
        showError(data.message || 'Không thêm được');
      }
    } catch {
      showError('Không thêm được');
    }
  };

  // Load flashcard sets (for choose-set modal)
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const loadSets = async () => {
    try {
      const token = localStorage.getItem('token') || '';
      const r = await fetch('http://localhost:3000/api/flashcards', { headers: { 'Authorization': `Bearer ${token}` } });
      const d = await r.json();
      if (r.ok && d?.success) {
        const mapped = (d.data || []).map((s: { _id: string; name: string }) => ({ id: s._id, name: s.name }));
        setSets(mapped);
      }
    } catch {
      // ignore
    }
  };

  // Create new flashcard set quickly
  const createSetQuick = async (): Promise<string | null> => {
    const name = (newSetName || '').trim();
    if (!name) { warning('Nhập tên bộ trước'); return null; }
    try {
      const token = localStorage.getItem('token') || '';
      const r = await fetch('http://localhost:3000/api/flashcards', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ name, cards: [] })
      });
      const d = await r.json();
      if (r.ok && d?.success) {
        const id = d.data?._id as string;
        setSets(prev => [{ id, name: d.data?.name || name }, ...prev]);
        setNewSetName('');
        success('Đã tạo bộ mới');
        return id;
      }
      showError(d?.message || 'Tạo bộ thất bại');
      return null;
    } catch {
      showError('Tạo bộ thất bại');
      return null;
    }
  };

  // Add current word as a card to a set
  const addWordToSet = async (setId: string, vocab: Vocabulary) => {
    if (!setId) return;
    setBusyAdd(true);
    try {
      const token = localStorage.getItem('token') || '';
      const card = {
        front: { word: vocab.word, pronunciation: vocab.pronunciation, level: vocab.level },
        back: { meaning: sanitizeText(vocab.meaning) }
      };
      const r = await fetch(`http://localhost:3000/api/flashcards/${encodeURIComponent(setId)}/cards`, {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ card })
      });
      const d = await r.json();
      if (r.ok && d?.success) {
        success('Đã thêm vào bộ flashcard');
        setShowSetModal(false);
        setAddingWord(null);
      } else {
        showError(d?.message || 'Thêm thẻ thất bại');
      }
    } catch {
      showError('Thêm thẻ thất bại');
    } finally {
      setBusyAdd(false);
    }
  };

  // (Đã bỏ re-analyze inline; giữ helper nếu cần tái sử dụng sau)

  useEffect(() => {
    const analyzeText = async () => {
      try {
        setLoading(true);
        setError(null);

        const { textUploadId, content } = (location.state || {}) as { textUploadId?: string; content?: string };
        if (!textUploadId && !content) {
          // If no incoming state, try cached
          const cached = localStorage.getItem(STORAGE_KEY_VOCAB_RESULT);
          if (cached) {
            const parsed: AnalysisResult = JSON.parse(cached);
            setResult(parsed);
            setLoading(false);
            return;
          } else {
            setError('Không có dữ liệu để phân tích');
            setLoading(false);
            return;
          }
        }

        const token = localStorage.getItem('token');
        if (!token) {
          setError('Chưa đăng nhập');
          setLoading(false);
          return;
        }

        const response = await fetch('http://localhost:3000/api/vocabulary/extract', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({
            textUploadId: textUploadId || null,
            text: content || null
          })
        });

        let data: ApiExtractResponse | null = null;
        try { data = await response.json(); } catch { /* ignore */ }

        if (!response.ok) {
          const msg = (data && data.message) ? data.message : `Lỗi ${response.status}: ${response.statusText || 'Không thể phân tích văn bản'}`;
          setError(msg);
          setLoading(false);
          return;
        }

        if (data && data.success) {
          const payload = data.data as ExtractPayload;
          const totalWords = payload.originalText.split(/\s+/).length;
          const totalSentences = payload.originalText.split(/[.!?]+/).filter((s: string) => s.trim()).length;
          const difficultWords = payload.vocabularies.filter((v: Vocabulary) => v.difficulty === 'hard' || v.level === 'C1' || v.level === 'C2').length;

          const computed: AnalysisResult = {
            totalWords,
            totalSentences,
            difficultWords,
            vocabularies: payload.vocabularies,
            source: payload.source,
            originalText: payload.originalText,
            translatedText: payload.translatedText || '',
            cefrDistribution: payload.cefrDistribution
          };
          setResult(computed);
          if (payload.aiLimited) {
            warning('AI đang quá tải, hiển thị kết quả cơ bản (thiếu gợi ý AI)');
          }
          // Persist latest successful analysis
          try {
            localStorage.setItem(STORAGE_KEY_VOCAB_RESULT, JSON.stringify(computed));
            const sourceKey = textUploadId ? `id:${textUploadId}` : content ? `text:${(content || '').slice(0,200)}` : '';
            if (sourceKey) localStorage.setItem(STORAGE_KEY_VOCAB_SOURCE, sourceKey);
          } catch {
            // ignore
          }
        } else {
          setError((data && data.message) || 'Lỗi khi phân tích văn bản');
        }
      } catch (err: unknown) {
        const errorMessage = err instanceof Error ? err.message : 'Lỗi khi phân tích văn bản';
        setError(errorMessage);
        console.error('Analysis error:', err);
      } finally {
        setLoading(false);
      }
    };
    analyzeText();
  }, [location.state]);

  // Fetch quizzes when modal opens
  useEffect(() => {
    if (showQuizList) {
      fetchQuizzes();
    }
  }, [showQuizList]);

  const getLevelBadgeClass = (level: string) => {
    const base = 'px-2 py-0.5 text-xs font-semibold rounded-full';
    if (level.startsWith('A')) return `${base} bg-green-100 text-green-800`;
    if (level.startsWith('B')) return `${base} bg-yellow-100 text-yellow-800`;
    if (level.startsWith('C')) return `${base} bg-red-100 text-red-800`;
    return `${base} bg-gray-100 text-gray-800`;
  };

  const openModal = () => {
    setShowModal(true);
    setSelected({});
  };

  const confirmCreate = () => {
    if (selectedCount === 0) {
      warning('Vui lòng chọn ít nhất 1 từ để tạo flashcard');
      return;
    }
    const selectedWords = result?.vocabularies
      .filter((v: Vocabulary & { _id?: string }) => selected[String(((v as { _id?: string })._id || v.word))] === true)
      .map((v: Vocabulary & { _id?: string }) => ({
        word: v.word,
        pronunciation: v.pronunciation,
        type: v.partOfSpeech,
        level: v.level,
        meaning: v.meaning,
        example: v.example,
        synonyms: v.synonyms,
      })) || [];

    setShowModal(false);
    navigate('/flashcards', { state: { selectedWords } });
  };

  // Thêm function để refresh stats
  const refreshPronunciationStats = async () => {
    // Trigger event để PronunciationStats component refresh
    window.dispatchEvent(new CustomEvent('pronunciationStatsUpdated'));
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-gray-600">Đang phân tích...</div>
    );
  }
  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center text-red-600">{error}</div>
    );
  }
  if (!result) return null;

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 font-sans">
      <ToastContainer toasts={toasts} onRemove={removeToast} />
      {/* Animated background elements */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-80 h-80 rounded-full bg-gradient-to-br from-blue-200/30 to-purple-200/30 animate-pulse"></div>
        <div className="absolute -bottom-40 -left-40 w-96 h-96 rounded-full bg-gradient-to-tr from-indigo-200/20 to-pink-200/20 animate-pulse delay-1000"></div>
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-64 h-64 rounded-full bg-gradient-to-r from-cyan-200/10 to-blue-200/10 animate-spin-slow"></div>
      </div>

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Enhanced Header with animations */}
        <header className="text-center mb-12 animate-slideDown">
          <div className="inline-flex items-center gap-3 mb-4">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center shadow-lg animate-scaleIn">
              <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <h1 className="text-4xl lg:text-6xl font-black bg-gradient-to-r from-blue-600 via-purple-600 to-indigo-600 bg-clip-text text-transparent">
              Kết quả Phân tích
            </h1>
          </div>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto leading-relaxed animate-fadeIn delay-200">
            🎯 Phân tích thông minh • 📚 Từ vựng được phân loại theo cấp độ • 🚀 Tạo quiz và flashcard ngay lập tức
          </p>
          
          {/* Action buttons with enhanced design */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mt-8 animate-slideUp delay-300">
            <button
              onClick={() => navigate('/hoc-tu-vung')}
              className="group flex items-center gap-3 px-6 py-3 bg-white/80 backdrop-blur-sm border border-gray-200 rounded-2xl text-gray-700 hover:bg-white hover:border-blue-300 hover:shadow-lg transition-all duration-300 hover-lift"
            >
              <svg className="w-5 h-5 group-hover:scale-110 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 15l-3-3m0 0l3-3m-3 3h8M3 12a9 9 0 1118 0 9 9 0 01-18 0z" />
              </svg>
              Phân tích văn bản khác
            </button>
            <button
              onClick={openModal}
              className="group flex items-center gap-3 px-8 py-3 bg-gradient-to-r from-blue-500 to-purple-600 text-white rounded-2xl hover:from-blue-600 hover:to-purple-700 shadow-lg hover:shadow-xl transition-all duration-300 hover-lift"
            >
              <svg className="w-5 h-5 group-hover:scale-110 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
              </svg>
              Tạo Flashcard
              <span className="bg-white/20 px-2 py-1 rounded-lg text-xs font-medium">HOT</span>
            </button>
            <button
              onClick={() => setShowQuizList(true)}
              className="group flex items-center gap-3 px-6 py-3 bg-gradient-to-r from-green-500 to-teal-600 text-white rounded-2xl hover:from-green-600 hover:to-teal-700 shadow-lg hover:shadow-xl transition-all duration-300 hover-lift"
            >
              <svg className="w-5 h-5 group-hover:scale-110 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
              </svg>
              Tạo Quiz
              <span className="bg-white/20 px-2 py-1 rounded-lg text-xs font-medium">NEW</span>
            </button>
          </div>
        </header>

        {/* Bỏ phần re-analyze inline để tránh trùng với UC01 */}

        {/* Bỏ section bản gốc phía trên theo yêu cầu */}

        {/* Enhanced Stats Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-12 animate-slideUp delay-500">
          <div className="group relative bg-white/80 backdrop-blur-sm p-6 rounded-2xl shadow-lg hover:shadow-xl transition-all duration-300 border border-white/20 hover-lift">
            <div className="absolute inset-0 bg-gradient-to-br from-blue-500/10 to-purple-500/10 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
            <div className="relative flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-500 to-blue-600 text-white flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform duration-300">
                <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h7" />
                </svg>
              </div>
              <div>
                <div className="text-sm font-medium text-gray-500 mb-1">Tổng số từ</div>
                <div className="text-3xl font-black text-gray-900 group-hover:text-blue-600 transition-colors">{result.totalWords}</div>
              </div>
            </div>
          </div>

          <div className="group relative bg-white/80 backdrop-blur-sm p-6 rounded-2xl shadow-lg hover:shadow-xl transition-all duration-300 border border-white/20 hover-lift">
            <div className="absolute inset-0 bg-gradient-to-br from-purple-500/10 to-pink-500/10 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
            <div className="relative flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-purple-500 to-purple-600 text-white flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform duration-300">
                <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
                </svg>
              </div>
              <div>
                <div className="text-sm font-medium text-gray-500 mb-1">Số câu</div>
                <div className="text-3xl font-black text-gray-900 group-hover:text-purple-600 transition-colors">{result.totalSentences}</div>
              </div>
            </div>
          </div>

          <div className="group relative bg-white/80 backdrop-blur-sm p-6 rounded-2xl shadow-lg hover:shadow-xl transition-all duration-300 border border-white/20 hover-lift">
            <div className="absolute inset-0 bg-gradient-to-br from-red-500/10 to-orange-500/10 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
            <div className="relative flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-red-500 to-red-600 text-white flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform duration-300">
                <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
              </div>
              <div>
                <div className="text-sm font-medium text-gray-500 mb-1">Từ khó</div>
                <div className="text-3xl font-black text-gray-900 group-hover:text-red-600 transition-colors">{result.difficultWords}</div>
              </div>
            </div>
          </div>

          <div className="group relative bg-white/80 backdrop-blur-sm p-6 rounded-2xl shadow-lg hover:shadow-xl transition-all duration-300 border border-white/20 hover-lift">
            <div className="absolute inset-0 bg-gradient-to-br from-green-500/10 to-teal-500/10 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
            <div className="relative flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-green-500 to-green-600 text-white flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform duration-300">
                <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
              </div>
              <div>
                <div className="text-sm font-medium text-gray-500 mb-1">Cấp độ</div>
                <div className="text-2xl font-black text-gray-900 group-hover:text-green-600 transition-colors">
                  {result.difficultWords > result.totalWords * 0.3 ? 'Khó' : 
                   result.difficultWords > result.totalWords * 0.15 ? 'Trung bình' : 'Dễ'}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Full Original Text + Translation below */}
        <div className="mb-8">
          <div className="bg-indigo-50 border-l-4 border-indigo-400 rounded-md p-4 mb-6">
            <h2 className="text-lg font-bold mb-1">Bản gốc:</h2>
            <p className="text-gray-800 whitespace-pre-wrap">{result.originalText}</p>
          </div>
          {result.translatedText && (
            <div className="bg-blue-50 border-l-4 border-blue-400 rounded-md p-4">
              <h2 className="text-lg font-bold mb-1">Bản dịch:</h2>
              <p className="text-gray-800 whitespace-pre-wrap">{result.translatedText}</p>
            </div>
          )}
        </div>

        {/* Vocabulary List */}
        <main>
          <div className="space-y-4">
            {result.vocabularies.map((item: Vocabulary & { _id?: string }) => (
              <div key={((item as { _id?: string })._id || item.word)} className="card-base bg-white p-6 rounded-xl shadow-md transition-all duration-300 hover:shadow-lg hover:border-primary-300">
                <div>
                  {/* Word and Pronunciation */}
                  <div className="flex items-center gap-4 mb-2">
                    <h3 className="text-2xl font-bold text-gray-900">{item.word}</h3>
                    <span className="text-gray-500 font-mono text-sm">{item.pronunciation}</span>
                    <button className="text-gray-400 hover:text-primary-600 transition" onClick={() => speakWord(item.word, item.audioUrl)} title="Phát âm">
                      <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
                        <path d="M9 4L5.5 7H3a1 1 0 00-1 1v2a1 1 0 001 1h2.5L9 14V4zM12.54 5.46a1 1 0 10-1.08 1.68A3 3 0 0113 10a3 3 0 01-1.54 2.86 1 1 0 101.08 1.68A5 5 0 0015 10a5 5 0 00-2.46-4.54zM14.95 3.05a1 1 0 10-1.41 1.41A6.98 6.98 0 0117 10a6.98 6.98 0 01-3.46 5.54 1 1 0 101.41 1.41A8.98 8.98 0 0019 10a8.98 8.98 0 00-4.05-6.95z"/>
                      </svg>
                    </button>
                    <button 
                      className="text-gray-400 hover:text-green-600 transition" 
                      onClick={() => {
                        setPracticeWord(item.word);
                        setShowPronunciationPractice(true);
                      }} 
                      title="Luyện phát âm"
                    >
                      <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M7 4a3 3 0 016 0v4a3 3 0 11-6 0V4zm4 10.93A7.001 7.001 0 0017 8a1 1 0 10-2 0A5 5 0 015 8a1 1 0 00-2 0 7.001 7.001 0 006 6.93V17H6a1 1 0 100 2h8a1 1 0 100-2h-3v-2.07z" clipRule="evenodd"/>
                      </svg>
                    </button>
                  </div>

                  {/* Type and Level */}
                  <div className="flex items-center gap-3 mb-3">
                    <span className="text-sm font-semibold text-gray-600 italic">{item.partOfSpeech}{item.partOfSpeechVi ? ` · ${item.partOfSpeechVi}` : ''}</span>
                    <span className={getLevelBadgeClass(item.level)}>{item.level}</span>
                  </div>

                  {/* Meaning and Definition like flashcard */}
                  {item.meaning && (
                    <p className="text-gray-800 mb-2"><strong>Nghĩa:</strong> {sanitizeText(item.meaning)}</p>
                  )}
                  {item.definition && (
                    <p className="text-gray-700 mb-2"><strong>Định nghĩa:</strong> {sanitizeText(item.definition)}</p>
                  )}
                  {item.example && (
                    <p className="text-gray-600 italic"><strong>Ví dụ:</strong> {sanitizeText(item.example)}</p>
                  )}
                  {item.exampleVi && (
                    <p className="text-gray-600 text-sm"><strong>Dịch ví dụ:</strong> {sanitizeText(item.exampleVi)}</p>
                  )}

                  {/* AI Suggestions */}
                  {(item.topic || item.gloss || (item.collocations && item.collocations.length>0) || item.exampleAi) && (
                    <div className="mt-4 p-4 rounded-xl border border-blue-200 bg-blue-50">
                      <div className="flex items-center gap-2 mb-2">
                        {item.topic && (
                          <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-blue-100 text-blue-800">{item.topic}</span>
                        )}
                        {item.cefrAi && (
                          <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${item.cefrAi.startsWith('A') ? 'bg-green-100 text-green-800' : item.cefrAi.startsWith('B') ? 'bg-yellow-100 text-yellow-800' : 'bg-red-100 text-red-800'}`}>{item.cefrAi}</span>
                        )}
                        {typeof item.usefulness === 'number' && (
                          <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-purple-100 text-purple-800">Useful {item.usefulness}</span>
                        )}
                      </div>
                      {item.gloss && (
                        <p className="text-gray-800 mb-1"><strong>Gloss:</strong> {item.gloss}</p>
                      )}
                      {item.sense && (
                        <p className="text-gray-700 mb-1"><strong>Nghĩa theo ngữ cảnh:</strong> {sanitizeText(item.sense)}</p>
                      )}
                      {item.collocations && item.collocations.length>0 && (
                        <div className="flex flex-wrap gap-2 mt-1">
                          {item.collocations.slice(0,6).map(c => (
                            <span key={c} className="px-2 py-1 rounded-md bg-white border text-xs text-gray-700">{c}</span>
                          ))}
                        </div>
                      )}
                      {item.exampleAi && (
                        <div className="mt-2 text-sm">
                          <div className="text-gray-800 italic">“{item.exampleAi}”</div>
                          {item.exampleAiVi && <div className="text-gray-600">“{sanitizeText(item.exampleAiVi)}”</div>}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Synonyms */}
                  {item.synonyms.length > 0 && (
                    <div className="mt-4 flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-gray-500">Đồng nghĩa:</span>
                      {item.synonyms.map(syn => (
                        <span key={syn} className="px-2 py-1 text-xs bg-gray-100 text-gray-700 rounded-md">{syn}</span>
                      ))}
                    </div>
                  )}
                </div>

              </div>
            ))}
          </div>
        </main>
      </div>

      {/* Selection Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/40" onClick={() => setShowModal(false)}></div>
          <div className="relative z-10 w-full max-w-2xl bg-white rounded-2xl shadow-xl border border-[var(--border-color)] p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold">Chọn từ để tạo Flashcard</h3>
              <button className="text-gray-500 hover:text-gray-700" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="max-h-[360px] overflow-auto border border-[var(--border-color)] rounded-lg">
              {result.vocabularies.map((v: Vocabulary & { _id?: string }) => (
                <label key={((v as { _id?: string })._id || v.word)} className="flex items-center justify-between px-4 py-3 hover:bg-[var(--bg-surface)] cursor-pointer border-b border-[var(--border-color)] last:border-b-0">
                  <div className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      checked={!!selected[String(((v as { _id?: string })._id || v.word))]}
                      onChange={(e) => setSelected((s: Record<string, boolean>) => {
                        const key = String(((v as { _id?: string })._id || v.word));
                        return { ...s, [key]: e.target.checked };
                      })}
                      className="w-4 h-4"
                    />
                    <div>
                      <div className="font-semibold text-gray-900">{v.word} <span className="text-gray-500 font-mono text-xs ml-2">{v.pronunciation}</span></div>
                      <div className="text-xs text-gray-500 capitalize">{v.partOfSpeech}</div>
                    </div>
                  </div>
                  <span className={getLevelBadgeClass(v.level)}>{v.level}</span>
                </label>
              ))}
            </div>
            <div className="flex items-center justify-between mt-4">
              <div className="text-sm text-gray-600">Đã chọn: <span className="font-bold text-gray-900">{selectedCount}</span> từ</div>
              <div className="flex items-center gap-2">
                <button className="btn bg-white border border-[var(--border-color)]" onClick={() => setSelected({})}>Bỏ chọn</button>
                <button className="btn btn-primary disabled:opacity-60" disabled={selectedCount===0} onClick={confirmCreate}>Xác nhận</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Choose Flashcard Set Modal */}
      {showSetModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/40" onClick={() => { if (!busyAdd) { setShowSetModal(false); setAddingWord(null); } }}></div>
          <div className="relative z-10 w-full max-w-lg bg-white rounded-2xl shadow-xl border border-[var(--border-color)] p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold">Chọn bộ flashcard</h3>
              <button className="text-gray-500 hover:text-gray-700" onClick={() => { if (!busyAdd) { setShowSetModal(false); setAddingWord(null); } }}>✕</button>
            </div>
            <div className="space-y-3 max-h-[340px] overflow-auto">
              {sets.length === 0 && (
                <div className="text-sm text-[var(--text-secondary)]">Chưa có bộ nào. Hãy tạo bộ mới bên dưới.</div>
              )}
              {sets.map(s => (
                <button
                  key={s.id}
                  disabled={busyAdd}
                  onClick={() => addingWord && addWordToSet(s.id, addingWord)}
                  className={`w-full text-left px-4 py-3 rounded-lg border border-[var(--border-color)] hover:bg-[var(--bg-surface)] ${busyAdd ? 'opacity-60 cursor-not-allowed' : ''}`}
                >
                  <div className="font-semibold text-gray-900">{s.name}</div>
                </button>
              ))}
            </div>
            <div className="mt-5 border-t border-[var(--border-color)] pt-4">
              <div className="text-sm font-semibold text-gray-700 mb-2">Tạo bộ mới</div>
              <div className="flex items-center gap-2">
                <input className="input-base flex-1" placeholder="Tên bộ flashcard" value={newSetName} onChange={(e)=>setNewSetName(e.target.value)} />
                <button className="btn bg-white border border-[var(--border-color)]" disabled={busyAdd} onClick={async ()=>{
                  const id = await createSetQuick();
                  if (id && addingWord) {
                    await addWordToSet(id, addingWord);
                  }
                }}>{busyAdd ? 'Đang tạo...' : 'Tạo & thêm'}</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Toasts */}
      <div className="fixed top-4 right-4 space-y-2 z-[60]">
        {toasts.map(t => (
          <div key={t.id} className={`px-4 py-2 rounded-lg shadow-md text-sm font-semibold ${t.type==='error' ? 'bg-red-600 text-white' : t.type==='warning' ? 'bg-yellow-500 text-white' : 'bg-green-600 text-white'}`}>{t.message}</div>
        ))}
      </div>

      {/* Pronunciation Practice Modal */}
      {showPronunciationPractice && (
        <PronunciationPractice
          word={practiceWord}
          onResult={async (result) => {
            console.log('Pronunciation result:', result);
            success(`Phát âm: ${result.accuracy}% - ${result.overallRating === 'excellent' ? 'Xuất sắc' : result.overallRating === 'good' ? 'Tốt' : result.overallRating === 'needs_improvement' ? 'Cần cải thiện' : 'Cần luyện tập'}`);
            
            // Refresh pronunciation stats
            await refreshPronunciationStats();
          }}
          onClose={() => {
            setShowPronunciationPractice(false);
            setPracticeWord('');
          }}
        />
      )}

      {/* Quiz List Modal */}
      {showQuizList && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[80vh] overflow-hidden animate-scaleIn">
            <div className="flex items-center justify-between p-6 border-b border-gray-200">
              <div>
                <h3 className="text-2xl font-bold text-gray-900">📝 Danh sách Quiz</h3>
                <p className="text-gray-600 mt-1">Tạo quiz mới từ từ vựng đã phân tích hoặc chọn quiz có sẵn</p>
              </div>
              <button 
                onClick={() => setShowQuizList(false)}
                className="w-10 h-10 bg-gray-100 hover:bg-gray-200 rounded-full flex items-center justify-center text-gray-500 hover:text-gray-700 transition-colors"
                title="Đóng danh sách quiz"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="p-6">
              {/* Create New Quiz Button */}
              <div className="mb-6 p-4 bg-gradient-to-r from-green-50 to-teal-50 rounded-2xl border border-green-200">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-lg font-semibold text-green-800 mb-1">Tạo Quiz từ từ vựng</h4>
                    <p className="text-green-600 text-sm">Tạo quiz mới từ {Math.min(result?.vocabularies.length || 0, 10)} từ vựng đã phân tích</p>
                  </div>
                  <button
                    onClick={createQuizFromVocab}
                    className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-green-500 to-teal-600 text-white rounded-xl hover:from-green-600 hover:to-teal-700 shadow-lg hover:shadow-xl transition-all duration-300"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                    </svg>
                    Tạo Quiz Mới
                  </button>
                </div>
              </div>

              {/* Existing Quizzes */}
              <div>
                <h4 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  Quiz có sẵn
                </h4>

                {loadingQuizzes ? (
                  <div className="flex items-center justify-center py-12">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                    <span className="ml-2 text-gray-600">Đang tải...</span>
                  </div>
                ) : quizzes.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-h-96 overflow-y-auto">
                    {quizzes.map((quiz) => (
                      <div key={quiz._id} className="group bg-white border border-gray-200 rounded-xl p-4 hover:border-blue-300 hover:shadow-lg transition-all duration-300">
                        <div className="flex items-start justify-between mb-3">
                          <div className="flex-1">
                            <h5 className="font-semibold text-gray-900 group-hover:text-blue-600 transition-colors line-clamp-2">
                              {quiz.title}
                            </h5>
                            <div className="flex items-center gap-3 mt-2 text-sm text-gray-500">
                              <span className="flex items-center gap-1">
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                                {quiz.questionCount} câu
                              </span>
                              <span className="flex items-center gap-1">
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                                {new Date(quiz.createdAt).toLocaleDateString('vi-VN')}
                              </span>
                            </div>
                          </div>
                          <span className={`px-2 py-1 rounded-lg text-xs font-medium ${
                            quiz.difficulty === 'easy' ? 'bg-green-100 text-green-700' :
                            quiz.difficulty === 'medium' ? 'bg-yellow-100 text-yellow-700' :
                            'bg-red-100 text-red-700'
                          }`}>
                            {quiz.difficulty === 'easy' ? 'Dễ' : quiz.difficulty === 'medium' ? 'Trung bình' : 'Khó'}
                          </span>
                        </div>
                        
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className={`px-2 py-1 rounded-lg text-xs font-medium ${
                              quiz.status === 'active' ? 'bg-blue-100 text-blue-700' :
                              quiz.status === 'completed' ? 'bg-green-100 text-green-700' :
                              'bg-gray-100 text-gray-700'
                            }`}>
                              {quiz.status === 'active' ? 'Hoạt động' :
                               quiz.status === 'completed' ? 'Hoàn thành' : 'Nháp'}
                            </span>
                          </div>
                          <button
                            onClick={() => {
                              navigate('/quiz', { state: { quizId: quiz._id } });
                              setShowQuizList(false);
                            }}
                            className="flex items-center gap-2 px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors text-sm font-medium"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.828 14.828a4 4 0 01-5.656 0M9 10h1.01M15 10h1.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                            Làm bài
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-12">
                    <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                      <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                      </svg>
                    </div>
                    <p className="text-gray-500 mb-4">Chưa có quiz nào</p>
                    <button
                      onClick={createQuizFromVocab}
                      className="btn btn-primary"
                    >
                      Tạo Quiz đầu tiên
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Toast notifications */}
      <div className="fixed bottom-4 right-4 space-y-2 z-50">
        {toasts.map((t) => (
          <div key={t.id} className={`px-4 py-3 rounded-lg shadow-lg text-white transform transition-all duration-300 ${t.type === 'error' ? 'bg-red-500' : t.type === 'warning' ? 'bg-yellow-500' : 'bg-green-500'}`}>
            {t.message}
          </div>
        ))}
      </div>
    </div>
  );
};

export default VocabularyResult;


