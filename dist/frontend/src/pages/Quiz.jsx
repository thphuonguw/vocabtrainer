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
Object.defineProperty(exports, "__esModule", { value: true });
const react_1 = __importStar(require("react"));
const react_router_dom_1 = require("react-router-dom");
// ---------- Mock Data ----------
const mockPersonalWords = [
    { word: 'serendipity', pronunciation: '/ˌserənˈdɪpəti/', type: 'noun', level: 'C2', meaning: 'sự tình cờ may mắn', example: 'Discovering the old bookshop was a wonderful piece of serendipity.', synonyms: ['fluke', 'chance'] },
    { word: 'ephemeral', pronunciation: '/ɪˈfemərəl/', type: 'adjective', level: 'C1', meaning: 'phù du, chóng tàn', example: 'The beauty of the cherry blossoms is ephemeral.', synonyms: ['transitory', 'fleeting'] },
    { word: 'ubiquitous', pronunciation: '/juːˈbɪkwɪtəs/', type: 'adjective', level: 'B2', meaning: 'phổ biến, ở đâu cũng có', example: 'Smartphones have become ubiquitous in modern society.', synonyms: ['omnipresent', 'pervasive'] },
    { word: 'analyze', pronunciation: '/ˈænəlaɪz/', type: 'verb', level: 'A2', meaning: 'phân tích', example: 'The scientist will analyze the data from the experiment.', synonyms: ['examine', 'study'] },
    { word: 'important', pronunciation: '/ɪmˈpɔːrtnt/', type: 'adjective', level: 'A1', meaning: 'quan trọng', example: 'It is important to get enough sleep.', synonyms: ['significant', 'vital'] },
];
const mockRecentWords = [
    { word: 'mitigate', pronunciation: '/ˈmɪtɪɡeɪt/', type: 'verb', level: 'B2', meaning: 'giảm nhẹ, làm dịu bớt', example: 'They introduced new measures to mitigate the effects of climate change.', synonyms: ['alleviate', 'reduce'] },
    { word: 'catalyst', pronunciation: '/ˈkætəlɪst/', type: 'noun', level: 'C1', meaning: 'chất xúc tác, động lực', example: 'The new policy was a catalyst for change.', synonyms: ['trigger', 'stimulus'] },
];
const randomWords = [
    { word: 'resilient', pronunciation: '/rɪˈzɪljənt/', type: 'adjective', level: 'B2', meaning: 'kiên cường, bền bỉ', example: 'She showed remarkable resilience in difficult times.', synonyms: ['tough', 'strong'] },
    { word: 'innovation', pronunciation: '/ˌɪnəˈveɪʃn/', type: 'noun', level: 'B1', meaning: 'sự đổi mới, sáng tạo', example: 'The company is known for its innovation in technology.', synonyms: ['creativity', 'novelty'] },
    { word: 'phenomenon', pronunciation: '/fɪˈnɒmɪnən/', type: 'noun', level: 'C1', meaning: 'hiện tượng', example: 'The aurora borealis is a natural phenomenon.', synonyms: ['occurrence', 'event'] },
];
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
const shuffleArray = (array) => {
    const shuffled = [...array];
    for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
};
const generateQuestion = (word, allWords, answerMode) => {
    let types = [];
    switch (answerMode) {
        case 'choice-only':
            types = ['multiple-choice', 'matching'];
            break;
        case 'input-only':
            types = ['fill-blank'];
            break;
        case 'mixed':
        default:
            types = ['multiple-choice', 'fill-blank', 'matching'];
            break;
    }
    const type = types[Math.floor(Math.random() * types.length)];
    switch (type) {
        case 'multiple-choice': {
            const wrongOptions = shuffleArray(allWords.filter(w => w.word !== word.word))
                .slice(0, 3)
                .map(w => w.meaning);
            const options = shuffleArray([word.meaning, ...wrongOptions]);
            return {
                id: `q-${Date.now()}-${Math.random()}`,
                type,
                word,
                question: `Nghĩa của từ "${word.word}" là gì?`,
                options,
                correctAnswer: word.meaning,
            };
        }
        case 'fill-blank': {
            const example = word.example || `This is an example with ${word.word}.`;
            const blankedExample = example.replace(new RegExp(word.word, 'gi'), '____');
            return {
                id: `q-${Date.now()}-${Math.random()}`,
                type,
                word,
                question: `Điền từ thích hợp vào chỗ trống:\n"${blankedExample}"`,
                correctAnswer: word.word,
            };
        }
        case 'matching': {
            const wrongOptions = shuffleArray(allWords.filter(w => w.word !== word.word))
                .slice(0, 3)
                .map(w => w.word);
            const options = shuffleArray([word.word, ...wrongOptions]);
            return {
                id: `q-${Date.now()}-${Math.random()}`,
                type,
                word,
                question: `Từ nào có nghĩa là "${word.meaning}"?`,
                options,
                correctAnswer: word.word,
            };
        }
        default:
            throw new Error('Unknown question type');
    }
};
const getRating = (percentage) => {
    if (percentage >= 80)
        return 'Xuất sắc';
    if (percentage >= 60)
        return 'Khá';
    return 'Cần cố gắng';
};
// ---------- Components ----------
const Toast = ({ message, type = 'success', onClose }) => {
    const base = 'px-4 py-2 rounded-lg shadow-md text-sm font-semibold';
    const color = type === 'success' ? 'bg-green-600 text-white' : type === 'error' ? 'bg-red-600 text-white' : 'bg-yellow-500 text-white';
    (0, react_1.useEffect)(() => {
        const t = setTimeout(onClose, 3000);
        return () => clearTimeout(t);
    }, [onClose]);
    return <div className={`${base} ${color}`}>{message}</div>;
};
const Modal = ({ isOpen, onClose, title, children }) => {
    if (!isOpen)
        return null;
    return (<div className="fixed inset-0 z-50 flex items-center justify-center">
			<div className="absolute inset-0 bg-black/50" onClick={onClose}></div>
			<div className="relative z-10 w-full max-w-md bg-white rounded-2xl shadow-xl border border-[var(--border-color)] p-6">
				<div className="flex items-center justify-between mb-4">
					<h3 className="text-xl font-bold">{title}</h3>
					<button className="text-gray-500 hover:text-gray-700" onClick={onClose}>✕</button>
				</div>
				{children}
			</div>
		</div>);
};
// ---------- Main Component ----------
const Quiz = () => {
    const location = (0, react_router_dom_1.useLocation)();
    const navigate = (0, react_router_dom_1.useNavigate)();
    // State management
    const [currentView, setCurrentView] = (0, react_1.useState)('mode-select');
    const [session, setSession] = (0, react_1.useState)(null);
    const [result, setResult] = (0, react_1.useState)(null);
    const [showModal, setShowModal] = (0, react_1.useState)(false);
    const [modalContent, setModalContent] = (0, react_1.useState)({ title: '', message: '' });
    const [timeLeft, setTimeLeft] = (0, react_1.useState)(null);
    const [showExplanation, setShowExplanation] = (0, react_1.useState)(false);
    const [isAnimating, setIsAnimating] = (0, react_1.useState)(false);
    // Toasts
    const [toasts, setToasts] = (0, react_1.useState)([]);
    const pushToast = (msg, type) => {
        const id = Date.now() + Math.random();
        setToasts((t) => [...t, { id, msg, type }]);
        setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3200);
    };
    // TTS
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
    // Timer effect
    (0, react_1.useEffect)(() => {
        if (!session || !session.timerEnabled || timeLeft === null || timeLeft <= 0 || showExplanation)
            return;
        const timer = setTimeout(() => setTimeLeft(timeLeft - 1), 1000);
        return () => clearTimeout(timer);
    }, [timeLeft, session, showExplanation]);
    // Auto-submit when timer runs out
    (0, react_1.useEffect)(() => {
        if (timeLeft === 0 && session && !showExplanation) {
            handleAnswer(''); // Submit empty answer
        }
    }, [timeLeft]);
    // Quiz settings
    const [showSettings, setShowSettings] = (0, react_1.useState)(false);
    const [quizSettings, setQuizSettings] = (0, react_1.useState)({
        answerMode: 'mixed',
        timerEnabled: false,
        timeLimit: 30,
    });
    // Mode selection
    const startQuiz = (mode, customSettings) => {
        const settings = customSettings || quizSettings;
        let words = [];
        switch (mode) {
            case 'personal':
                words = mockPersonalWords;
                break;
            case 'recent':
                words = mockRecentWords;
                break;
            case 'random':
                words = [...mockPersonalWords, ...mockRecentWords, ...randomWords];
                break;
        }
        if (words.length === 0) {
            setModalContent({
                title: 'Không có từ vựng',
                message: mode === 'personal' ? 'Bạn chưa có từ vựng cá nhân nào. Hãy tạo flashcard trước!' :
                    mode === 'recent' ? 'Chưa có từ vựng từ đoạn văn gần nhất.' :
                        'Không có từ vựng nào để tạo quiz.'
            });
            setShowModal(true);
            return;
        }
        const selectedWords = shuffleArray(words).slice(0, Math.min(10, words.length));
        const questions = selectedWords.map(word => generateQuestion(word, words, settings.answerMode));
        const newSession = {
            id: `quiz-${Date.now()}`,
            mode,
            answerMode: settings.answerMode,
            questions,
            currentIndex: 0,
            score: 0,
            totalTime: 0,
            startTime: Date.now(),
            isCompleted: false,
            timerEnabled: settings.timerEnabled,
            timeLimit: settings.timeLimit,
        };
        setSession(newSession);
        setCurrentView('quiz');
        if (settings.timerEnabled)
            setTimeLeft(settings.timeLimit);
    };
    const currentQuestion = session === null || session === void 0 ? void 0 : session.questions[session.currentIndex];
    const handleAnswer = (answer) => {
        if (!session || !currentQuestion || showExplanation)
            return;
        const isCorrect = answer.toLowerCase().trim() === currentQuestion.correctAnswer.toLowerCase().trim();
        const timeSpent = timeLeft !== null ? (session.timeLimit || 30) - timeLeft : 0;
        // Update question
        const updatedQuestions = [...session.questions];
        updatedQuestions[session.currentIndex] = Object.assign(Object.assign({}, currentQuestion), { userAnswer: answer, isCorrect,
            timeSpent });
        const updatedSession = Object.assign(Object.assign({}, session), { questions: updatedQuestions, score: isCorrect ? session.score + 1 : session.score });
        setSession(updatedSession);
        setShowExplanation(true);
        // Auto-advance after 3 seconds
        setTimeout(() => {
            nextQuestion();
        }, 3000);
    };
    const nextQuestion = () => {
        if (!session)
            return;
        setIsAnimating(true);
        setTimeout(() => {
            if (session.currentIndex >= session.questions.length - 1) {
                // Quiz completed
                const totalTime = Date.now() - session.startTime;
                const percentage = Math.round((session.score / session.questions.length) * 100);
                const wrongWords = session.questions
                    .filter(q => !q.isCorrect)
                    .map(q => q.word);
                const quizResult = {
                    sessionId: session.id,
                    score: session.score,
                    percentage,
                    totalQuestions: session.questions.length,
                    correctAnswers: session.score,
                    totalTime,
                    completedAt: Date.now(),
                    wrongWords,
                    rating: getRating(percentage),
                };
                setResult(quizResult);
                setCurrentView('results');
            }
            else {
                const updatedSession = Object.assign(Object.assign({}, session), { currentIndex: session.currentIndex + 1 });
                setSession(updatedSession);
                if (session.timerEnabled)
                    setTimeLeft(session.timeLimit || 30);
            }
            setShowExplanation(false);
            setIsAnimating(false);
        }, 300);
    };
    const skipQuestion = () => {
        handleAnswer(''); // Submit empty answer
    };
    const restartQuiz = () => {
        setSession(null);
        setResult(null);
        setCurrentView('mode-select');
        setTimeLeft(null);
        setShowExplanation(false);
    };
    const exitQuiz = () => {
        if (currentView === 'quiz') {
            setModalContent({
                title: 'Thoát Quiz',
                message: 'Bạn có chắc chắn muốn thoát? Tiến độ hiện tại sẽ bị mất.'
            });
            setShowModal(true);
        }
        else {
            navigate(-1); // Go back to previous page
        }
    };
    const confirmExit = () => {
        setShowModal(false);
        setSession(null);
        setResult(null);
        setCurrentView('mode-select');
        setTimeLeft(null);
        setShowExplanation(false);
    };
    const addToFlashcards = (words) => {
        // This would integrate with the flashcard system
        pushToast(`Đã thêm ${words.length} từ vào danh sách flashcard`, 'success');
    };
    // ---------- Render Methods ----------
    const renderModeSelection = () => (<div className="max-w-4xl mx-auto">
			<header className="flex items-center justify-between mb-10">
				<div className="text-center flex-1">
					<h1 className="text-4xl lg:text-5xl font-black text-gray-900 mb-4">Quiz Từ vựng</h1>
					<p className="text-lg text-[var(--text-secondary)]">Chọn chế độ quiz phù hợp với bạn</p>
				</div>
				<button className="btn bg-white border border-[var(--border-color)] text-gray-600" onClick={exitQuiz} title="Quay về trang trước">
					← Quay về
				</button>
			</header>

			<div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
				<div className="card-base bg-white p-6 text-center cursor-pointer hover:shadow-lg transition-all" onClick={() => startQuiz('personal')}>
					<div className="w-16 h-16 mx-auto mb-4 bg-gradient-to-br from-blue-500 to-blue-600 rounded-full flex items-center justify-center">
						<svg className="w-8 h-8 text-white" fill="currentColor" viewBox="0 0 20 20">
							<path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/>
						</svg>
					</div>
					<h3 className="text-xl font-bold mb-2">Từ bộ từ cá nhân</h3>
					<p className="text-[var(--text-secondary)]">Quiz từ các flashcard bạn đã tạo</p>
					<div className="mt-4 text-sm text-gray-500">{mockPersonalWords.length} từ có sẵn</div>
				</div>

				<div className="card-base bg-white p-6 text-center cursor-pointer hover:shadow-lg transition-all" onClick={() => startQuiz('recent')}>
					<div className="w-16 h-16 mx-auto mb-4 bg-gradient-to-br from-green-500 to-green-600 rounded-full flex items-center justify-center">
						<svg className="w-8 h-8 text-white" fill="currentColor" viewBox="0 0 20 20">
							<path d="M12 2l3.09 6.26L22 9l-5 4.87L18.18 20 12 16.77 5.82 20 7 13.87 2 9l6.91-.74L12 2z"/>
						</svg>
					</div>
					<h3 className="text-xl font-bold mb-2">Từ đoạn văn gần nhất</h3>
					<p className="text-[var(--text-secondary)]">Quiz từ kết quả phân tích gần đây</p>
					<div className="mt-4 text-sm text-gray-500">{mockRecentWords.length} từ có sẵn</div>
				</div>

				<div className="card-base bg-white p-6 text-center cursor-pointer hover:shadow-lg transition-all" onClick={() => startQuiz('random')}>
					<div className="w-16 h-16 mx-auto mb-4 bg-gradient-to-br from-purple-500 to-purple-600 rounded-full flex items-center justify-center">
						<svg className="w-8 h-8 text-white" fill="currentColor" viewBox="0 0 20 20">
							<path d="M5 12a1 1 0 102 0V6.414l1.293 1.293a1 1 0 001.414-1.414l-3-3a1 1 0 00-1.414 0l-3 3a1 1 0 001.414 1.414L5 6.414V12z"/>
						</svg>
					</div>
					<h3 className="text-xl font-bold mb-2">Ngẫu nhiên</h3>
					<p className="text-[var(--text-secondary)]">Quiz từ tất cả nguồn từ vựng</p>
					<div className="mt-4 text-sm text-gray-500">Không giới hạn</div>
				</div>
			</div>

			<div className="card-base bg-white p-6">
				<div className="flex items-center justify-between mb-4">
					<h3 className="text-lg font-bold">Cài đặt Quiz</h3>
					<button className="btn bg-white border border-[var(--border-color)] text-sm" onClick={() => setShowSettings(!showSettings)}>
						{showSettings ? 'Ẩn cài đặt' : 'Hiện cài đặt'}
					</button>
				</div>
				
				{showSettings && (<div className="space-y-4 mb-6 p-4 bg-[var(--bg-surface)] rounded-lg">
						<div>
							<label className="block text-sm font-bold text-gray-700 mb-2">Cách trả lời</label>
							<select className="input-base" value={quizSettings.answerMode} onChange={(e) => setQuizSettings(Object.assign(Object.assign({}, quizSettings), { answerMode: e.target.value }))}>
								<option value="mixed">Hỗn hợp (nhập + chọn)</option>
								<option value="choice-only">Chỉ chọn đáp án</option>
								<option value="input-only">Chỉ nhập từ</option>
							</select>
						</div>
						
						<div className="flex items-center gap-3">
							<input type="checkbox" id="timer" checked={quizSettings.timerEnabled} onChange={(e) => setQuizSettings(Object.assign(Object.assign({}, quizSettings), { timerEnabled: e.target.checked }))} className="w-4 h-4"/>
							<label htmlFor="timer" className="text-sm font-semibold text-gray-700">Bật timer</label>
							{quizSettings.timerEnabled && (<>
									<input type="number" min="10" max="60" value={quizSettings.timeLimit} onChange={(e) => setQuizSettings(Object.assign(Object.assign({}, quizSettings), { timeLimit: parseInt(e.target.value) }))} className="input-base w-20 text-center"/>
									<span className="text-sm text-gray-600">giây/câu</span>
								</>)}
						</div>
					</div>)}
				
				<div className="flex flex-wrap gap-3">
					<button className="btn btn-primary" onClick={() => startQuiz('random', { answerMode: 'choice-only', timerEnabled: true, timeLimit: 20 })}>
						🏆 Chế độ thi đấu (20s/câu)
					</button>
					<button className="btn bg-white border border-[var(--border-color)]" onClick={() => startQuiz('random')}>
						🎯 Quiz tùy chỉnh
					</button>
				</div>
			</div>
		</div>);
    const renderQuiz = () => {
        var _a;
        if (!session || !currentQuestion)
            return null;
        const progress = ((session.currentIndex + 1) / session.questions.length) * 100;
        return (<div className={`max-w-4xl mx-auto transition-opacity duration-300 ${isAnimating ? 'opacity-0' : 'opacity-100'}`}>
				{/* Header with Exit Button */}
				<div className="flex items-center justify-between mb-6">
					<h2 className="text-2xl font-bold text-gray-900">Quiz đang diễn ra</h2>
					<button className="btn bg-red-50 border border-red-200 text-red-600 hover:bg-red-100" onClick={exitQuiz} title="Dừng và thoát quiz">
						🚪 Thoát
					</button>
				</div>

				{/* Progress & Timer */}
				<div className="mb-6">
					<div className="flex items-center justify-between mb-2">
						<span className="text-sm text-gray-600">Câu {session.currentIndex + 1}/{session.questions.length}</span>
						{session.timerEnabled && timeLeft !== null && (<span className={`text-sm font-bold ${timeLeft <= 5 ? 'text-red-600' : 'text-gray-600'}`}>
								⏰ {timeLeft}s
							</span>)}
					</div>
					<div className="w-full bg-gray-200 rounded-full h-2">
						<div className="bg-[var(--color-primary-600)] h-2 rounded-full transition-all duration-500" style={{ width: `${progress}%` }}></div>
					</div>
				</div>

				{/* Question Card */}
				<div className="card-base bg-white p-8 mb-6">
					<div className="flex items-center justify-between mb-4">
						<span className={levelBadgeClass(currentQuestion.word.level)}>{currentQuestion.word.level || 'N/A'}</span>
						<button className="text-gray-500 hover:text-[var(--color-primary-600)]" onClick={() => speak(currentQuestion.word.word)} title="Nghe phát âm">
							🔊
						</button>
					</div>

					<h2 className="text-2xl font-bold mb-6">{currentQuestion.question}</h2>

					{/* Answer Interface */}
					{!showExplanation ? (<div className="space-y-4">
							{currentQuestion.type === 'multiple-choice' || currentQuestion.type === 'matching' ? (<div className="grid grid-cols-1 gap-3">
									{(_a = currentQuestion.options) === null || _a === void 0 ? void 0 : _a.map((option, idx) => (<button key={idx} className="text-left p-4 rounded-lg border border-[var(--border-color)] hover:border-[var(--color-primary-400)] hover:bg-[var(--color-primary-50)] transition-all" onClick={() => handleAnswer(option)}>
											<span className="font-semibold text-gray-700">{String.fromCharCode(65 + idx)}.</span> {option}
										</button>))}
								</div>) : (<div className="space-y-4">
									<input type="text" className="input-base text-lg" placeholder="Nhập câu trả lời của bạn..." onKeyPress={(e) => {
                        if (e.key === 'Enter') {
                            handleAnswer(e.target.value);
                        }
                    }}/>
									<div className="flex gap-3">
										<button className="btn btn-primary" onClick={() => {
                        const input = document.querySelector('input');
                        handleAnswer((input === null || input === void 0 ? void 0 : input.value) || '');
                    }}>
											Xác nhận
										</button>
										<button className="btn bg-white border border-[var(--border-color)]" onClick={skipQuestion}>
											Bỏ qua
										</button>
									</div>
								</div>)}
						</div>) : (
            // Explanation (shown after answering)
            <div className={`transition-all duration-500 ${showExplanation ? 'opacity-100' : 'opacity-0'}`}>
							<div className={`p-4 rounded-lg mb-4 ${currentQuestion.isCorrect ? 'bg-green-100 border border-green-300' : 'bg-red-100 border border-red-300'}`}>
								<div className="flex items-center gap-2 mb-2">
									{currentQuestion.isCorrect ? (<>
											<span className="text-green-600 text-xl">✅</span>
											<span className="font-bold text-green-800">Chính xác!</span>
										</>) : (<>
											<span className="text-red-600 text-xl">❌</span>
											<span className="font-bold text-red-800">Sai rồi!</span>
										</>)}
								</div>
								<div className="text-sm">
									<strong>Đáp án đúng:</strong> {currentQuestion.correctAnswer}
									{currentQuestion.userAnswer && (<><br /><strong>Bạn đã chọn:</strong> {currentQuestion.userAnswer}</>)}
								</div>
							</div>

							<div className="space-y-3">
								<div><strong>Nghĩa:</strong> {currentQuestion.word.meaning}</div>
								{currentQuestion.word.example && (<div><strong>Ví dụ:</strong> <em>"{currentQuestion.word.example}"</em></div>)}
								{currentQuestion.word.pronunciation && (<div className="flex items-center gap-2">
										<strong>Phát âm:</strong> 
										<span className="font-mono text-gray-600">{currentQuestion.word.pronunciation}</span>
										<button className="text-[var(--color-primary-600)]" onClick={() => speak(currentQuestion.word.word)}>🔊</button>
									</div>)}
							</div>
						</div>)}
				</div>
			</div>);
    };
    const renderResults = () => {
        if (!result)
            return null;
        return (<div className="max-w-4xl mx-auto">
				{/* Header with Back Button */}
				<div className="flex items-center justify-between mb-8">
					<div></div>
					<button className="btn bg-white border border-[var(--border-color)] text-gray-600" onClick={exitQuiz} title="Quay về trang trước">
						← Quay về
					</button>
				</div>

				<div className="text-center mb-8">
					<div className="text-6xl mb-4">
						{result.rating === 'Xuất sắc' ? '🏆' : result.rating === 'Khá' ? '👍' : '💪'}
					</div>
					<h1 className="text-4xl font-black mb-2">{result.rating}</h1>
					<div className="text-2xl font-bold text-[var(--color-primary-600)]">{result.percentage}%</div>
					<p className="text-[var(--text-secondary)]">{result.correctAnswers}/{result.totalQuestions} câu đúng</p>
				</div>

				{/* Stats */}
				<div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
					<div className="card-base bg-white p-6 text-center">
						<div className="text-3xl font-bold text-green-600">{result.correctAnswers}</div>
						<div className="text-sm text-gray-600">Câu đúng</div>
					</div>
					<div className="card-base bg-white p-6 text-center">
						<div className="text-3xl font-bold text-red-600">{result.totalQuestions - result.correctAnswers}</div>
						<div className="text-sm text-gray-600">Câu sai</div>
					</div>
					<div className="card-base bg-white p-6 text-center">
						<div className="text-3xl font-bold text-blue-600">{Math.round(result.totalTime / 1000)}s</div>
						<div className="text-sm text-gray-600">Tổng thời gian</div>
					</div>
				</div>

				{/* Wrong words */}
				{result.wrongWords.length > 0 && (<div className="card-base bg-white p-6 mb-6">
						<div className="flex items-center justify-between mb-4">
							<h3 className="text-lg font-bold">Từ cần ôn lại ({result.wrongWords.length})</h3>
							<button className="btn btn-primary text-sm" onClick={() => addToFlashcards(result.wrongWords)}>
								+ Thêm vào Flashcard
							</button>
						</div>
						<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
							{result.wrongWords.map((word, idx) => (<div key={idx} className="p-4 border border-[var(--border-color)] rounded-lg">
									<div className="flex items-center justify-between mb-2">
										<span className="font-bold text-lg">{word.word}</span>
										<button onClick={() => speak(word.word)} className="text-[var(--color-primary-600)]">🔊</button>
									</div>
									<div className="text-sm text-gray-600">{word.meaning}</div>
								</div>))}
						</div>
					</div>)}

				{/* Actions */}
				<div className="flex flex-col sm:flex-row gap-4 justify-center">
					<button className="btn btn-primary" onClick={restartQuiz}>
						🔄 Làm lại
					</button>
					<button className="btn bg-white border border-[var(--border-color)]" onClick={() => navigate('/flashcards')}>
						📚 Xem Flashcards
					</button>
					<button className="btn bg-white border border-[var(--border-color)]" onClick={() => navigate('/home')}>
						🏠 Về trang chủ
					</button>
				</div>
			</div>);
    };
    return (<div className="min-h-screen bg-[var(--bg-surface)] font-sans">
			<div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
				{currentView === 'mode-select' && renderModeSelection()}
				{currentView === 'quiz' && renderQuiz()}
				{currentView === 'results' && renderResults()}
			</div>

			{/* Modal */}
			<Modal isOpen={showModal} onClose={() => setShowModal(false)} title={modalContent.title}>
				<p className="text-[var(--text-secondary)] mb-4">{modalContent.message}</p>
				{modalContent.title === 'Thoát Quiz' ? (<div className="flex gap-3">
						<button className="btn bg-white border border-[var(--border-color)] flex-1" onClick={() => setShowModal(false)}>
							Hủy
						</button>
						<button className="btn bg-red-600 text-white flex-1" onClick={confirmExit}>
							Thoát
						</button>
					</div>) : (<button className="btn btn-primary w-full" onClick={() => setShowModal(false)}>
						Đóng
					</button>)}
			</Modal>

			{/* Toasts */}
			<div className="fixed top-4 right-4 space-y-2 z-[60]">
				{toasts.map(t => (<Toast key={t.id} message={t.msg} type={t.type} onClose={() => setToasts((s) => s.filter(x => x.id !== t.id))}/>))}
			</div>
		</div>);
};
exports.default = Quiz;
