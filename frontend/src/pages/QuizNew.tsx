import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../services/api';

// Types
interface QuizQuestion {
  id: string;
  type: 'multiple_choice' | 'fill_blank' | 'matching';
  question: string;
  options?: string[];
  correctAnswer: string | string[];
  explanation?: string;
  points: number;
  difficulty: 'easy' | 'medium' | 'hard';
  vocabularyId?: string;
}

interface QuizSession {
  sessionId: string;
  quiz: {
    id: string;
    title: string;
    type: string;
    difficulty: string;
    timeLimit?: number;
    maxScore: number;
  };
  currentQuestion: QuizQuestion;
  currentQuestionIndex: number;
  totalQuestions: number;
  progress: number;
}

interface QuizResult {
  sessionId: string;
  quizId: string;
  title: string;
  totalQuestions: number;
  correctAnswers: number;
  score: number;
  maxScore: number;
  percentage: number;
  timeSpent: number;
  answers: Array<{
    questionId: string;
    question: string;
    userAnswer: string | string[];
    correctAnswer: string | string[];
    isCorrect: boolean;
    points: number;
    timeSpent: number;
    explanation?: string;
  }>;
}

interface QuizHistory {
  _id: string;
  title: string;
  description?: string;
  type: string;
  difficulty: string;
  questionCount: number;
  isManual: boolean;
  createdAt: string;
  status: string;
  totalScore?: number;
  maxScore?: number;
}

interface FlashcardSet {
  _id: string;
  name: string;
  cards: Array<{
    front: {
      word: string;
      pronunciation?: string;
      example?: string;
    };
    back: {
      meaning: string;
    };
  }>;
}

// Removed Vocabulary interface as analyzed vocab source was dropped

const QuizNew: React.FC = () => {
  const navigate = useNavigate();
  const extractErrorMessage = (error: unknown, fallback: string) => {
    if (typeof error === 'object' && error !== null) {
      const errObj = error as { response?: { data?: { message?: string } } } & { message?: string };
      if (errObj.response?.data?.message) return errObj.response.data.message as string;
      if (typeof errObj.message === 'string') return errObj.message;
    }
    return fallback;
  };
  
  // State
  const [currentView, setCurrentView] = useState<'setup' | 'quiz' | 'results' | 'history'>('setup');
  const [session, setSession] = useState<QuizSession | null>(null);
  const [result, setResult] = useState<QuizResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Quiz history state
  const [quizHistory, setQuizHistory] = useState<QuizHistory[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  
  // Setup state
  // Chỉ giữ nguồn flashcards
  const [quizSource] = useState<'flashcards'>('flashcards');
  const [selectedFlashcardSets, setSelectedFlashcardSets] = useState<string[]>([]);
  const [quizType, setQuizType] = useState<'multiple_choice' | 'fill_blank' | 'matching' | 'mixed'>('mixed');
  const [difficulty, setDifficulty] = useState<'easy' | 'medium' | 'hard'>('medium');
  const [questionCount, setQuestionCount] = useState(10);
  const [timeLimit, setTimeLimit] = useState<number | null>(null);
  
  // Data
  const [flashcardSets, setFlashcardSets] = useState<FlashcardSet[]>([]);
  // Bỏ dữ liệu từ vựng phân tích
  
  // Quiz state
  const [selectedAnswer, setSelectedAnswer] = useState<string | string[] | null>(null);
  const [showExplanation, setShowExplanation] = useState(false);
  const [timeLeft, setTimeLeft] = useState<number | null>(null);
  const [isAnswered, setIsAnswered] = useState(false);
  const [questionStartTime, setQuestionStartTime] = useState<number>(0);

  // Load data on mount and react to query string (e.g., ?view=history)
  useEffect(() => {
    loadFlashcardSets();
    loadQuizHistory();
    const params = new URLSearchParams(window.location.search);
    const view = params.get('view');
    if (view === 'history') setCurrentView('history');
  }, []);

  // Timer effect
  useEffect(() => {
    if (timeLeft !== null && timeLeft > 0 && !isAnswered) {
      const timer = setTimeout(() => setTimeLeft(timeLeft - 1), 1000);
      return () => clearTimeout(timer);
    } else if (timeLeft === 0 && !isAnswered) {
      handleSubmitAnswer();
    }
  }, [timeLeft, isAnswered]);

  // Load flashcard sets
  const loadFlashcardSets = async () => {
    try {
      const response = await api.get('/flashcards');
      if (response.data.success) {
        setFlashcardSets(response.data.data);
      }
    } catch (error: unknown) {
      console.error('Error loading flashcard sets:', error);
    }
  };

  // Đã loại bỏ tải từ vựng phân tích

  // Load quiz history
  const loadQuizHistory = async () => {
    try {
      setHistoryLoading(true);
      const response = await api.get('/quiz/list');
      if (response.data.success) {
        setQuizHistory(response.data.data?.quizzes || []);
      }
    } catch (error: unknown) {
      console.error('Error loading quiz history:', error);
    } finally {
      setHistoryLoading(false);
    }
  };

  // Start quiz
  const startQuiz = async () => {
    try {
      setLoading(true);
      setError(null);

      type GenerateQuizRequest = {
        source: 'flashcards';
        flashcardSetIds: string[];
        type: 'multiple_choice' | 'fill_blank' | 'matching' | 'mixed';
        difficulty: 'easy' | 'medium' | 'hard';
        questionCount: number;
        timeLimit?: number;
      };

      const requestData: GenerateQuizRequest = {
        source: quizSource,
        flashcardSetIds: selectedFlashcardSets,
        type: quizType,
        difficulty,
        questionCount,
        timeLimit: timeLimit || undefined
      };

      const response = await api.post('/quiz/generate', requestData);
      
      if (response.data.success) {
        const quizId = response.data.data.quizId;
        await startQuizSession(quizId);
        // Reload history after creating quiz
        loadQuizHistory();
      }
    } catch (error: unknown) {
      console.error('Error starting quiz:', error);
      setError(extractErrorMessage(error, 'Không thể tạo quiz'));
    } finally {
      setLoading(false);
    }
  };

  // Start quiz session
  const startQuizSession = async (quizId: string) => {
    try {
      const response = await api.post(`/quiz/session/${quizId}/start`);
      
      if (response.data.success) {
        setSession(response.data.data);
        setCurrentView('quiz');
        setQuestionStartTime(Date.now());
        
        if (response.data.data.quiz.timeLimit) {
          setTimeLeft(response.data.data.quiz.timeLimit * 60); // Convert minutes to seconds
        }
      }
    } catch (error: unknown) {
      console.error('Error starting quiz session:', error);
      setError(extractErrorMessage(error, 'Không thể bắt đầu quiz'));
    }
  };

  // Handle answer selection
  const handleAnswerSelect = (answer: string) => {
    if (isAnswered) return;
    setSelectedAnswer(answer);
  };

  // Submit answer
  const handleSubmitAnswer = async () => {
    if (!session || !selectedAnswer || isAnswered) return;

    try {
      const timeSpent = Math.floor((Date.now() - questionStartTime) / 1000);
      
      const response = await api.post(`/quiz/session/${session.sessionId}/answer`, {
        questionId: session.currentQuestion.id,
        answer: selectedAnswer,
        timeSpent
      });

      if (response.data.success) {
        setIsAnswered(true);
        setShowExplanation(true);
        
        // Update session with next question or completion
        if (response.data.data.isComplete) {
          // Quiz completed
          setTimeout(() => {
            getQuizResults(session.sessionId);
          }, 3000);
        } else {
          // Next question
          setTimeout(() => {
            setSession(prev => prev ? {
              ...prev,
              currentQuestion: response.data.data.nextQuestion,
              currentQuestionIndex: response.data.data.currentQuestionIndex,
              progress: response.data.data.progress
            } : null);
            setSelectedAnswer(null);
            setIsAnswered(false);
            setShowExplanation(false);
            setQuestionStartTime(Date.now());
            if (timeLeft !== null) {
              setTimeLeft(session.quiz.timeLimit ? session.quiz.timeLimit * 60 : null);
            }
          }, 3000);
        }
      }
    } catch (error: unknown) {
      console.error('Error submitting answer:', error);
      setError(extractErrorMessage(error, 'Không thể nộp câu trả lời'));
    }
  };

  // Get quiz results
  const getQuizResults = async (sessionId: string) => {
    try {
      const response = await api.get(`/quiz/session/${sessionId}/results`);
      
      if (response.data.success) {
        setResult(response.data.data);
        setCurrentView('results');
      }
    } catch (error: unknown) {
      console.error('Error getting quiz results:', error);
      setError(extractErrorMessage(error, 'Không thể lấy kết quả quiz'));
    }
  };

  // Restart quiz
  const restartQuiz = () => {
    setCurrentView('setup');
    setSession(null);
    setResult(null);
    setSelectedAnswer(null);
    setIsAnswered(false);
    setShowExplanation(false);
    setTimeLeft(null);
    setError(null);
  };

  // Format time
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // Render setup view
  const renderSetupView = () => (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-blue-50 p-4">
      <div className="max-w-4xl mx-auto">
        <div className="bg-white rounded-2xl shadow-xl p-8">
          <div className="flex justify-between items-center mb-8">
            <h1 className="text-3xl font-bold text-gray-800">
              🧠 Quiz Trắc Nghiệm Từ Vựng
            </h1>
            <button
              onClick={() => setCurrentView('history')}
              className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-colors flex items-center"
              aria-label="Xem lịch sử quiz"
            >
              📊 Lịch Sử Quiz
            </button>
          </div>

          {/* Actions */}
          <div className="mb-8 flex items-center justify-between">
            <h2 className="text-xl font-semibold">Quiz từ bộ Flashcard</h2>
            <Link
              to="/create-quiz"
              className="px-4 py-2 rounded-lg border-2 border-blue-200 hover:border-blue-400 bg-blue-50 hover:bg-blue-100 transition-all"
            >
              ✏️ Tạo Quiz Thủ Công
            </Link>
          </div>

          {/* Recent Quizzes */}
          {quizHistory.length > 0 && (
            <div className="mb-8">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-xl font-semibold">Quiz gần đây</h2>
                <button
                  onClick={() => setCurrentView('history')}
                  className="text-sm px-3 py-2 rounded-md border border-gray-200 hover:bg-gray-50"
                  aria-label="Xem tất cả lịch sử quiz"
                >
                  Xem tất cả
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {quizHistory.slice(0, 4).map((q) => (
                  <div key={q._id} className="p-4 border border-gray-200 rounded-lg bg-white">
                    <div className="font-medium text-gray-900 truncate" title={q.title}>{q.title}</div>
                    <div className="mt-1 text-xs text-gray-500">
                      {q.type === 'multiple_choice' ? 'Trắc nghiệm' : q.type === 'fill_blank' ? 'Điền từ' : q.type === 'matching' ? 'Nối từ' : 'Hỗn hợp'} • {q.questionCount} câu
                    </div>
                    <div className="mt-3 flex items-center justify-between">
                      <span className={`text-xs px-2 py-1 rounded-full ${q.status === 'completed' ? 'bg-green-100 text-green-700' : q.status === 'active' ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-700'}`}>{q.status === 'completed' ? 'Hoàn thành' : q.status === 'active' ? 'Đang mở' : 'Nháp'}</span>
                      <button
                        onClick={() => startQuizSession(q._id)}
                        className="text-sm px-3 py-1.5 bg-purple-600 hover:bg-purple-700 text-white rounded-md"
                      >
                        Bắt đầu/tiếp tục
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Flashcard Sets Selection */}
          {quizSource === 'flashcards' && (
            <div className="mb-8">
              <h2 className="text-xl font-semibold mb-4">Chọn bộ flashcard</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {flashcardSets.map(set => (
                  <label key={set._id} className="flex items-center p-4 border rounded-lg cursor-pointer hover:bg-gray-50">
                    <input
                      type="checkbox"
                      checked={selectedFlashcardSets.includes(set._id)}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setSelectedFlashcardSets([...selectedFlashcardSets, set._id]);
                        } else {
                          setSelectedFlashcardSets(selectedFlashcardSets.filter(id => id !== set._id));
                        }
                      }}
                      className="w-4 h-4 text-purple-600 rounded"
                    />
                    <div className="ml-3">
                      <div className="font-medium">{set.name}</div>
                      <div className="text-sm text-gray-500">{set.cards.length} từ</div>
                    </div>
                  </label>
                ))}
              </div>
            </div>
          )}

          {/* Đã bỏ phần chọn từ vựng phân tích */}

          {/* Quiz Settings */}
          <div className="mb-8">
            <h2 className="text-xl font-semibold mb-4">Cài đặt quiz</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium mb-2">Loại câu hỏi</label>
                <select
                  value={quizType}
                  onChange={(e: React.ChangeEvent<HTMLSelectElement>) => setQuizType(e.target.value as 'multiple_choice' | 'fill_blank' | 'matching' | 'mixed')}
                  className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  aria-label="Loại câu hỏi"
                >
                  <option value="mixed">Hỗn hợp</option>
                  <option value="multiple_choice">Trắc nghiệm</option>
                  <option value="fill_blank">Điền từ</option>
                  <option value="matching">Nối từ</option>
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium mb-2">Độ khó</label>
                <select
                  value={difficulty}
                  onChange={(e: React.ChangeEvent<HTMLSelectElement>) => setDifficulty(e.target.value as 'easy' | 'medium' | 'hard')}
                  className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  aria-label="Độ khó"
                >
                  <option value="easy">Dễ</option>
                  <option value="medium">Trung bình</option>
                  <option value="hard">Khó</option>
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium mb-2">Số câu hỏi</label>
                <select
                  value={questionCount}
                  onChange={(e) => setQuestionCount(Number(e.target.value))}
                  className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  aria-label="Số câu hỏi"
                >
                  <option value={5}>5 câu</option>
                  <option value={10}>10 câu</option>
                  <option value={15}>15 câu</option>
                  <option value={20}>20 câu</option>
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium mb-2">Giới hạn thời gian (phút)</label>
                <select
                  value={timeLimit || ''}
                  onChange={(e) => setTimeLimit(e.target.value ? Number(e.target.value) : null)}
                  className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  aria-label="Giới hạn thời gian (phút)"
                >
                  <option value="">Không giới hạn</option>
                  <option value={5}>5 phút</option>
                  <option value={10}>10 phút</option>
                  <option value={15}>15 phút</option>
                  <option value={30}>30 phút</option>
                </select>
              </div>
            </div>
          </div>

          {/* Error Message */}
          {error && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
              <div className="flex">
                <div className="text-red-600">❌</div>
                <div className="ml-3">
                  <p className="text-red-800">{error}</p>
                </div>
              </div>
            </div>
          )}

          {/* Start Button */}
          <div className="text-center">
            <button
              onClick={startQuiz}
              disabled={loading || selectedFlashcardSets.length === 0}
              className="px-8 py-4 bg-purple-600 text-white rounded-lg font-semibold text-lg hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {loading ? 'Đang tạo quiz...' : 'Bắt đầu Quiz'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  // Render quiz view
  const renderQuizView = () => {
    if (!session) return null;

    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-50 to-blue-50">
        {/* Header */}
        <div className="bg-white shadow-sm">
          <div className="max-w-4xl mx-auto px-4 py-4">
            <div className="flex items-center justify-between">
              <button
                onClick={() => navigate(-1)}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                aria-label="Quay lại"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                </svg>
              </button>
              
              <h1 className="text-xl font-bold text-gray-800">Quiz Trắc Nghiệm</h1>
              
              <div className="flex items-center space-x-2">
                <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <span className="text-lg font-semibold text-gray-800">
                  {timeLeft ? formatTime(timeLeft) : '∞'}
                </span>
              </div>
            </div>
            
            {/* Progress Bar */}
            <div className="mt-4">
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div 
                  className="bg-purple-600 h-2 rounded-full transition-all duration-300"
                  style={{ width: `${session.progress}%` }}
                />
              </div>
              <div className="mt-2 text-sm text-gray-600 text-center">
                Câu {session.currentQuestionIndex + 1} / {session.totalQuestions}
              </div>
            </div>
          </div>
        </div>

        {/* Question */}
        <div className="max-w-4xl mx-auto px-4 py-8">
          <div className="bg-white rounded-2xl shadow-xl p-8">
            <h2 className="text-2xl font-bold mb-8 text-gray-800">
              {session.currentQuestion.question}
            </h2>

            {/* Answer Options */}
            {!showExplanation ? (
              <div className="space-y-4">
                {session.currentQuestion.options?.map((option, index) => {
                  const optionLetter = String.fromCharCode(65 + index);
                  
                  return (
                    <button
                      key={index}
                      onClick={() => handleAnswerSelect(option)}
                      disabled={isAnswered}
                      className={`w-full p-4 text-left rounded-lg border-2 transition-all ${
                        selectedAnswer === option
                          ? 'border-purple-500 bg-purple-50'
                          : 'border-gray-200 hover:border-purple-300 hover:bg-gray-50'
                      } ${isAnswered ? 'cursor-not-allowed' : 'cursor-pointer'}`}
                    >
                      <div className="flex items-center gap-4">
                        <div className={`w-8 h-8 rounded-full border-2 flex items-center justify-center font-bold text-sm ${
                          selectedAnswer === option
                            ? 'border-purple-500 bg-purple-500 text-white'
                            : 'border-gray-300 text-gray-600'
                        }`}>
                          {optionLetter}
                        </div>
                        
                        <div className="flex-1">
                          <div className="font-semibold text-lg">
                            {option}
                          </div>
                        </div>

                        {selectedAnswer === option && (
                          <div className="w-6 h-6 bg-purple-600 rounded-full flex items-center justify-center">
                            <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
                              <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                            </svg>
                          </div>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : (
              /* Explanation */
              <div className="space-y-6">
                <div className={`p-4 rounded-lg ${
                  selectedAnswer === session.currentQuestion.correctAnswer
                    ? 'bg-green-50 border border-green-200'
                    : 'bg-red-50 border border-red-200'
                }`}>
                  <div className="flex items-center mb-2">
                    {selectedAnswer === session.currentQuestion.correctAnswer ? (
                      <svg className="w-6 h-6 text-green-600 mr-2" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                      </svg>
                    ) : (
                      <svg className="w-6 h-6 text-red-600 mr-2" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                      </svg>
                    )}
                    <span className={`font-semibold ${
                      selectedAnswer === session.currentQuestion.correctAnswer ? 'text-green-800' : 'text-red-800'
                    }`}>
                      {selectedAnswer === session.currentQuestion.correctAnswer ? 'Chính xác!' : 'Sai rồi!'}
                    </span>
                  </div>
                  
                  {/* Hiển thị tất cả đáp án với nội dung thực */}
                  <div className="space-y-2 mb-3">
                    {session.currentQuestion.options?.map((option, index) => {
                      const isCorrect = option === session.currentQuestion.correctAnswer;
                      const isSelected = selectedAnswer === option;
                      const answerLabel = `Đáp án ${index + 1}`;
                      
                      return (
                        <div key={index} className={`p-2 rounded ${
                          isCorrect ? 'bg-green-100' : isSelected ? 'bg-red-100' : 'bg-gray-100'
                        }`}>
                          <span className="font-medium">
                            {answerLabel}: 
                          </span>
                          <span className={isCorrect ? 'text-green-700 font-semibold' : 'text-gray-700'}>
                            {option}
                          </span>
                          {isCorrect && <span className="text-green-600 ml-2">✓ Đúng</span>}
                          {isSelected && !isCorrect && <span className="text-red-600 ml-2">✗ Bạn đã chọn</span>}
                        </div>
                      );
                    })}
                  </div>
                  
                  {session.currentQuestion.explanation && (
                    <p className="mt-2 text-gray-600">
                      <strong>Giải thích:</strong> {session.currentQuestion.explanation}
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* Submit Button */}
            {!showExplanation && selectedAnswer && (
              <div className="mt-8 text-center">
                <button
                  onClick={handleSubmitAnswer}
                  className="px-8 py-3 bg-purple-600 text-white rounded-lg font-semibold text-lg hover:bg-purple-700 transition-colors"
                >
                  Xác nhận
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  // Render results view
  const renderResultsView = () => {
    if (!result) return null;

    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-50 to-blue-50 p-4">
        <div className="max-w-4xl mx-auto">
          <div className="bg-white rounded-2xl shadow-xl p-8">
            <h1 className="text-3xl font-bold text-center mb-8 text-gray-800">
              🎉 Kết Quả Quiz
            </h1>

            {/* Score Summary */}
            <div className="text-center mb-8">
              <div className="text-6xl font-bold text-purple-600 mb-2">
                {result.percentage}%
              </div>
              <div className="text-xl text-gray-600">
                {result.correctAnswers} / {result.totalQuestions} câu đúng
              </div>
              <div className="text-lg text-gray-500">
                Điểm: {result.score} / {result.maxScore}
              </div>
            </div>

            {/* Performance Rating */}
            <div className="text-center mb-8">
              {result.percentage >= 90 ? (
                <div className="text-2xl text-green-600 font-semibold">🌟 Xuất sắc!</div>
              ) : result.percentage >= 70 ? (
                <div className="text-2xl text-blue-600 font-semibold">👍 Tốt!</div>
              ) : result.percentage >= 50 ? (
                <div className="text-2xl text-yellow-600 font-semibold">📚 Cần cải thiện</div>
              ) : (
                <div className="text-2xl text-red-600 font-semibold">💪 Hãy cố gắng hơn!</div>
              )}
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <button
                onClick={restartQuiz}
                className="px-8 py-3 bg-purple-600 text-white rounded-lg font-semibold hover:bg-purple-700 transition-colors"
              >
                Làm Quiz Mới
              </button>
              <button
                onClick={() => navigate('/home')}
                className="px-8 py-3 bg-gray-600 text-white rounded-lg font-semibold hover:bg-gray-700 transition-colors"
              >
                Về Trang Chủ
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  };

  // Render history view
  const renderHistoryView = () => (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-blue-50 p-4">
      <div className="max-w-6xl mx-auto">
        <div className="bg-white rounded-2xl shadow-xl p-8">
          <div className="flex justify-between items-center mb-8">
            <h1 className="text-3xl font-bold text-gray-800">
              📊 Lịch Sử Quiz
            </h1>
            <button
              onClick={() => setCurrentView('setup')}
              className="px-6 py-3 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors flex items-center"
            >
              ← Quay Lại
            </button>
          </div>

          {historyLoading ? (
            <div className="flex justify-center items-center py-12">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
            </div>
          ) : quizHistory.length === 0 ? (
            <div className="text-center py-12">
              <div className="text-6xl mb-4">📝</div>
              <h3 className="text-xl font-semibold text-gray-600 mb-2">Chưa có quiz nào</h3>
              <p className="text-gray-500 mb-6">Hãy tạo quiz đầu tiên của bạn!</p>
              <button
                onClick={() => setCurrentView('setup')}
                className="px-6 py-3 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors"
              >
                Tạo Quiz Mới
              </button>
            </div>
          ) : (
            <div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {quizHistory.slice(0, 6).map((quiz) => (
                <div key={quiz._id} className="bg-gray-50 rounded-xl p-6 hover:shadow-lg transition-shadow">
                  <div className="flex justify-between items-start mb-4">
                    <div className="flex items-center space-x-2">
                      <span className="text-2xl">
                        {quiz.isManual ? '✏️' : '🤖'}
                      </span>
                      <div>
                        <h3 className="font-semibold text-gray-800 truncate">{quiz.title}</h3>
                        <p className="text-sm text-gray-500">
                          {quiz.isManual ? 'Quiz thủ công' : 'Quiz tự động'}
                        </p>
                      </div>
                    </div>
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                      quiz.status === 'completed' ? 'bg-green-100 text-green-800' :
                      quiz.status === 'active' ? 'bg-blue-100 text-blue-800' :
                      'bg-gray-100 text-gray-800'
                    }`}>
                      {quiz.status === 'completed' ? 'Hoàn thành' :
                       quiz.status === 'active' ? 'Đang làm' : 'Draft'}
                    </span>
                  </div>

                  <div className="space-y-2 mb-4">
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Loại:</span>
                      <span className="font-medium">
                        {quiz.type === 'multiple_choice' ? 'Trắc nghiệm' :
                         quiz.type === 'fill_blank' ? 'Điền từ' :
                         quiz.type === 'matching' ? 'Nối từ' : 'Hỗn hợp'}
                      </span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Độ khó:</span>
                      <span className={`font-medium ${
                        quiz.difficulty === 'easy' ? 'text-green-600' :
                        quiz.difficulty === 'medium' ? 'text-yellow-600' : 'text-red-600'
                      }`}>
                        {quiz.difficulty === 'easy' ? 'Dễ' :
                         quiz.difficulty === 'medium' ? 'Trung bình' : 'Khó'}
                      </span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Số câu:</span>
                      <span className="font-medium">{quiz.questionCount}</span>
                    </div>
                    {quiz.totalScore !== undefined && quiz.maxScore !== undefined && (
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-600">Điểm:</span>
                        <span className="font-medium">
                          {quiz.totalScore}/{quiz.maxScore} ({Math.round((quiz.totalScore / quiz.maxScore) * 100)}%)
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="text-xs text-gray-500 mb-4">
                    {new Date(quiz.createdAt).toLocaleDateString('vi-VN', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                  </div>

                  <div className="flex space-x-2">
                    <button
                      onClick={() => {
                        // TODO: Implement retake quiz
                        console.log('Retake quiz:', quiz._id);
                      }}
                      className="flex-1 px-3 py-2 bg-purple-600 hover:bg-purple-700 text-white text-sm rounded-lg transition-colors"
                    >
                      Làm Lại
                    </button>
                    <button
                      onClick={() => {
                        // TODO: Implement view details
                        console.log('View details:', quiz._id);
                      }}
                      className="flex-1 px-3 py-2 bg-gray-600 hover:bg-gray-700 text-white text-sm rounded-lg transition-colors"
                    >
                      Chi Tiết
                    </button>
                  </div>
                </div>
              ))}
              </div>
              <div className="mt-8 flex justify-center">
                <button
                  onClick={() => loadQuizHistory()}
                  className="px-6 py-3 bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-lg"
                >
                  Tải lại danh sách
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div>
      {currentView === 'setup' && renderSetupView()}
      {currentView === 'quiz' && renderQuizView()}
      {currentView === 'results' && renderResultsView()}
      {currentView === 'history' && renderHistoryView()}
    </div>
  );
};

export default QuizNew;
