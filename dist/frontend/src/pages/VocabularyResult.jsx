"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
Object.defineProperty(exports, "__esModule", { value: true });
const react_1 = require("react");
const react_router_dom_1 = require("react-router-dom");
const VocabularyResult = () => {
    const navigate = (0, react_router_dom_1.useNavigate)();
    const location = (0, react_router_dom_1.useLocation)();
    const [result, setResult] = (0, react_1.useState)(null);
    const [loading, setLoading] = (0, react_1.useState)(true);
    const [error, setError] = (0, react_1.useState)(null);
    // Modal state
    const [showModal, setShowModal] = (0, react_1.useState)(false);
    const [selected, setSelected] = (0, react_1.useState)({});
    const selectedCount = Object.values(selected).filter(Boolean).length;
    // Toasts
    const [toasts, setToasts] = (0, react_1.useState)([]);
    const pushToast = (msg, type) => {
        const id = Date.now() + Math.random();
        setToasts((t) => [...t, { id, msg, type }]);
        setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 2600);
    };
    // Phát âm từ: ưu tiên Web Speech API, fallback backend TTS
    const speakWord = (text) => __awaiter(void 0, void 0, void 0, function* () {
        try {
            const synth = (typeof window !== 'undefined' ? window.speechSynthesis : undefined);
            const hasUtter = typeof window.SpeechSynthesisUtterance !== 'undefined';
            if (synth && hasUtter) {
                const utter = new window.SpeechSynthesisUtterance(text);
                const voices = synth.getVoices ? synth.getVoices() : [];
                const en = voices.find((v) => (v.lang || '').toLowerCase().startsWith('en'));
                if (en)
                    utter.voice = en;
                utter.lang = (en === null || en === void 0 ? void 0 : en.lang) || 'en-US';
                synth.cancel();
                synth.speak(utter);
                return;
            }
            const token = localStorage.getItem('token') || '';
            const resp = yield fetch(`http://localhost:3000/api/vocabulary/tts?word=${encodeURIComponent(text)}`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            const data = (yield resp.json());
            const b64 = data && data.data ? data.data.audioContent : undefined;
            if ((data === null || data === void 0 ? void 0 : data.success) && b64) {
                const audio = new Audio(`data:audio/mp3;base64,${b64}`);
                audio.play();
            }
            else {
                pushToast('Không phát âm được', 'error');
            }
        }
        catch (_a) {
            pushToast('Không phát âm được', 'error');
        }
    });
    (0, react_1.useEffect)(() => {
        const analyzeText = () => __awaiter(void 0, void 0, void 0, function* () {
            try {
                setLoading(true);
                setError(null);
                const { textUploadId, content } = (location.state || {});
                if (!textUploadId && !content) {
                    setError('Không có dữ liệu để phân tích');
                    setLoading(false);
                    return;
                }
                const token = localStorage.getItem('token');
                if (!token) {
                    setError('Chưa đăng nhập');
                    setLoading(false);
                    return;
                }
                const response = yield fetch('http://localhost:3000/api/vocabulary/extract', {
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
                if (!response.ok)
                    throw new Error('Lỗi khi phân tích văn bản');
                const data = yield response.json();
                if (data.success) {
                    const totalWords = data.data.originalText.split(/\s+/).length;
                    const totalSentences = data.data.originalText.split(/[.!?]+/).filter((s) => s.trim()).length;
                    const difficultWords = data.data.vocabularies.filter((v) => v.difficulty === 'hard' || v.level === 'C1' || v.level === 'C2').length;
                    setResult({
                        totalWords,
                        totalSentences,
                        difficultWords,
                        vocabularies: data.data.vocabularies,
                        source: data.data.source,
                        originalText: data.data.originalText,
                        translatedText: data.data.translatedText || ''
                    });
                }
                else {
                    setError(data.message || 'Lỗi khi phân tích văn bản');
                }
            }
            catch (err) {
                const errorMessage = err instanceof Error ? err.message : 'Lỗi khi phân tích văn bản';
                setError(errorMessage);
                console.error('Analysis error:', err);
            }
            finally {
                setLoading(false);
            }
        });
        analyzeText();
    }, [location.state]);
    const getLevelBadgeClass = (level) => {
        const base = 'px-2 py-0.5 text-xs font-semibold rounded-full';
        if (level.startsWith('A'))
            return `${base} bg-green-100 text-green-800`;
        if (level.startsWith('B'))
            return `${base} bg-yellow-100 text-yellow-800`;
        if (level.startsWith('C'))
            return `${base} bg-red-100 text-red-800`;
        return `${base} bg-gray-100 text-gray-800`;
    };
    const openModal = () => {
        setShowModal(true);
        setSelected({});
    };
    const confirmCreate = () => {
        if (selectedCount === 0) {
            pushToast('Vui lòng chọn ít nhất 1 từ để tạo flashcard', 'warning');
            return;
        }
        const selectedWords = (result === null || result === void 0 ? void 0 : result.vocabularies.filter((v) => selected[String((v._id || v.word))] === true).map((v) => ({
            word: v.word,
            pronunciation: v.pronunciation,
            type: v.partOfSpeech,
            level: v.level,
            meaning: v.meaning,
            example: v.example,
            synonyms: v.synonyms,
        }))) || [];
        setShowModal(false);
        navigate('/flashcards', { state: { selectedWords } });
    };
    if (loading) {
        return (<div className="min-h-screen flex items-center justify-center text-gray-600">Đang phân tích...</div>);
    }
    if (error) {
        return (<div className="min-h-screen flex items-center justify-center text-red-600">{error}</div>);
    }
    if (!result)
        return null;
    return (<div className="min-h-screen bg-[var(--bg-surface)] font-sans">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <header className="flex flex-col md:flex-row justify-between md:items-center gap-4 mb-10">
          <div>
            <h1 className="text-4xl lg:text-5xl font-black text-gray-900">Kết quả Phân tích</h1>
            <p className="text-lg text-[var(--text-secondary)] mt-2">
              Dưới đây là danh sách từ vựng được AI trích xuất và phân loại từ văn bản của bạn.
            </p>
          </div>
          <div className="flex items-center gap-3 self-start md:self-center">
            <button onClick={() => navigate('/hoc-tu-vung')} className="btn bg-white border border-[var(--border-color)] text-[var(--text-primary)] hover:bg-[var(--bg-surface)] hover:border-[var(--color-gray-300)]">
              Phân tích văn bản khác
            </button>
            <button onClick={openModal} className="btn btn-primary" title="Tạo flashcard từ các từ đã phân tích">
              Tạo Flashcard
            </button>
          </div>
        </header>

        {/* Stats Header */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-10">
          <div className="card-base bg-white p-6 flex items-center gap-4 rounded-xl">
            <div className="w-12 h-12 rounded-lg bg-indigo-100 text-indigo-600 flex items-center justify-center">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h7"/></svg>
            </div>
            <div>
              <div className="text-sm text-gray-500">Tổng số từ</div>
              <div className="text-2xl font-bold text-gray-900">{result.totalWords}</div>
            </div>
          </div>
          <div className="card-base bg-white p-6 flex items-center gap-4 rounded-xl">
            <div className="w-12 h-12 rounded-lg bg-indigo-100 text-indigo-600 flex items-center justify-center">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13"/></svg>
            </div>
            <div>
              <div className="text-sm text-gray-500">Số câu</div>
              <div className="text-2xl font-bold text-gray-900">{result.totalSentences}</div>
            </div>
          </div>
          <div className="card-base bg-white p-6 flex items-center gap-4 rounded-xl">
             <div className="w-12 h-12 rounded-lg bg-indigo-100 text-indigo-600 flex items-center justify-center">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"/></svg>
            </div>
            <div>
              <div className="text-sm text-gray-500">Số từ khó</div>
              <div className="text-2xl font-bold text-gray-900">{result.difficultWords}</div>
            </div>
          </div>
        </div>

        {/* Translation of full text */}
        {result.translatedText && (<div className="card-base bg-white p-6 rounded-xl mb-8">
            <h2 className="text-xl font-bold mb-2">Bản dịch đoạn văn</h2>
            <p className="text-gray-800 whitespace-pre-wrap">{result.translatedText}</p>
          </div>)}

        {/* Vocabulary List */}
        <main>
          <div className="space-y-4">
            {result.vocabularies.map((item) => (<div key={(item._id || item.word)} className="card-base bg-white p-6 rounded-xl shadow-md transition-all duration-300 hover:shadow-lg hover:border-primary-300 flex flex-col md:flex-row items-start md:items-center gap-4">
                <div className="flex-grow">
                  {/* Word and Pronunciation */}
                  <div className="flex items-center gap-4 mb-2">
                    <h3 className="text-2xl font-bold text-gray-900">{item.word}</h3>
                    <span className="text-gray-500 font-mono text-sm">{item.pronunciation}</span>
                    <button className="text-gray-400 hover:text-primary-600 transition" onClick={() => speakWord(item.word)} title="Phát âm">
                      <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
                        <path d="M9 4L5.5 7H3a1 1 0 00-1 1v2a1 1 0 001 1h2.5L9 14V4zM12.54 5.46a1 1 0 10-1.08 1.68A3 3 0 0113 10a3 3 0 01-1.54 2.86 1 1 0 101.08 1.68A5 5 0 0015 10a5 5 0 00-2.46-4.54zM14.95 3.05a1 1 0 10-1.41 1.41A6.98 6.98 0 0117 10a6.98 6.98 0 01-3.46 5.54 1 1 0 101.41 1.41A8.98 8.98 0 0019 10a8.98 8.98 0 00-4.05-6.95z"/>
                      </svg>
                    </button>
                  </div>

                  {/* Type and Level */}
                  <div className="flex items-center gap-3 mb-3">
                    <span className="text-sm font-semibold text-gray-600 italic">{item.partOfSpeech}</span>
                    <span className={getLevelBadgeClass(item.level)}>{item.level}</span>
                  </div>

                  {/* Meaning and Example */}
                  <p className="text-gray-800 mb-2">{item.meaning}</p>
                  <p className="text-gray-600 italic">"{item.example}"</p>

                  {/* Synonyms */}
                  {item.synonyms.length > 0 && (<div className="mt-4 flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-gray-500">Đồng nghĩa:</span>
                      {item.synonyms.map(syn => (<span key={syn} className="px-2 py-1 text-xs bg-gray-100 text-gray-700 rounded-md">{syn}</span>))}
                    </div>)}
                </div>

                {/* Action Button */}
                <div className="w-full md:w-auto mt-4 md:mt-0">
                  <button className="btn btn-primary w-full md:w-auto text-sm py-2 px-4 flex items-center gap-2">
                     <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                        <path d="M10.75 4.75a.75.75 0 00-1.5 0v4.5h-4.5a.75.75 0 000 1.5h4.5v4.5a.75.75 0 001.5 0v-4.5h4.5a.75.75 0 000-1.5h-4.5v-4.5z"/>
                      </svg>
                    <span>Thêm vào bộ từ</span>
                  </button>
                </div>
              </div>))}
          </div>
        </main>
      </div>

      {/* Selection Modal */}
      {showModal && (<div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/40" onClick={() => setShowModal(false)}></div>
          <div className="relative z-10 w-full max-w-2xl bg-white rounded-2xl shadow-xl border border-[var(--border-color)] p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold">Chọn từ để tạo Flashcard</h3>
              <button className="text-gray-500 hover:text-gray-700" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <div className="max-h-[360px] overflow-auto border border-[var(--border-color)] rounded-lg">
              {result.vocabularies.map((v) => (<label key={(v._id || v.word)} className="flex items-center justify-between px-4 py-3 hover:bg-[var(--bg-surface)] cursor-pointer border-b border-[var(--border-color)] last:border-b-0">
                  <div className="flex items-center gap-3">
                    <input type="checkbox" checked={!!selected[String((v._id || v.word))]} onChange={(e) => setSelected((s) => {
                    const key = String((v._id || v.word));
                    return Object.assign(Object.assign({}, s), { [key]: e.target.checked });
                })} className="w-4 h-4"/>
                    <div>
                      <div className="font-semibold text-gray-900">{v.word} <span className="text-gray-500 font-mono text-xs ml-2">{v.pronunciation}</span></div>
                      <div className="text-xs text-gray-500 capitalize">{v.partOfSpeech}</div>
                    </div>
                  </div>
                  <span className={getLevelBadgeClass(v.level)}>{v.level}</span>
                </label>))}
            </div>
            <div className="flex items-center justify-between mt-4">
              <div className="text-sm text-gray-600">Đã chọn: <span className="font-bold text-gray-900">{selectedCount}</span> từ</div>
              <div className="flex items-center gap-2">
                <button className="btn bg-white border border-[var(--border-color)]" onClick={() => setSelected({})}>Bỏ chọn</button>
                <button className="btn btn-primary disabled:opacity-60" disabled={selectedCount === 0} onClick={confirmCreate}>Xác nhận</button>
              </div>
            </div>
          </div>
        </div>)}

      {/* Toasts */}
      <div className="fixed top-4 right-4 space-y-2 z-[60]">
        {toasts.map(t => (<div key={t.id} className={`px-4 py-2 rounded-lg shadow-md text-sm font-semibold ${t.type === 'error' ? 'bg-red-600 text-white' : t.type === 'warning' ? 'bg-yellow-500 text-white' : 'bg-green-600 text-white'}`}>{t.msg}</div>))}
      </div>
    </div>);
};
exports.default = VocabularyResult;
