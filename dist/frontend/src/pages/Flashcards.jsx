"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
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
const react_1 = __importStar(require("react"));
const react_router_dom_1 = require("react-router-dom");
// ---------- Utilities ----------
const levelBadgeClass = (level) => {
    const base = 'px-2 py-0.5 text-xs font-semibold rounded-full';
    if (!level)
        return `${base} bg-gray-100 text-gray-800`;
    if (level.startsWith('A'))
        return `${base} bg-green-100 text-green-800`;
    if (level.startsWith('B'))
        return `${base} bg-yellow-100 text-yellow-800`;
    if (level.startsWith('C'))
        return `${base} bg-red-100 text-red-800`;
    return `${base} bg-gray-100 text-gray-800`;
};
const defaultFonts = [
    'Inter, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial',
    'Georgia, serif',
    'JetBrains Mono, ui-monospace, SFMono-Regular, Menlo, Consolas',
];
// ---------- Local Storage Hook ----------
const useLocalSets = () => {
    const [sets, setSets] = (0, react_1.useState)(() => {
        try {
            const saved = localStorage.getItem('flashcardSets');
            return saved ? JSON.parse(saved) : [];
        }
        catch (_a) {
            return [];
        }
    });
    (0, react_1.useEffect)(() => {
        localStorage.setItem('flashcardSets', JSON.stringify(sets));
    }, [sets]);
    return { sets, setSets };
};
// ---------- Small UI Helpers ----------
const Toast = ({ message, type = 'success', onClose }) => {
    const base = 'px-4 py-2 rounded-lg shadow-md text-sm font-semibold';
    const color = type === 'success' ? 'bg-green-600 text-white' : type === 'error' ? 'bg-red-600 text-white' : 'bg-yellow-500 text-white';
    (0, react_1.useEffect)(() => {
        const t = setTimeout(onClose, 2600);
        return () => clearTimeout(t);
    }, [onClose]);
    return <div className={`${base} ${color}`}>{message}</div>;
};
// ---------- Component ----------
const Flashcards = () => {
    var _a, _b;
    const location = (0, react_router_dom_1.useLocation)();
    const fromSelection = (_a = location.state) === null || _a === void 0 ? void 0 : _a.selectedWords;
    // Library of sets
    const { sets, setSets } = useLocalSets();
    const [query, setQuery] = (0, react_1.useState)('');
    const [sortBy, setSortBy] = (0, react_1.useState)('time');
    const [sortDir, setSortDir] = (0, react_1.useState)('desc');
    const [openedSetId, setOpenedSetId] = (0, react_1.useState)(null);
    const openedSet = (0, react_1.useMemo)(() => sets.find(s => s.id === openedSetId) || null, [sets, openedSetId]);
    // Creator section (hidden by default)
    const [showCreator, setShowCreator] = (0, react_1.useState)(false);
    const [creatorTab, setCreatorTab] = (0, react_1.useState)('auto');
    const [setName, setSetName] = (0, react_1.useState)('Bộ flashcard mới');
    // Auto data
    const [autoCards, setAutoCards] = (0, react_1.useState)([]);
    const [carouselIndex, setCarouselIndex] = (0, react_1.useState)(0);
    // Manual builder
    const [manualForm, setManualForm] = (0, react_1.useState)({
        word: '', pronunciation: '', level: 'A1', tags: '',
        meaning: '', example: '', note: '', imageUrl: '', color: '#ffffff', fontFamily: defaultFonts[0]
    });
    const [manualCards, setManualCards] = (0, react_1.useState)([]);
    // Toasts
    const [toasts, setToasts] = (0, react_1.useState)([]);
    const pushToast = (msg, type) => {
        const id = Date.now() + Math.random();
        setToasts((t) => [...t, { id, msg, type }]);
        setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 2800);
    };
    // Initialize from selection (but do not open creator automatically)
    (0, react_1.useEffect)(() => {
        if (fromSelection && fromSelection.length) {
            const cards = fromSelection.map((w, idx) => ({
                id: `auto-${Date.now()}-${idx}`,
                front: { word: w.word, pronunciation: w.pronunciation, level: w.level, tags: [] },
                back: { meaning: w.meaning || '', example: w.example, related: w.synonyms || [] },
                appearance: { color: '#ffffff', fontFamily: defaultFonts[0] },
            }));
            setAutoCards(cards);
            setCreatorTab('auto');
            setCarouselIndex(0);
        }
    }, [fromSelection]);
    const speak = (text) => {
        if (!text)
            return;
        try {
            speechSynthesis.cancel();
            const u = new SpeechSynthesisUtterance(text);
            u.lang = 'en-US';
            speechSynthesis.speak(u);
        }
        catch (_a) { }
    };
    // Save a new set
    const [saving, setSaving] = (0, react_1.useState)(false);
    const persistSet = (cards) => __awaiter(void 0, void 0, void 0, function* () {
        if (!cards.length) {
            pushToast('Chưa có thẻ để lưu', 'warning');
            return;
        }
        const name = (setName && setName.trim()) || `Bộ flashcard ${new Date().toLocaleString()}`;
        setSaving(true);
        try {
            yield new Promise(r => setTimeout(r, 600));
            const newSet = { id: `set-${Date.now()}`, name, createdAt: Date.now(), cards };
            setSets(prev => [newSet, ...prev]);
            setShowCreator(false);
            setManualCards([]);
            pushToast('Đã lưu bộ flashcard', 'success');
        }
        catch (_a) {
            pushToast('Lưu thất bại', 'error');
        }
        finally {
            setSaving(false);
        }
    });
    // Manual card add
    const addManualCard = () => {
        if (!manualForm.word.trim() || !manualForm.meaning.trim()) {
            pushToast('Vui lòng nhập từ vựng và nghĩa', 'warning');
            return;
        }
        const card = {
            id: `manual-${Date.now()}`,
            front: {
                word: manualForm.word.trim(),
                pronunciation: manualForm.pronunciation.trim() || undefined,
                level: manualForm.level,
                tags: manualForm.tags.split(',').map(s => s.trim()).filter(Boolean),
            },
            back: {
                meaning: manualForm.meaning.trim(),
                example: manualForm.example.trim() || undefined,
                related: manualForm.tags.split(',').map(s => s.trim()).filter(Boolean),
                note: manualForm.note.trim() || undefined,
                imageUrl: manualForm.imageUrl.trim() || undefined,
            },
            appearance: { color: manualForm.color, fontFamily: manualForm.fontFamily },
        };
        setManualCards(prev => [card, ...prev]);
        setManualForm(Object.assign(Object.assign({}, manualForm), { word: '', meaning: '', example: '', note: '', tags: '' }));
    };
    // Search + sort sets
    const filteredSortedSets = (0, react_1.useMemo)(() => {
        const q = query.toLowerCase();
        const filtered = sets.filter(s => {
            if (!q)
                return true;
            return s.name.toLowerCase().includes(q) || s.cards.some(c => c.front.word.toLowerCase().includes(q));
        });
        const sorted = [...filtered].sort((a, b) => {
            if (sortBy === 'time') {
                return sortDir === 'desc' ? b.createdAt - a.createdAt : a.createdAt - b.createdAt;
            }
            const na = a.name.toLowerCase();
            const nb = b.name.toLowerCase();
            if (na < nb)
                return sortDir === 'asc' ? -1 : 1;
            if (na > nb)
                return sortDir === 'asc' ? 1 : -1;
            return 0;
        });
        return sorted;
    }, [sets, query, sortBy, sortDir]);
    // Flip state for cards (click to toggle)
    const [flipped, setFlipped] = (0, react_1.useState)({});
    const toggleFlip = (id) => setFlipped((f) => (Object.assign(Object.assign({}, f), { [id]: !f[id] })));
    return (<div className="min-h-screen bg-[var(--bg-surface)] font-sans">
			<div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
				<header className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
					<div>
						<h1 className="text-3xl sm:text-4xl font-black text-gray-900">Flashcards</h1>
						<p className="text-[var(--text-secondary)]">Quản lý các bộ (bài) flashcard của bạn.</p>
					</div>
					<div className="flex flex-wrap items-center gap-2">
						<input className="input-base" placeholder="Tìm kiếm bộ..." value={query} onChange={e => setQuery(e.target.value)}/>
						<select className="input-base" value={`${sortBy}-${sortDir}`} onChange={e => { const [sb, sd] = e.target.value.split('-'); setSortBy(sb); setSortDir(sd); }}>
							<option value="time-desc">Mới nhất</option>
							<option value="time-asc">Cũ nhất</option>
							<option value="name-asc">Tên A-Z</option>
							<option value="name-desc">Tên Z-A</option>
						</select>
						<button className="btn btn-primary" onClick={() => setShowCreator((s) => !s)}>
							{showCreator ? 'Ẩn tạo bộ' : 'Tạo bộ flashcard'}
						</button>
					</div>
				</header>

				{/* Inform banner if came from selection */}
				{fromSelection && fromSelection.length > 0 && !showCreator && (<div className="mb-6 p-4 bg-[var(--color-primary-50)] border border-[var(--color-primary-200)] rounded-lg flex items-center justify-between">
						<div className="text-[var(--text-secondary)]">Có {fromSelection.length} từ từ kết quả phân tích.</div>
						<button className="btn bg-white border border-[var(--border-color)]" onClick={() => setShowCreator(true)}>Tạo bộ từ các từ này</button>
					</div>)}

				{/* Creator (hidden by default) */}
				{showCreator && (<section className="card-base bg-white p-6 mb-8">
						<h2 className="text-xl font-bold mb-4">Tạo bộ flashcard mới</h2>
						<div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
							<div className="md:col-span-2">
								<label className="block text-sm font-bold text-gray-700 mb-2">Tên bộ</label>
								<input className="input-base" value={setName} onChange={e => setSetName(e.target.value)} placeholder="Tên bộ flashcard"/>
							</div>
							<div className="flex items-end">
								<div className="inline-flex bg-white border border-[var(--border-color)] rounded-lg overflow-hidden">
									<button className={`px-4 py-2 text-sm font-semibold ${creatorTab === 'auto' ? 'bg-[var(--color-primary-50)] text-[var(--color-primary-700)]' : 'text-gray-600'}`} onClick={() => setCreatorTab('auto')}>Tự động</button>
									<button className={`px-4 py-2 text-sm font-semibold ${creatorTab === 'manual' ? 'bg-[var(--color-primary-50)] text-[var(--color-primary-700)]' : 'text-gray-600'}`} onClick={() => setCreatorTab('manual')}>Thủ công</button>
								</div>
							</div>
						</div>

						{/* Auto */}
						{creatorTab === 'auto' && (<div>
								{autoCards.length === 0 ? (<p className="text-[var(--text-secondary)]">Chưa có dữ liệu. Hãy quay lại trang Kết quả phân tích và chọn từ cần tạo flashcard.</p>) : (<>
										<div className="flex items-center justify-between mb-4">
											<button className="btn bg-white border border-[var(--border-color)]" onClick={() => setCarouselIndex((i) => (i - 1 + autoCards.length) % autoCards.length)}>&larr;</button>
											<div className="text-sm text-gray-600">{carouselIndex + 1}/{autoCards.length}</div>
											<button className="btn bg-white border border-[var(--border-color)]" onClick={() => setCarouselIndex((i) => (i + 1) % autoCards.length)}>&rarr;</button>
										</div>

										<div className="grid grid-cols-1 md:grid-cols-2 gap-6">
											{/* Front */}
											<div className="p-6 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)]">
												<div className="flex items-center justify-between mb-2">
													<span className={levelBadgeClass(autoCards[carouselIndex].front.level)}>{autoCards[carouselIndex].front.level || '—'}</span>
													<button className="text-gray-500 hover:text-[var(--color-primary-600)]" title="Nghe phát âm" onClick={() => speak(autoCards[carouselIndex].front.word)}>🔊</button>
												</div>
												<div className="text-4xl font-black text-gray-900 mb-2" style={{ fontFamily: (_b = autoCards[carouselIndex].appearance) === null || _b === void 0 ? void 0 : _b.fontFamily }}>{autoCards[carouselIndex].front.word}</div>
												<div className="text-gray-500 font-mono">{autoCards[carouselIndex].front.pronunciation}</div>
											</div>
											{/* Back */}
											<div className="p-6 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)]">
												<p className="text-gray-900 font-semibold mb-2">{autoCards[carouselIndex].back.meaning || '(chưa có nghĩa)'}</p>
												{autoCards[carouselIndex].back.example && <p className="italic text-gray-600">"{autoCards[carouselIndex].back.example}"</p>}
												{autoCards[carouselIndex].back.related && autoCards[carouselIndex].back.related.length > 0 && (<div className="mt-3 flex flex-wrap gap-2">
														{autoCards[carouselIndex].back.related.map((r) => (<span key={r} className="px-2 py-1 text-xs bg-gray-100 text-gray-700 rounded-md">{r}</span>))}
													</div>)}
											</div>
										</div>

										<div className="mt-6">
											<button className="btn btn-primary" onClick={() => persistSet(autoCards)} disabled={saving}>{saving ? 'Đang lưu...' : 'Lưu bộ flashcard'}</button>
										</div>
									</>)}
							</div>)}

						{/* Manual */}
						{creatorTab === 'manual' && (<div>
								<div className="grid grid-cols-1 md:grid-cols-2 gap-6">
									<div>
										<label className="block text-sm font-bold text-gray-700 mb-2">Từ vựng<span className="text-red-500"> *</span></label>
										<input className="input-base" value={manualForm.word} onChange={e => setManualForm(Object.assign(Object.assign({}, manualForm), { word: e.target.value }))} placeholder="Từ vựng (bắt buộc)"/>
										<div className="mt-4">
											<label className="block text-sm font-bold text-gray-700 mb-2">Phát âm</label>
											<div className="flex items-center gap-2">
												<input className="input-base flex-1" value={manualForm.pronunciation} onChange={e => setManualForm(Object.assign(Object.assign({}, manualForm), { pronunciation: e.target.value }))} placeholder="/ˈwɜːd/"/>
												<button type="button" className="btn bg-white border border-[var(--border-color)]" title="Nghe thử" onClick={() => speak(manualForm.word)}>🔊</button>
											</div>
										</div>
										<div className="mt-4 grid grid-cols-2 gap-3">
											<div>
												<label className="block text-sm font-bold text-gray-700 mb-2">CEFR</label>
												<select className="input-base" value={manualForm.level} onChange={e => setManualForm(Object.assign(Object.assign({}, manualForm), { level: e.target.value }))}>
													{['A1', 'A2', 'B1', 'B2', 'C1', 'C2'].map(l => <option key={l} value={l}>{l}</option>)}
												</select>
											</div>
											<div>
												<label className="block text-sm font-bold text-gray-700 mb-2">Tags</label>
												<input className="input-base" value={manualForm.tags} onChange={e => setManualForm(Object.assign(Object.assign({}, manualForm), { tags: e.target.value }))} placeholder="ngữ pháp, khoa học, ..."/>
											</div>
										</div>
										<div className="mt-4">
											<label className="block text-sm font-bold text-gray-700 mb-2">Màu thẻ</label>
											<input type="color" className="h-10 w-16 p-1 border border-[var(--border-color)] rounded-md" value={manualForm.color} onChange={e => setManualForm(Object.assign(Object.assign({}, manualForm), { color: e.target.value }))}/>
										</div>
										<div className="mt-4">
											<label className="block text-sm font-bold text-gray-700 mb-2">Kiểu chữ</label>
											<select className="input-base" value={manualForm.fontFamily} onChange={e => setManualForm(Object.assign(Object.assign({}, manualForm), { fontFamily: e.target.value }))}>
												{defaultFonts.map((f) => <option key={f} value={f}>{f.split(',')[0]}</option>)}
											</select>
										</div>
									</div>
									<div>
										<label className="block text-sm font-bold text-gray-700 mb-2">Nghĩa tiếng Việt<span className="text-red-500"> *</span></label>
										<textarea className="input-base" rows={4} value={manualForm.meaning} onChange={e => setManualForm(Object.assign(Object.assign({}, manualForm), { meaning: e.target.value }))} placeholder="Nghĩa tiếng Việt (bắt buộc)"/>
										<div className="mt-4">
											<label className="block text-sm font-bold text-gray-700 mb-2">Ví dụ</label>
											<textarea className="input-base" rows={3} value={manualForm.example} onChange={e => setManualForm(Object.assign(Object.assign({}, manualForm), { example: e.target.value }))} placeholder="Ví dụ minh họa (tùy chọn)"/>
										</div>
										<div className="mt-4">
											<label className="block text-sm font-bold text-gray-700 mb-2">Ghi chú cá nhân</label>
											<textarea className="input-base" rows={3} value={manualForm.note} onChange={e => setManualForm(Object.assign(Object.assign({}, manualForm), { note: e.target.value }))} placeholder="Ghi chú cá nhân (tùy chọn)"/>
										</div>
										<div className="mt-4">
											<label className="block text-sm font-bold text-gray-700 mb-2">Ảnh minh họa (URL)</label>
											<input className="input-base" value={manualForm.imageUrl} onChange={e => setManualForm(Object.assign(Object.assign({}, manualForm), { imageUrl: e.target.value }))} placeholder="https://..."/>
										</div>
									</div>
								</div>
								<div className="mt-4 flex items-center gap-3">
									<button className="btn bg-white border border-[var(--border-color)]" onClick={addManualCard}>+ Thêm vào bộ</button>
									<div className="text-sm text-gray-600">Đã thêm: <span className="font-bold text-gray-900">{manualCards.length}</span> thẻ</div>
								</div>
								<div className="mt-4">
									<button className="btn btn-primary" onClick={() => persistSet(manualCards)} disabled={saving}>{saving ? 'Đang lưu...' : 'Lưu bộ flashcard'}</button>
								</div>
							</div>)}
					</section>)}

				{/* Sets Library (default view) */}
				<section>
					<h2 className="text-xl font-bold mb-3">Các bộ flashcard</h2>
					<div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
						{filteredSortedSets.map(set => (<div key={set.id} className="card-base bg-white p-5 rounded-xl border border-[var(--border-color)]">
								<div className="flex items-start justify-between">
									<h3 className="text-lg font-bold text-gray-900 line-clamp-2">{set.name}</h3>
									<span className="text-xs text-gray-500">{new Date(set.createdAt).toLocaleDateString()}</span>
								</div>
								<div className="mt-2 text-sm text-gray-600">{set.cards.length} thẻ</div>
								<div className="mt-4 flex gap-2">
									<button className="btn bg-white border border-[var(--border-color)]" onClick={() => setOpenedSetId(set.id)}>Xem bộ</button>
								</div>
							</div>))}
						{filteredSortedSets.length === 0 && (<div className="col-span-full text-[var(--text-secondary)]">Chưa có bộ nào. Hãy bấm "Tạo bộ flashcard" để bắt đầu.</div>)}
					</div>
				</section>

				{/* Opened set viewer */}
				{openedSet && (<section className="mt-10">
						<div className="flex items-center justify-between mb-3">
							<h2 className="text-xl font-bold">Bộ: {openedSet.name}</h2>
							<button className="btn bg-white border border-[var(--border-color)]" onClick={() => setOpenedSetId(null)}>Quay về danh sách</button>
						</div>
						<div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
							{openedSet.cards.map(card => {
                var _a, _b;
                return (<div key={card.id} className="relative" onClick={() => toggleFlip(card.id)}>
									<div className="relative h-44 transition-transform duration-500 [transform-style:preserve-3d] cursor-pointer" style={{ transform: flipped[card.id] ? 'rotateY(180deg)' : 'none' }}>
										{/* Front */}
										<div className="absolute inset-0 card-base bg-white p-4 rounded-xl border border-[var(--border-color)] [backface-visibility:hidden]" style={{ background: (_a = card.appearance) === null || _a === void 0 ? void 0 : _a.color }}>
											<div className="flex items-center justify-between mb-1">
												<span className={levelBadgeClass(card.front.level)}>{card.front.level || '—'}</span>
												<button title="Nghe phát âm" className="text-gray-500 hover:text-[var(--color-primary-600)]" onClick={(e) => { e.preventDefault(); e.stopPropagation(); speak(card.front.word); }}>🔊</button>
											</div>
											<div className="text-2xl font-black text-gray-900" style={{ fontFamily: (_b = card.appearance) === null || _b === void 0 ? void 0 : _b.fontFamily }}>{card.front.word}</div>
										</div>
										{/* Back */}
										<div className="absolute inset-0 card-base bg-[var(--bg-surface)] p-4 rounded-xl border border-[var(--border-color)] [transform:rotateY(180deg)] [backface-visibility:hidden]">
											<p className="text-sm font-semibold text-gray-900">{card.back.meaning}</p>
											{card.back.example && <p className="text-xs italic text-gray-600 mt-1">"{card.back.example}"</p>}
											{card.back.related && card.back.related.length > 0 && (<div className="mt-2 flex flex-wrap gap-1">
													{card.back.related.map(r => <span key={r} className="px-2 py-0.5 text-[10px] bg-gray-100 text-gray-700 rounded">{r}</span>)}
												</div>)}
										</div>
									</div>
								</div>);
            })}
						</div>
					</section>)}

			</div>

			{/* Toasts */}
			<div className="fixed top-4 right-4 space-y-2 z-[60]">
				{toasts.map(t => (<Toast key={t.id} message={t.msg} type={t.type} onClose={() => setToasts((s) => s.filter(x => x.id !== t.id))}/>))}
			</div>
		</div>);
};
exports.default = Flashcards;
