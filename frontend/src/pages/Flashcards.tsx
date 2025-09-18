import React, { useEffect, useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import api from '../services/api';

// ---------- Types ----------
type SelectedWord = {
	word: string;
	pronunciation?: string;
	type?: string;
	level?: string; // CEFR A1..C2
	meaning?: string;
	example?: string;
	synonyms?: string[];
};

type Flashcard = {
	id: string;
	front: {
		word: string;
		pronunciation?: string;
		level?: string;
		partOfSpeech?: string;
		tags?: string[];
	};
	back: {
		meaning: string;
		explanation?: string; // Thêm explanation
		example?: string;
		related?: string[];
		note?: string;
		imageUrl?: string;
	};
	appearance?: {
		color?: string;
		fontFamily?: string;
	};
};

type FlashcardSet = {
	_id?: string;
	id: string;
	name: string;
	description?: string;
	createdAt: number;
	cards: Flashcard[];
};

// ---------- Utilities ----------
const levelBadgeClass = (level?: string) => {
	const base = 'px-2 py-0.5 text-xs font-semibold rounded-full';
	if (!level) return `${base} bg-gray-100 text-gray-800`;
	if (level.startsWith('A')) return `${base} bg-green-100 text-green-800`;
	if (level.startsWith('B')) return `${base} bg-yellow-100 text-yellow-800`;
	if (level.startsWith('C')) return `${base} bg-red-100 text-red-800`;
	return `${base} bg-gray-100 text-gray-800`;
};

const defaultFonts = [
	'Inter, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial',
	'Georgia, serif',
	'JetBrains Mono, ui-monospace, SFMono-Regular, Menlo, Consolas',
];

// ---------- Server-backed sets ----------
const useServerSets = () => {
	const [sets, setSets] = useState<FlashcardSet[]>([]);
	useEffect(() => {
		(async () => {
			try {
				const token = localStorage.getItem('token') || '';
				const { data } = await api.get('/flashcards', { headers: { Authorization: `Bearer ${token}` } });
				const mapped: FlashcardSet[] = (data?.data || []).map((d: Record<string, any>) => ({
					_id: d._id,
					id: d._id,
					name: d.name,
					createdAt: new Date(d.createdAt || Date.now()).getTime(),
					cards: (d.cards || []).map((c: Record<string, any>, idx: number) => ({
						id: `${d._id}-${idx}`,
						front: { word: c.front?.word, pronunciation: c.front?.pronunciation, level: c.front?.level, tags: c.front?.tags || [] },
						back: { meaning: c.back?.meaning, explanation: c.back?.explanation, example: c.back?.example, related: c.back?.related || [], note: c.back?.note, imageUrl: c.back?.imageUrl },
						appearance: c.appearance || {},
					})),
				}));
				setSets(mapped);
			} catch {}
		})();
	}, []);
	return { sets, setSets };
};

// ---------- Small UI Helpers ----------
const Toast: React.FC<{ message: string; type?: 'success'|'error'|'warning'; onClose: () => void }>
	= ({ message, type = 'success', onClose }) => {
	const base = 'px-4 py-2 rounded-lg shadow-md text-sm font-semibold';
	const color = type === 'success' ? 'bg-green-600 text-white' : type === 'error' ? 'bg-red-600 text-white' : 'bg-yellow-500 text-white';
	useEffect(() => {
		const t = setTimeout(onClose, 2600);
		return () => clearTimeout(t);
	}, [onClose]);
	return <div className={`${base} ${color}`}>{message}</div>;
};


// ---------- Component ----------
const Flashcards: React.FC = () => {
	const location = useLocation();
	const fromSelection: SelectedWord[] | undefined = location.state?.selectedWords;

	// Library of sets
	const { sets, setSets } = useServerSets();
	const [query, setQuery] = useState('');
	const [sortBy, setSortBy] = useState<'time'|'name'>('time');
	const [sortDir, setSortDir] = useState<'asc'|'desc'>('desc');
	const [openedSetId, setOpenedSetId] = useState<string | null>(null);
	const openedSet = useMemo(() => sets.find(s => s.id === openedSetId) || null, [sets, openedSetId]);
	const [openedFull, setOpenedFull] = useState<FlashcardSet | null>(null);

	// Load full set when openedSetId changes
	useEffect(() => {
		const load = async () => {
			if (!openedSetId) { setOpenedFull(null); return; }
			try {
				const token = localStorage.getItem('token') || '';
				const { data } = await api.get(`/flashcards/${openedSetId}`, { headers: { Authorization: `Bearer ${token}` } });
				const d = data?.data as Record<string, any> | undefined;
				if (d) {
					const mapped: FlashcardSet = {
						_id: d._id,
						id: d._id,
						name: d.name,
						createdAt: d.createdAt ? new Date(d.createdAt).getTime() : Date.now(),
						cards: (d.cards || []).map((c: Record<string, any>, idx: number) => ({
							id: `${d._id}-${idx}`,
							front: { word: c.front?.word, pronunciation: c.front?.pronunciation, level: c.front?.level, tags: c.front?.tags || [] },
							back: { meaning: c.back?.meaning, example: c.back?.example, related: c.back?.related || [], note: c.back?.note, imageUrl: c.back?.imageUrl },
							appearance: c.appearance || {},
						})),
					};
					setOpenedFull(mapped);
				}
			} catch {
				setOpenedFull(null);
			}
		};
		load();
	}, [openedSetId]);

	// Creator section (hidden by default)
	const [showCreator, setShowCreator] = useState(false);
	const [setName, setSetName] = useState('Bộ flashcard mới');

	// Auto data
	const [autoCards, setAutoCards] = useState<Flashcard[]>([]);
	const [carouselIndex, setCarouselIndex] = useState(0);

	// Manual builder
	const [manualForm, setManualForm] = useState({
		word: '', pronunciation: '', level: 'A1', tags: '',
		meaning: '', note: '', color: '#ffffff', fontFamily: defaultFonts[0]
	});
	const [manualCards, setManualCards] = useState<Flashcard[]>([]);
	const [lookupLoading, setLookupLoading] = useState(false);

	// Toasts
	const [toasts, setToasts] = useState<{ id: number; msg: string; type?: 'success'|'error'|'warning' }[]>([]);
	const pushToast = (msg: string, type?: 'success'|'error'|'warning') => {
		const id = Date.now() + Math.random();
		setToasts((t) => [...t, { id, msg, type }]);
		setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 2800);
	};

	// Initialize from selection with enhanced Groq data
	useEffect(() => {
		if (fromSelection && fromSelection.length) {
			console.log(`🔍 [FRONTEND] Initializing ${fromSelection.length} words from selection`);
			
			// Tạo cards cơ bản trước
			const basicCards: Flashcard[] = fromSelection.map((w, idx) => ({
				id: `auto-${Date.now()}-${idx}`,
				front: { word: w.word, pronunciation: w.pronunciation, level: w.level, tags: [] },
				back: { meaning: w.meaning || '', example: w.example, related: w.synonyms || [] },
				appearance: { color: '#ffffff', fontFamily: defaultFonts[0] },
			}));
			setAutoCards(basicCards);
			setCarouselIndex(0);
			
			// Enhance với Groq data
			enhanceCardsWithGroq(fromSelection.map(w => w.word));
		}
	}, [fromSelection]);

	// Enhance cards with Groq data
	const enhanceCardsWithGroq = async (words: string[]) => {
		if (!words.length) return;
		
		console.log(`🤖 [FRONTEND] Enhancing ${words.length} cards with Groq data`);
		try {
			const token = localStorage.getItem('token') || '';
			const enhancedData = await Promise.all(
				words.map(async (word) => {
					try {
						const { data } = await api.get('/flashcards/lookup', { 
							params: { word }, 
							headers: { Authorization: `Bearer ${token}` } 
						});
						return { word, data: data?.data || {} };
					} catch {
						return { word, data: {} };
					}
				})
			);
			
			// Update auto cards with enhanced data
			setAutoCards(prev => prev.map(card => {
				const enhanced = enhancedData.find(e => e.word === card.front.word);
				if (enhanced?.data) {
					return {
						...card,
						front: {
							...card.front,
							pronunciation: enhanced.data.pronunciation || card.front.pronunciation,
							level: enhanced.data.level || card.front.level,
						},
						back: {
							...card.back,
							meaning: enhanced.data.meaning || card.back.meaning,
							example: enhanced.data.example || card.back.example,
						}
					};
				}
				return card;
			}));
			
			console.log(`✅ [FRONTEND] Enhanced ${enhancedData.length} cards with Groq data`);
		} catch (error) {
			console.error(`❌ [FRONTEND] Failed to enhance cards with Groq:`, error);
		}
	};

	const speak = (text?: string) => {
		if (!text) return;
		try {
			speechSynthesis.cancel();
			const u = new SpeechSynthesisUtterance(text);
			u.lang = 'en-US';
			speechSynthesis.speak(u);
		} catch {
			// Handle error
		}
	};

	// Auto-fill when typing a word (debounced) with Groq
	useEffect(() => {
		const t = setTimeout(async () => {
			const w = manualForm.word.trim();
			if (!w || w.length < 2) return;
			
			console.log(`🔍 [FRONTEND] Auto-filling data for: "${w}"`);
			setLookupLoading(true);
			
			try {
				const token = localStorage.getItem('token') || '';
				const { data } = await api.get('/flashcards/lookup', { 
					params: { word: w }, 
					headers: { Authorization: `Bearer ${token}` } 
				});
				
				const d = data?.data || {};
				console.log(`✅ [FRONTEND] Auto-fill data received:`, {
					pronunciation: d.pronunciation,
					level: d.level,
					meaning: d.meaning?.substring(0, 30) + '...',
					hasExample: !!d.example
				});
				
				setManualForm((f) => ({
					...f,
					pronunciation: f.pronunciation || d.pronunciation || '',
					level: 'A1', // Mặc định A1
					meaning: f.meaning || d.meaning || '',
					example: '', // Bỏ example
					imageUrl: '', // Bỏ imageUrl
				}));
			} catch (error) {
				console.error(`❌ [FRONTEND] Auto-fill failed for "${w}":`, error);
				console.error('Auto-fill error details:', error);
			} finally {
				setLookupLoading(false);
			}
		}, 500); // Tăng debounce time để tránh spam requests
		return () => clearTimeout(t);
	}, [manualForm.word]);

	// Save a new set
	const [saving, setSaving] = useState(false);
	const persistSet = async (cards: Flashcard[]) => {
		if (!cards.length) { pushToast('Chưa có thẻ để lưu', 'warning'); return; }
		const name = (setName && setName.trim()) || `Bộ flashcard ${new Date().toLocaleString()}`;
		setSaving(true);
		try {
			const token = localStorage.getItem('token') || '';
			const payload = { name, cards: cards.map((c: Flashcard) => ({ front: c.front, back: { ...c.back, mnemonic: (c as unknown as { back?: { mnemonic?: string } }).back?.mnemonic }, appearance: c.appearance })) };
			const { data } = await api.post('/flashcards', payload, { headers: { Authorization: `Bearer ${token}` } });
			const d = data?.data;
			const newSet: FlashcardSet = { _id: d?._id, id: d?._id || `set-${Date.now()}`, name: d?.name || name, createdAt: d?.createdAt ? new Date(d.createdAt).getTime() : Date.now(), cards };
			setSets(prev => [newSet, ...prev]);
			setShowCreator(false);
			setManualCards([]);
			pushToast('Đã lưu bộ flashcard', 'success');
		} catch {
			pushToast('Lưu thất bại', 'error');
		} finally { setSaving(false); }
	};

	// Generate flashcard with smart system
	const generateFlashcardWithAI = async () => {
		if (!manualForm.word.trim()) {
			pushToast('Vui lòng nhập từ tiếng Anh', 'warning');
			return;
		}

		setLookupLoading(true);
		try {
			const token = localStorage.getItem('token') || '';
			const { data } = await api.get('/flashcards/lookup', { 
				params: { word: manualForm.word.trim() }, 
				headers: { Authorization: `Bearer ${token}` } 
			});
			
			if (data?.data) {
				const enhanced = data.data;
				const newCard: Flashcard = {
					id: `ai_${Date.now()}`,
					front: { 
						word: enhanced.word || manualForm.word.trim(), 
						pronunciation: enhanced.pronunciation || '', 
						level: enhanced.level || 'A1', 
						partOfSpeech: enhanced.partOfSpeech || '',
						tags: [] 
					},
					back: { 
						meaning: enhanced.meaning || '',
						explanation: enhanced.definition || enhanced.explanation || '',
						note: enhanced.example || '',
					},
					appearance: { color: '#ffffff', fontFamily: defaultFonts[0] },
				};
				
				setAutoCards(prev => [newCard, ...prev]);
				setManualForm({ ...manualForm, word: '' });
				pushToast('Đã tạo flashcard thành công!', 'success');
			} else {
				pushToast('Không thể tạo flashcard, thử lại', 'error');
			}
		} catch (error) {
			console.error('Error generating flashcard:', error);
			pushToast('Lỗi khi tạo flashcard', 'error');
		} finally {
			setLookupLoading(false);
		}
	};

	// Manual card add
	const addManualCard = () => {
		if (!manualForm.word.trim() || !manualForm.meaning.trim()) {
			pushToast('Vui lòng nhập từ vựng và nghĩa', 'warning');
			return;
		}
		const card: Flashcard = {
			id: `manual-${Date.now()}`,
			front: {
				word: manualForm.word.trim(),
				pronunciation: manualForm.pronunciation.trim() || undefined,
				level: manualForm.level,
				tags: manualForm.tags.split(',').map(s => s.trim()).filter(Boolean),
			},
			back: {
				meaning: manualForm.meaning.trim(),
				note: manualForm.note.trim() || undefined,
			},
			appearance: { color: manualForm.color, fontFamily: manualForm.fontFamily },
		};
		setManualCards(prev => [card, ...prev]);
		setManualForm({ ...manualForm, word: '', meaning: '', note: '', tags: '' });
	};

	// Search + sort sets
	const filteredSortedSets = useMemo(() => {
		const q = query.toLowerCase();
		const filtered = sets.filter(s => {
			if (!q) return true;
			return s.name.toLowerCase().includes(q) || s.cards.some(c => c.front.word.toLowerCase().includes(q));
		});
		const sorted = [...filtered].sort((a, b) => {
			if (sortBy === 'time') {
				return sortDir === 'desc' ? b.createdAt - a.createdAt : a.createdAt - b.createdAt;
			}
			const na = a.name.toLowerCase();
			const nb = b.name.toLowerCase();
			if (na < nb) return sortDir === 'asc' ? -1 : 1;
			if (na > nb) return sortDir === 'asc' ? 1 : -1;
			return 0;
		});
		return sorted;
	}, [sets, query, sortBy, sortDir]);

	// Flip state for cards (click to toggle)
	const [flipped, setFlipped] = useState<Record<string, boolean>>({});
	const toggleFlip = (id: string) => setFlipped((f) => ({ ...f, [id]: !f[id] }));

	return (
		<div className="min-h-screen bg-gradient-to-br from-[var(--color-primary-50)] via-[var(--bg-body)] to-[var(--color-primary-100)]">
			{/* Hero Section */}
			<div className="relative py-16 px-4 sm:px-6 lg:px-8">
				<div className="absolute inset-0 overflow-hidden">
					<div className="absolute -top-40 -right-40 w-80 h-80 bg-gradient-to-br from-indigo-200/30 to-purple-200/30 rounded-full blur-3xl opacity-60 animate-pulse"></div>
					<div className="absolute -bottom-40 -left-40 w-80 h-80 bg-gradient-to-br from-blue-200/30 to-cyan-200/30 rounded-full blur-3xl opacity-60 animate-pulse delay-1000"></div>
				</div>
				
				<div className="relative z-10 max-w-7xl mx-auto">
					<div className="text-center mb-12">
						<div className="mb-6">
							<span className="inline-block px-4 py-2 bg-gradient-to-r from-indigo-100 to-purple-100 rounded-full text-sm font-semibold text-gray-700 animate-fadeIn">
								🎴 Học từ vựng thông minh
							</span>
						</div>
						
						<h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-[var(--text-primary)] mb-6 animate-slideUp">
							<span className="text-[var(--color-gray-900)]">Flashcards</span>
							<br />
							<span className="text-[var(--color-primary-600)] relative">
								tương tác thông minh
								<div className="absolute -bottom-2 left-0 w-full h-1 bg-gradient-to-r from-[var(--color-primary-400)] to-[var(--color-primary-600)] rounded-full animate-pulse"></div>
							</span>
						</h1>
						
						<p className="text-lg sm:text-xl text-[var(--text-secondary)] mb-8 max-w-3xl mx-auto animate-slideUp delay-200">
							Tạo và ôn tập flashcards từ vựng thông minh. Sử dụng hệ thống để tự động tạo thẻ từ danh sách từ vựng hoặc tạo thủ công. ✨
						</p>
					</div>
					
					{/* Control Bar */}
					<div className="bg-[var(--bg-card)]/70 backdrop-blur-xl rounded-3xl border border-gray-200/50 shadow-2xl p-6 mb-8 animate-slideUp delay-300">
						<div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
							<div className="flex items-center gap-4">
								<div className="w-12 h-12 bg-gradient-to-r from-indigo-500 to-purple-500 rounded-2xl flex items-center justify-center">
									<span className="text-white text-xl">🎴</span>
								</div>
								<div>
									<h2 className="text-lg font-bold text-[var(--text-primary)]">Quản lý Flashcards</h2>
									<p className="text-sm text-gray-600">Tìm kiếm và sắp xếp các bộ thẻ của bạn</p>
								</div>
							</div>
							
							<div className="flex flex-wrap items-center gap-3">
								<div className="relative">
									<input 
										className="pl-10 pr-4 py-3 border-2 border-[var(--border-color)] rounded-2xl focus:border-[var(--color-primary-400)] focus:ring-4 focus:ring-[var(--color-primary-100)] transition-all duration-300 bg-[var(--bg-card)]/80 backdrop-blur-sm text-[var(--text-primary)] placeholder-[var(--text-tertiary)]" 
										placeholder="Tìm kiếm bộ..." 
										value={query} 
										onChange={e=>setQuery(e.target.value)} 
									/>
									<svg className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
										<path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
									</svg>
								</div>
								
								<select 
									className="px-4 py-3 border-2 border-[var(--border-color)] rounded-2xl focus:border-[var(--color-primary-400)] focus:ring-4 focus:ring-[var(--color-primary-100)] transition-all duration-300 bg-[var(--bg-card)]/80 backdrop-blur-sm text-[var(--text-primary)]" 
									value={`${sortBy}-${sortDir}`} 
									onChange={e=>{const [sb,sd]=e.target.value.split('-') as any; setSortBy(sb); setSortDir(sd);}}
								>
									<option value="time-desc">🕒 Mới nhất</option>
									<option value="time-asc">⏰ Cũ nhất</option>
									<option value="name-asc">📝 Tên A-Z</option>
									<option value="name-desc">📄 Tên Z-A</option>
								</select>
								
								<button 
									className="group inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-[var(--color-primary-600)] to-[var(--color-primary-700)] text-white font-bold rounded-2xl shadow-lg hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1"
									onClick={()=> setShowCreator((s)=>!s)}
								>
									<span className="text-lg group-hover:animate-bounce">{showCreator ? '🔒' : '✨'}</span>
									<span>{showCreator ? 'Ẩn tạo bộ' : 'Tạo bộ flashcard'}</span>
								</button>
							</div>
						</div>
					</div>
				</div>
			</div>

			<div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">

				{/* Inform banner if came from selection */}
				{fromSelection && fromSelection.length > 0 && !showCreator && (
					<div className="mb-8 p-6 bg-gradient-to-r from-blue-50 to-indigo-50 border-2 border-blue-200 rounded-3xl shadow-lg animate-slideUp">
						<div className="flex items-center justify-between">
							<div className="flex items-center gap-4">
								<div className="w-12 h-12 bg-gradient-to-r from-blue-500 to-indigo-500 rounded-2xl flex items-center justify-center">
									<span className="text-white text-xl">📋</span>
								</div>
								<div>
									<h3 className="font-bold text-[var(--text-primary)]">Từ vựng đã phân tích</h3>
									<p className="text-sm text-gray-600">Có {fromSelection.length} từ từ kết quả phân tích sẵn sàng tạo flashcard</p>
								</div>
							</div>
							<button 
								className="group inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-bold rounded-2xl shadow-lg hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1"
								onClick={()=> setShowCreator(true)}
							>
								<span className="text-lg group-hover:animate-bounce">🎯</span>
								<span>Tạo bộ từ các từ này</span>
							</button>
						</div>
					</div>
				)}

				{/* Creator (hidden by default) */}
				{showCreator && (
					<section className="bg-[var(--bg-card)]/70 backdrop-blur-xl rounded-3xl border border-gray-200/50 shadow-2xl p-8 mb-8 animate-slideUp">
						<div className="flex items-center gap-4 mb-6">
							<div className="w-12 h-12 bg-gradient-to-r from-green-500 to-emerald-500 rounded-2xl flex items-center justify-center">
								<span className="text-white text-xl">✨</span>
							</div>
							<div>
								<h2 className="text-2xl font-bold text-[var(--text-primary)]">Tạo bộ flashcard mới</h2>
								<p className="text-sm text-gray-600">Tự động từ hệ thống hoặc tạo thủ công theo ý muốn</p>
							</div>
						</div>
						<div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
							<div className="lg:col-span-2">
								<label className="block text-sm font-bold text-gray-700 mb-3">Tên bộ flashcard</label>
								<input 
									className="w-full px-4 py-3 border-2 border-gray-200 rounded-2xl focus:border-[var(--color-primary-400)] focus:ring-4 focus:ring-[var(--color-primary-100)] transition-all duration-300 bg-[var(--bg-card)]/80 backdrop-blur-sm" 
									value={setName} 
									onChange={e=>setSetName(e.target.value)} 
									placeholder="Ví dụ: Từ vựng cơ bản Level A1" 
								/>
							</div>
							<div className="flex items-end">
								<div className="w-full bg-gradient-to-r from-blue-500 to-indigo-500 rounded-2xl p-4 shadow-lg">
									<div className="flex items-center gap-3 text-white">
										<span className="text-2xl">🤖</span>
										<div>
											<div className="font-bold text-lg">Tự động tạo thông minh</div>
											<div className="text-sm opacity-90">Hệ thống sẽ tạo nghĩa và ý nghĩa cho từ</div>
										</div>
									</div>
								</div>
							</div>
						</div>

						{/* Auto - Always show */}
						{(
							<div>
								{/* Input form for manual word entry */}
								<div className="mb-6 p-6 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-2xl border border-blue-200">
									<h3 className="text-lg font-bold text-[var(--text-primary)] mb-4 flex items-center gap-2">
										<span className="text-2xl">🤖</span>
										Tạo flashcard thông minh
									</h3>
									<div className="flex gap-4">
										<input
											type="text"
											placeholder="Nhập từ tiếng Anh (ví dụ: car, apple, happy)"
											className="flex-1 px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-300"
											value={manualForm.word}
											onChange={(e) => setManualForm({...manualForm, word: e.target.value})}
											onKeyPress={(e) => {
												if (e.key === 'Enter') {
													generateFlashcardWithAI();
												}
											}}
										/>
										<button
											onClick={generateFlashcardWithAI}
											disabled={!manualForm.word.trim() || lookupLoading}
											className="px-6 py-3 bg-gradient-to-r from-blue-500 to-indigo-500 text-white font-bold rounded-xl hover:from-blue-600 hover:to-indigo-600 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 flex items-center gap-2"
										>
											{lookupLoading ? (
												<>
													<span className="animate-spin">⏳</span>
													Đang tạo...
												</>
											) : (
												<>
													<span>✨</span>
													Tạo thông minh
												</>
											)}
										</button>
									</div>
									{lookupLoading && (
										<div className="mt-2 text-sm text-blue-600 flex items-center gap-2">
											<span className="animate-spin">⏳</span>
											Hệ thống đang tạo nghĩa và ý nghĩa cho từ...
										</div>
									)}
								</div>

								{autoCards.length === 0 ? (
									<div className="text-center py-8">
										<div className="text-6xl mb-4">📚</div>
										<p className="text-gray-600 text-lg">Chưa có flashcard nào</p>
										<p className="text-gray-500 text-sm mt-2">Nhập từ tiếng Anh ở trên để tạo flashcard thông minh</p>
									</div>
								) : (
									<>
										<div className="flex items-center justify-between mb-4">
											<button className="btn bg-[var(--bg-card)] border border-[var(--border-color)]" onClick={() => setCarouselIndex((i) => (i-1+autoCards.length)%autoCards.length)}>&larr;</button>
											<div className="text-sm text-gray-600">{carouselIndex+1}/{autoCards.length}</div>
											<button className="btn bg-[var(--bg-card)] border border-[var(--border-color)]" onClick={() => setCarouselIndex((i) => (i+1)%autoCards.length)}>&rarr;</button>
										</div>

										<div className="grid grid-cols-1 md:grid-cols-2 gap-6">
											{/* Front */}
											<div className="p-6 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)]">
												<div className="flex items-center justify-between mb-2">
													<span className={levelBadgeClass(autoCards[carouselIndex].front.level)}>{autoCards[carouselIndex].front.level || '—'}</span>
													<button className="text-gray-500 hover:text-[var(--color-primary-600)]" title="Nghe phát âm" onClick={() => speak(autoCards[carouselIndex].front.word)}>🔊</button>
												</div>
												<div className="text-4xl font-black text-[var(--text-primary)] mb-2" style={{fontFamily: autoCards[carouselIndex].appearance?.fontFamily}}>{autoCards[carouselIndex].front.word}</div>
												<div className="text-gray-500 font-mono">{autoCards[carouselIndex].front.pronunciation}</div>
											</div>
											{/* Back */}
											<div className="p-6 rounded-2xl border border-[var(--border-color)] bg-[var(--bg-surface)]">
												<p className="text-[var(--text-primary)] font-semibold mb-2">{autoCards[carouselIndex].back.meaning || '(chưa có nghĩa)'}</p>
												{autoCards[carouselIndex].back.example && <p className="italic text-gray-600">"{autoCards[carouselIndex].back.example}"</p>}
												{autoCards[carouselIndex].back.related && autoCards[carouselIndex].back.related.length>0 && (
													<div className="mt-3 flex flex-wrap gap-2">
														{autoCards[carouselIndex].back.related.map((r) => (
															<span key={r} className="px-2 py-1 text-xs bg-gray-100 text-gray-700 rounded-md">{r}</span>
														))}
													</div>
												)}
											</div>
										</div>

										<div className="mt-6">
											<button className="btn btn-primary" onClick={()=> persistSet(autoCards)} disabled={saving}>{saving ? 'Đang lưu...' : 'Lưu bộ flashcard'}</button>
										</div>
									</>
								)}
							</div>
						)}

						{/* Manual - REMOVED */}
						{false && (
							<div>
								<div className="grid grid-cols-1 md:grid-cols-2 gap-6">
									<div>
										<label className="block text-sm font-bold text-gray-700 mb-2">Từ vựng<span className="text-red-500"> *</span></label>
										<div className="flex gap-2">
											<input className="input-base flex-1" value={manualForm.word} onChange={e=>setManualForm({...manualForm, word:e.target.value})} placeholder="Từ vựng (bắt buộc)" />
											<button 
												type="button"
												onClick={async () => {
													if (!manualForm.word.trim()) {
														pushToast('Nhập từ vựng trước', 'warning');
														return;
													}
													setLookupLoading(true);
													try {
														const token = localStorage.getItem('token') || '';
														const { data } = await api.get('/flashcards/lookup', { 
															params: { word: manualForm.word.trim() }, 
															headers: { Authorization: `Bearer ${token}` } 
														});
														const d = data?.data || {};
														setManualForm(f => ({
															...f,
															pronunciation: d.pronunciation || '',
															level: 'A1', // Mặc định A1
															meaning: d.meaning || '',
															example: '', // Bỏ example
															imageUrl: '', // Bỏ imageUrl
														}));
														pushToast('Đã tự động điền thông tin', 'success');
													} catch (error) {
														console.error('Auto-fill error:', error);
														pushToast('Không thể tự động điền', 'error');
													} finally {
														setLookupLoading(false);
													}
												}}
												disabled={lookupLoading || !manualForm.word.trim()}
												className="btn bg-blue-600 hover:bg-blue-700 text-white px-3 py-2 text-sm disabled:opacity-50"
											>
												{lookupLoading ? '⏳' : '🤖'}
											</button>
										</div>
										{lookupLoading && <div className="text-xs text-blue-600 mt-1">Đang lấy dữ liệu từ Groq...</div>}
										<div className="mt-4">
											<label className="block text-sm font-bold text-gray-700 mb-2">Phát âm</label>
											<div className="flex items-center gap-2">
												<input className="input-base flex-1" value={manualForm.pronunciation} onChange={e=>setManualForm({...manualForm, pronunciation:e.target.value})} placeholder="/ˈwɜːd/" />
												<button type="button" className="btn bg-[var(--bg-card)] border border-[var(--border-color)]" title="Nghe thử" onClick={()=>speak(manualForm.word)}>🔊</button>
											</div>
										</div>
										<div className="mt-4 grid grid-cols-2 gap-3">
											<div>
												<label className="block text-sm font-bold text-gray-700 mb-2">CEFR</label>
												<select className="input-base" value={manualForm.level} onChange={e=>setManualForm({...manualForm, level:e.target.value})}>
													{['A1','A2','B1','B2','C1','C2'].map(l=> <option key={l} value={l}>{l}</option>)}
												</select>
											</div>
											<div>
												<label className="block text-sm font-bold text-gray-700 mb-2">Tags</label>
												<input className="input-base" value={manualForm.tags} onChange={e=>setManualForm({...manualForm, tags:e.target.value})} placeholder="ngữ pháp, khoa học, ..." />
											</div>
										</div>
										<div className="mt-4">
											<label className="block text-sm font-bold text-gray-700 mb-2">Màu thẻ</label>
											<input type="color" className="h-10 w-16 p-1 border border-[var(--border-color)] rounded-md" value={manualForm.color} onChange={e=>setManualForm({...manualForm, color:e.target.value})} />
										</div>
										<div className="mt-4">
											<label className="block text-sm font-bold text-gray-700 mb-2">Kiểu chữ</label>
											<select className="input-base" value={manualForm.fontFamily} onChange={e=>setManualForm({...manualForm, fontFamily:e.target.value})}>
												{defaultFonts.map((f)=> <option key={f} value={f}>{f.split(',')[0]}</option>)}
											</select>
										</div>
									</div>
									<div>
										<label className="block text-sm font-bold text-gray-700 mb-2">Nghĩa tiếng Việt<span className="text-red-500"> *</span></label>
										<textarea className="input-base" rows={4} value={manualForm.meaning} onChange={e=>setManualForm({...manualForm, meaning:e.target.value})} placeholder="Nghĩa tiếng Việt (bắt buộc)" />
										<div className="mt-4">
											<label className="block text-sm font-bold text-gray-700 mb-2">Ghi chú cá nhân</label>
											<textarea className="input-base" rows={3} value={manualForm.note} onChange={e=>setManualForm({...manualForm, note:e.target.value})} placeholder="Ghi chú cá nhân (tùy chọn)" />
										</div>
									</div>
								</div>
								<div className="mt-4 flex items-center gap-3">
									<button className="btn bg-[var(--bg-card)] border border-[var(--border-color)]" onClick={addManualCard}>+ Thêm vào bộ</button>
									<div className="text-sm text-gray-600">Đã thêm: <span className="font-bold text-[var(--text-primary)]">{manualCards.length}</span> thẻ</div>
								</div>
								<div className="mt-4">
									<button className="btn btn-primary" onClick={()=> persistSet(manualCards)} disabled={saving}>{saving ? 'Đang lưu...' : 'Lưu bộ flashcard'}</button>
								</div>
							</div>
						)}
						
						{/* Save Button */}
						<div className="mt-8 pt-6 border-t border-gray-200">
							<button 
								className="group w-full inline-flex items-center justify-center gap-3 px-8 py-4 bg-gradient-to-r from-[var(--color-primary-600)] to-[var(--color-primary-700)] text-white font-bold text-lg rounded-2xl shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 transform hover:-translate-y-1" 
								disabled={saving || autoCards.length === 0} 
								onClick={()=> persistSet(autoCards)}
							>
								<span className="text-2xl group-hover:animate-bounce">{saving ? '⏳' : '💾'}</span>
								<span>{saving ? 'Đang lưu bộ flashcard...' : `Lưu bộ flashcard (${autoCards.length} thẻ)`}</span>
							</button>
						</div>
					</section>
				)}

				{/* Sets Library (default view) */}
				<section>
					<div className="flex items-center gap-4 mb-8">
						<div className="w-12 h-12 bg-gradient-to-r from-purple-500 to-pink-500 rounded-2xl flex items-center justify-center">
							<span className="text-white text-xl">📚</span>
						</div>
						<div>
							<h2 className="text-2xl font-bold text-[var(--text-primary)]">Thư viện Flashcards</h2>
							<p className="text-sm text-gray-600">Tất cả các bộ thẻ từ vựng của bạn</p>
						</div>
					</div>
					
					<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
						{filteredSortedSets.map(set => (
							<div key={set.id} className="group bg-[var(--bg-card)]/70 backdrop-blur-xl rounded-3xl border border-gray-200/50 shadow-lg hover:shadow-2xl p-6 transition-all duration-300 transform hover:-translate-y-2">
								<div className="flex items-start justify-between mb-4">
									<div className="w-10 h-10 bg-gradient-to-r from-indigo-400 to-purple-400 rounded-2xl flex items-center justify-center">
										<span className="text-white text-lg">🎴</span>
									</div>
									<span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded-full">
										{new Date(set.createdAt).toLocaleDateString('vi-VN')}
									</span>
								</div>
								
								<h3 className="text-lg font-bold text-[var(--text-primary)] mb-2 line-clamp-2 group-hover:text-[var(--color-primary-600)] transition-colors">
									{set.name}
								</h3>
								
								<div className="flex items-center gap-2 mb-4">
									<div className="flex items-center gap-1 text-sm text-gray-600">
										<span className="text-blue-500">📊</span>
										<span className="font-semibold">{set.cards.length}</span>
										<span>thẻ</span>
									</div>
								</div>
								
								<div className="flex justify-center">
									<button 
										className="group/btn inline-flex items-center justify-center gap-2 px-6 py-3 bg-gradient-to-r from-indigo-500 to-purple-500 text-white font-bold rounded-2xl shadow-lg hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1"
										onClick={()=> setOpenedSetId(set.id)}
									>
										<span className="text-lg group-hover/btn:animate-bounce">👁️</span>
										<span>Xem</span>
									</button>
								</div>
							</div>
						))}
						
						{filteredSortedSets.length === 0 && (
							<div className="col-span-full text-center py-16">
								<div className="w-24 h-24 bg-gradient-to-r from-gray-200 to-gray-300 rounded-full flex items-center justify-center mx-auto mb-6">
									<span className="text-4xl text-gray-400">📚</span>
								</div>
								<h3 className="text-xl font-bold text-[var(--text-primary)] mb-2">Chưa có bộ flashcard nào</h3>
								<p className="text-gray-600 mb-6">Hãy tạo bộ flashcard đầu tiên để bắt đầu học từ vựng</p>
								<button 
									className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-[var(--color-primary-600)] to-[var(--color-primary-700)] text-white font-bold rounded-2xl shadow-lg hover:shadow-xl transition-all duration-300"
									onClick={()=> setShowCreator(true)}
								>
									<span className="text-lg">✨</span>
									<span>Tạo bộ flashcard đầu tiên</span>
								</button>
							</div>
						)}
					</div>
				</section>

				{/* Opened set viewer */}
				{(openedFull || openedSet) && (
					<section className="mt-16">
						<div className="bg-[var(--bg-card)]/70 backdrop-blur-xl rounded-3xl border border-gray-200/50 shadow-2xl p-8 mb-8">
							<div className="flex items-center justify-between mb-6">
								<div className="flex items-center gap-4">
									<div className="w-12 h-12 bg-gradient-to-r from-emerald-500 to-teal-500 rounded-2xl flex items-center justify-center">
										<span className="text-white text-xl">🎴</span>
									</div>
									<div>
										<h2 className="text-2xl font-bold text-[var(--text-primary)]">{(openedFull || openedSet)!.name}</h2>
										<p className="text-sm text-gray-600">{(openedFull || openedSet)!.cards.length} thẻ flashcard • Nhấp để lật thẻ</p>
									</div>
								</div>
								<button 
									className="group inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-gray-600 to-gray-700 text-white font-bold rounded-2xl shadow-lg hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1"
									onClick={()=> setOpenedSetId(null)}
								>
									<span className="text-lg group-hover:animate-bounce">←</span>
									<span>Quay về danh sách</span>
								</button>
							</div>
							
							<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
								{(openedFull || openedSet)!.cards.map(card => (
									<div key={card.id} className="relative group" onClick={()=> toggleFlip(card.id)}>
										<div 
											className="relative h-56 transition-transform duration-700 [transform-style:preserve-3d] cursor-pointer group-hover:scale-105" 
											style={{ transform: flipped[card.id] ? 'rotateY(180deg)' : 'none' }}
										>
											{/* Front */}
											<div 
												className="absolute inset-0 bg-gradient-to-br from-white to-gray-50 p-6 rounded-3xl border-2 border-gray-200 shadow-lg [backface-visibility:hidden] flex flex-col" 
												style={{background: card.appearance?.color || 'linear-gradient(135deg, #ffffff 0%, #f8fafc 100%)'}}
											>
												<div className="flex items-center justify-between mb-4">
													<span className={`${levelBadgeClass(card.front.level)} shadow-sm`}>
														{card.front.level || 'N/A'}
													</span>
													<button 
														title="Nghe phát âm" 
														className="w-8 h-8 bg-blue-500 text-white rounded-full flex items-center justify-center hover:bg-blue-600 transition-colors shadow-lg" 
														onClick={(e)=>{e.preventDefault(); e.stopPropagation(); speak(card.front.word);}}
													>
														🔊
													</button>
												</div>
												
												<div className="flex-1 flex items-center justify-center">
													<div 
														className="text-3xl font-black text-[var(--text-primary)] text-center leading-tight" 
														style={{fontFamily: card.appearance?.fontFamily || 'Inter'}}
													>
														{card.front.word}
													</div>
												</div>
												
												{card.front.pronunciation && (
													<div className="text-center text-sm text-gray-600 font-mono bg-gray-100 px-3 py-1 rounded-full mt-2">
														/{card.front.pronunciation}/
													</div>
												)}
												{card.front.partOfSpeech && (
													<div className="text-center text-xs text-gray-500 bg-blue-100 px-3 py-1 rounded-full mt-2">
														{card.front.partOfSpeech}
													</div>
												)}
											</div>
											
											{/* Back */}
											<div className="absolute inset-0 bg-gradient-to-br from-indigo-500 to-purple-600 p-6 rounded-3xl border-2 border-indigo-300 shadow-lg [transform:rotateY(180deg)] [backface-visibility:hidden] flex items-center justify-center text-center">
								<div>
									<div className="text-white text-lg font-bold mb-2">Nghĩa:</div>
									<p className="text-white text-lg font-semibold leading-relaxed mb-3">
										{card.back.meaning}
									</p>
									{card.back.explanation && (
										<>
											<div className="text-white text-lg font-bold mb-2">Định nghĩa:</div>
											<p className="text-white text-sm leading-relaxed opacity-90 bg-[var(--bg-card)]/10 p-3 rounded-lg">
												{card.back.explanation}
											</p>
										</>
									)}
									{card.back.note && (
										<>
											<div className="text-white text-lg font-bold mb-2 mt-4">Ví dụ:</div>
											<p className="text-white text-sm leading-relaxed opacity-90 italic">
												"{card.back.note}"
											</p>
										</>
									)}
								</div>
											</div>
										</div>
									</div>
								))}
							</div>
						</div>
					</section>
				)}

			</div>

			{/* Toasts */}
			<div className="fixed top-4 right-4 space-y-2 z-[60]">
				{toasts.map(t => (
					<Toast key={t.id} message={t.msg} type={t.type} onClose={()=> setToasts((s)=>s.filter(x=>x.id!==t.id))} />
				))}
			</div>
		</div>
	);
};

export default Flashcards;
