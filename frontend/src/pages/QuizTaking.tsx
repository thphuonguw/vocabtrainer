import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  Clock,
  Award,
  Volume2,
  CheckCircle,
  XCircle,
  RotateCcw,
  Home,
  Trophy,
  Target,
  Timer,
  Brain,
  Star,
  Zap,
  Sparkles,
  ChevronRight,
  ChevronLeft,
  Pause,
  PlayCircle,
  BarChart3,
  Flame,
  Crown,
  Gem,
  Rocket
} from 'lucide-react';

// Types
interface Quiz {
  _id: string;
  title: string;
  description?: string;
  type: string;
  difficulty: 'easy' | 'medium' | 'hard';
  questionCount: number;
  questions: QuizQuestion[];
  timeLimit?: number;
  maxScore: number;
}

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
  _id: string;
  quizId: string;
  currentQuestionIndex: number;
  answers: QuizAnswer[];
  startTime: string;
  status: 'in_progress' | 'completed' | 'abandoned';
  score?: number;
  timeSpent: number;
}

interface QuizAnswer {
  questionId: string;
  answer: string | string[];
  isCorrect: boolean;
  points: number;
  timeSpent: number;
  answeredAt: string;
}

const QuizTaking: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { quizId } = location.state || {};

  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [session, setSession] = useState<QuizSession | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentAnswer, setCurrentAnswer] = useState<string>('');
  const [timeLeft, setTimeLeft] = useState<number>(0);
  const [showResults, setShowResults] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [showExplanation, setShowExplanation] = useState(false);
  const [selectedOption, setSelectedOption] = useState<string>('');
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<QuizAnswer[]>([]);
  const [score, setScore] = useState(0);
  const [exiting, setExiting] = useState(false);

  console.log('QuizTaking component mounted');
  console.log('QuizId:', quizId);

  useEffect(() => {
    if (quizId) {
      fetchQuizAndStart();
    } else {
      setError('Không tìm thấy quiz. Vui lòng chọn quiz từ danh sách.');
      setLoading(false);
    }
  }, [quizId]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (timeLeft > 0 && !showResults && !isPaused) {
      timer = setInterval(() => {
        setTimeLeft(prev => {
          if (prev <= 1) {
            handleTimeUp();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [timeLeft, showResults, isPaused]); // eslint-disable-line react-hooks/exhaustive-deps

  const fetchQuizAndStart = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const token = localStorage.getItem('token');
      if (!token) {
        setError('Vui lòng đăng nhập');
        return;
      }

      console.log('Fetching quiz details for quizId:', quizId);

      // 1) Fetch quiz details for questions
      const quizResponse = await fetch(`http://localhost:3000/api/quiz/details/${quizId}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      if (!quizResponse.ok) {
        const errorData = await quizResponse.json().catch(() => ({}));
        throw new Error(errorData.message || 'Không thể tải quiz');
      }
      const quizData = await quizResponse.json();
      if (!quizData.data) throw new Error('Dữ liệu quiz không hợp lệ');
      setQuiz(quizData.data);

      // 2) Start or resume session in backend
      const startResponse = await fetch(`http://localhost:3000/api/quiz/session/${quizId}/start`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      if (!startResponse.ok) {
        const e = await startResponse.json().catch(() => ({}));
        throw new Error(e.message || 'Không thể bắt đầu phiên quiz');
      }
      const startData = await startResponse.json();
      const s: QuizSession = {
        _id: startData.data.sessionId,
        quizId: quizId,
        currentQuestionIndex: startData.data.currentQuestionIndex || 0,
        answers: [],
        startTime: new Date().toISOString(),
        status: 'in_progress',
        timeSpent: 0
      };
      setSession(s);
      setCurrentQuestionIndex(s.currentQuestionIndex);

      // Set timer if quiz has time limit
      if (quizData.data.timeLimit) {
        setTimeLeft(quizData.data.timeLimit * 60);
      }

    } catch (error: unknown) {
      console.error('Error fetching quiz:', error);
      setError(error instanceof Error ? error.message : 'Lỗi khi tải quiz');
    } finally {
      setLoading(false);
    }
  };

  const handleTimeUp = () => {
    submitQuiz();
  };

  const submitQuiz = async () => {
    if (!quiz) return;

    const correctAnswers = answers.filter(a => a.isCorrect).length;
    const finalScore = Math.round((correctAnswers / quiz.questionCount) * 100);
    setScore(finalScore);
    setShowResults(true);
  };

  const exitQuiz = async () => {
    try {
      if (!session) { navigate('/quiz'); return; }
      setExiting(true);
      const token = localStorage.getItem('token');
      await fetch(`http://localhost:3000/api/quiz/session/${session._id}/exit`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token || ''}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentQuestionIndex })
      }).catch(() => {});
      navigate('/quiz');
    } finally {
      setExiting(false);
    }
  };

  const nextQuestion = () => {
    if (!quiz) return;
    
    if (currentQuestionIndex < quiz.questionCount - 1) {
      setCurrentQuestionIndex(prev => prev + 1);
      setCurrentAnswer('');
      setSelectedOption('');
      setShowExplanation(false);
    } else {
      submitQuiz();
    }
  };

  const previousQuestion = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(prev => prev - 1);
      setCurrentAnswer('');
      setSelectedOption('');
      setShowExplanation(false);
    }
  };

  const handleAnswerSelect = async (option: string) => {
    if (showExplanation) return;
    
    setSelectedOption(option);
    setCurrentAnswer(option);
    setShowExplanation(true);

    // Check if answer is correct
    const currentQuestion = quiz?.questions[currentQuestionIndex];
    if (currentQuestion) {
      const isCorrect = option === currentQuestion.correctAnswer;
      const newAnswer: QuizAnswer = {
        questionId: currentQuestion.id,
        answer: option,
        isCorrect,
        points: isCorrect ? currentQuestion.points : 0,
        timeSpent: 0,
        answeredAt: new Date().toISOString()
      };
      
      setAnswers(prev => [...prev.filter(a => a.questionId !== currentQuestion.id), newAnswer]);

      // Send to backend to persist progress
      try {
        const token = localStorage.getItem('token');
        if (session && token) {
          await fetch(`http://localhost:3000/api/quiz/session/${session._id}/answer`, {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
            body: JSON.stringify({ questionId: currentQuestion.id, answer: option, timeSpent: 0 })
          });
        }
      } catch (e) {
        console.warn('Không thể lưu tiến trình câu trả lời:', e);
      }
    }
  };

  const speakWord = (word: string) => {
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      const utterance = new SpeechSynthesisUtterance(word);
      utterance.lang = 'en-US';
      utterance.rate = 0.8;
      window.speechSynthesis.speak(utterance);
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'easy': return 'bg-green-100 text-green-700 border-green-200';
      case 'medium': return 'bg-yellow-100 text-yellow-700 border-yellow-200';
      case 'hard': return 'bg-red-100 text-red-700 border-red-200';
      default: return 'bg-gray-100 text-gray-700 border-gray-200';
    }
  };

  const getDifficultyIcon = (difficulty: string) => {
    switch (difficulty) {
      case 'easy': return <Star className="w-4 h-4" />;
      case 'medium': return <Zap className="w-4 h-4" />;
      case 'hard': return <Crown className="w-4 h-4" />;
      default: return <Target className="w-4 h-4" />;
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 90) return 'text-green-600';
    if (score >= 70) return 'text-blue-600';
    if (score >= 50) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getScoreIcon = (score: number) => {
    if (score >= 90) return <Crown className="w-8 h-8 text-yellow-500" />;
    if (score >= 70) return <Trophy className="w-8 h-8 text-blue-500" />;
    if (score >= 50) return <Award className="w-8 h-8 text-green-500" />;
    return <Target className="w-8 h-8 text-red-500" />;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-purple-50 to-pink-50 flex items-center justify-center">
        <div className="text-center">
          <div className="relative">
            <div className="w-20 h-20 rounded-full bg-gradient-to-r from-blue-500 to-purple-600 flex items-center justify-center animate-pulse">
              <Brain className="w-10 h-10 text-white animate-spin" />
            </div>
            <div className="absolute -top-2 -right-2 w-6 h-6 bg-yellow-400 rounded-full flex items-center justify-center">
              <Sparkles className="w-4 h-4 text-white animate-bounce" />
            </div>
          </div>
          <h2 className="text-2xl font-bold text-gray-800 mt-6 mb-2">Đang chuẩn bị quiz...</h2>
          <p className="text-gray-600">Vui lòng chờ một chút</p>
        </div>
      </div>
    );
  }

  if (error || !quiz) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-red-50 via-orange-50 to-yellow-50 flex items-center justify-center">
        <div className="text-center max-w-md mx-auto px-6">
          <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <XCircle className="w-10 h-10 text-red-500" />
          </div>
          <h2 className="text-2xl font-bold text-gray-800 mb-4">Oops! Có lỗi xảy ra</h2>
          <p className="text-gray-600 mb-6">{error || 'Không tìm thấy quiz'}</p>
          <button 
            onClick={() => navigate('/quiz')}
            className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-blue-500 to-purple-600 text-white rounded-xl hover:from-blue-600 hover:to-purple-700 transition-all duration-300 mx-auto"
          >
            <Home className="w-5 h-5" />
            Quay lại danh sách quiz
          </button>
        </div>
      </div>
    );
  }

  const currentQuestion = quiz.questions[currentQuestionIndex];
  const progress = ((currentQuestionIndex + 1) / quiz.questionCount) * 100;
  const correctAnswers = answers.filter(a => a.isCorrect).length;

  if (showResults) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 via-blue-50 to-purple-50">
        {/* Animated background */}
        <div className="fixed inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-40 -right-40 w-80 h-80 rounded-full bg-gradient-to-br from-green-200/30 to-blue-200/30 animate-pulse"></div>
          <div className="absolute -bottom-40 -left-40 w-96 h-96 rounded-full bg-gradient-to-tr from-purple-200/20 to-pink-200/20 animate-pulse delay-1000"></div>
        </div>

        <div className="relative max-w-6xl mx-auto px-4 py-12">
          {/* Results Header */}
          <div className="text-center mb-12">
            <div className="relative inline-block mb-6">
              <div className="w-24 h-24 bg-gradient-to-br from-green-500 to-blue-600 rounded-full flex items-center justify-center mx-auto shadow-2xl">
                {getScoreIcon(score)}
              </div>
              <div className="absolute -top-2 -right-2 w-8 h-8 bg-yellow-400 rounded-full flex items-center justify-center animate-bounce">
                <Sparkles className="w-5 h-5 text-white" />
              </div>
            </div>
            <h1 className="text-5xl font-black bg-gradient-to-r from-green-600 via-blue-600 to-purple-600 bg-clip-text text-transparent mb-4">
              Quiz Hoàn Thành!
            </h1>
            <p className="text-2xl text-gray-700 font-medium">{quiz.title}</p>
          </div>

          {/* Score Card */}
          <div className="bg-white/80 backdrop-blur-sm rounded-3xl shadow-2xl p-8 mb-8 border border-white/20">
            <div className="text-center">
              <div className={`text-8xl font-black mb-4 ${getScoreColor(score)}`}>
                {score}%
              </div>
              <div className="text-3xl text-gray-700 mb-8 font-medium">
                {score >= 90 ? '🎉 Xuất sắc! Bạn là thiên tài!' :
                 score >= 80 ? '🌟 Tuyệt vời! Rất giỏi!' :
                 score >= 70 ? '👍 Tốt! Tiếp tục phát huy!' :
                 score >= 60 ? '💪 Khá! Cần cố gắng thêm!' : '🔥 Đừng bỏ cuộc! Luyện tập thêm nhé!'}
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-2xl p-6 border border-blue-200">
                  <div className="flex items-center justify-center mb-3">
                    <Target className="w-8 h-8 text-blue-600" />
                  </div>
                  <div className="text-3xl font-bold text-blue-600">{quiz.questionCount}</div>
                  <div className="text-gray-600 font-medium">Tổng câu hỏi</div>
                </div>
                <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-2xl p-6 border border-green-200">
                  <div className="flex items-center justify-center mb-3">
                    <CheckCircle className="w-8 h-8 text-green-600" />
                  </div>
                  <div className="text-3xl font-bold text-green-600">{correctAnswers}</div>
                  <div className="text-gray-600 font-medium">Câu đúng</div>
                </div>
                <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-2xl p-6 border border-purple-200">
                  <div className="flex items-center justify-center mb-3">
                    <Clock className="w-8 h-8 text-purple-600" />
                  </div>
                  <div className="text-3xl font-bold text-purple-600">
                    {Math.floor((Date.now() - new Date(session?.startTime || 0).getTime()) / 60000)}m
                  </div>
                  <div className="text-gray-600 font-medium">Thời gian</div>
                </div>
                <div className="bg-gradient-to-br from-yellow-50 to-yellow-100 rounded-2xl p-6 border border-yellow-200">
                  <div className="flex items-center justify-center mb-3">
                    <Flame className="w-8 h-8 text-yellow-600" />
                  </div>
                  <div className="text-3xl font-bold text-yellow-600">0</div>
                  <div className="text-gray-600 font-medium">Streak cao nhất</div>
                </div>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <button
              onClick={() => navigate('/quiz')}
              className="group flex items-center gap-3 px-8 py-4 bg-gradient-to-r from-blue-500 to-purple-600 text-white rounded-2xl hover:from-blue-600 hover:to-purple-700 shadow-xl hover:shadow-2xl transition-all duration-300 hover-lift"
            >
              <Home className="w-6 h-6 group-hover:scale-110 transition-transform" />
              <span className="font-semibold">Về trang chủ</span>
            </button>
            <button
              onClick={() => window.location.reload()}
              className="group flex items-center gap-3 px-8 py-4 bg-gradient-to-r from-green-500 to-teal-600 text-white rounded-2xl hover:from-green-600 hover:to-teal-700 shadow-xl hover:shadow-2xl transition-all duration-300 hover-lift"
            >
              <RotateCcw className="w-6 h-6 group-hover:scale-110 transition-transform" />
              <span className="font-semibold">Làm lại quiz</span>
            </button>
            <button
              onClick={() => navigate('/quiz')}
              className="group flex items-center gap-3 px-8 py-4 bg-gradient-to-r from-purple-500 to-pink-600 text-white rounded-2xl hover:from-purple-600 hover:to-pink-700 shadow-xl hover:shadow-2xl transition-all duration-300 hover-lift"
            >
              <Rocket className="w-6 h-6 group-hover:scale-110 transition-transform" />
              <span className="font-semibold">Quiz khác</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-purple-50 to-pink-50">
      {/* Animated background */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-80 h-80 rounded-full bg-gradient-to-br from-blue-200/20 to-purple-200/20 animate-pulse"></div>
        <div className="absolute -bottom-40 -left-40 w-96 h-96 rounded-full bg-gradient-to-tr from-pink-200/10 to-yellow-200/10 animate-pulse delay-1000"></div>
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-64 h-64 rounded-full bg-gradient-to-r from-cyan-200/5 to-blue-200/5 animate-spin-slow"></div>
      </div>

      {/* Header */}
      <div className="relative bg-white/80 backdrop-blur-sm shadow-lg border-b border-white/20">
        <div className="max-w-6xl mx-auto px-4 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center shadow-lg">
                <Brain className="w-7 h-7 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">{quiz.title}</h1>
                <p className="text-gray-600 flex items-center gap-2">
                  <Target className="w-4 h-4" />
                  Câu {currentQuestionIndex + 1} / {quiz.questionCount}
                </p>
              </div>
            </div>
            
            <div className="flex items-center gap-6">
              {/* Timer */}
              {timeLeft > 0 && (
                <div className={`flex items-center gap-2 px-4 py-2 rounded-xl border ${
                  timeLeft < 60 ? 'bg-red-100 text-red-700 border-red-200' : 'bg-blue-100 text-blue-700 border-blue-200'
                }`}>
                  <Timer className="w-5 h-5" />
                  <span className="font-mono text-lg font-bold">{formatTime(timeLeft)}</span>
                </div>
              )}
              
              {/* Progress */}
              <div className="flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-blue-600" />
                <span className="font-bold text-gray-700">{Math.round(progress)}%</span>
              </div>

              {/* Pause Button */}
              <button
                onClick={() => setIsPaused(!isPaused)}
                className="p-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-600 hover:text-gray-800 transition-colors"
                title={isPaused ? 'Tiếp tục' : 'Tạm dừng'}
              >
                {isPaused ? <PlayCircle className="w-6 h-6" /> : <Pause className="w-6 h-6" />}
              </button>

              {/* Exit Button */}
              <button
                onClick={exitQuiz}
                className="px-4 py-2 rounded-xl bg-red-50 text-red-600 border border-red-200 hover:bg-red-100 transition-colors"
                title="Thoát và lưu tiến trình"
                disabled={exiting}
              >
                Thoát
              </button>
            </div>
          </div>
          
          {/* Progress Bar */}
          <div className="mt-6 w-full bg-gray-200 rounded-full h-3 overflow-hidden">
            <div 
              className="bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500 h-3 rounded-full transition-all duration-500 relative"
              style={{ width: `${progress}%` }}
            >
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent animate-pulse"></div>
            </div>
          </div>
        </div>
      </div>

      {/* Question Content */}
      <div className="relative max-w-6xl mx-auto px-4 py-8">
        <div className="bg-white/80 backdrop-blur-sm rounded-3xl shadow-2xl p-8 border border-white/20">
          {/* Question Header */}
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-4">
              <div className={`flex items-center gap-2 px-4 py-2 rounded-xl border ${getDifficultyColor(currentQuestion.difficulty)}`}>
                {getDifficultyIcon(currentQuestion.difficulty)}
                <span className="font-semibold">
                  {currentQuestion.difficulty === 'easy' ? 'Dễ' : 
                   currentQuestion.difficulty === 'medium' ? 'Trung bình' : 'Khó'}
                </span>
              </div>
              <div className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-purple-100 to-pink-100 rounded-xl border border-purple-200">
                <Gem className="w-4 h-4 text-purple-600" />
                <span className="font-semibold text-purple-700">{currentQuestion.points} điểm</span>
              </div>
            </div>
          </div>

          {/* Question */}
          <div className="mb-8">
            <h2 className="text-3xl font-bold text-gray-900 mb-6 leading-relaxed">
              {currentQuestion.question}
            </h2>
            
            {/* Vocabulary word with pronunciation */}
            {currentQuestion.vocabularyId && (
              <div className="flex items-center gap-4 mb-8 p-6 bg-gradient-to-r from-blue-50 to-purple-50 rounded-2xl border border-blue-200">
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center shadow-lg">
                  <span className="text-2xl font-bold text-white">
                    {currentQuestion.vocabularyId.charAt(0).toUpperCase()}
                  </span>
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <span className="text-4xl font-black text-gray-900">
                      {currentQuestion.vocabularyId}
                    </span>
                    <button
                      onClick={() => speakWord(currentQuestion.vocabularyId!)}
                      className="p-2 bg-blue-500 hover:bg-blue-600 text-white rounded-xl transition-colors shadow-lg hover:shadow-xl"
                      title="Phát âm"
                    >
                      <Volume2 className="w-6 h-6" />
                    </button>
                  </div>
                  <p className="text-gray-600 text-lg">Nhấn vào nút loa để nghe phát âm</p>
                </div>
              </div>
            )}
          </div>

          {/* Answer Options */}
          <div className="space-y-4 mb-8">
            {currentQuestion.options?.map((option, index) => {
              const isSelected = selectedOption === option;
              const isCorrect = option === currentQuestion.correctAnswer;
              const optionLetter = String.fromCharCode(65 + index); // A, B, C, D
              
              return (
                <button
                  key={index}
                  onClick={() => handleAnswerSelect(option)}
                  disabled={showExplanation}
                  className={`w-full p-6 text-left rounded-2xl border-2 transition-all duration-300 ${
                    showExplanation
                      ? isCorrect
                        ? 'border-green-500 bg-green-50 text-green-700 shadow-lg'
                        : isSelected
                        ? 'border-red-500 bg-red-50 text-red-700 shadow-lg'
                        : 'border-gray-200 bg-gray-50 text-gray-500'
                      : isSelected
                      ? 'border-blue-500 bg-blue-50 text-blue-700 shadow-lg scale-105'
                      : 'border-gray-200 hover:border-blue-300 hover:bg-blue-50 hover:shadow-lg hover:scale-102'
                  } ${showExplanation ? 'cursor-default' : 'cursor-pointer hover-lift'}`}
                >
                  <div className="flex items-center gap-4">
                    <div className={`w-10 h-10 rounded-full border-2 flex items-center justify-center font-bold text-sm ${
                      showExplanation
                        ? isCorrect
                          ? 'border-green-500 bg-green-500 text-white'
                          : isSelected
                          ? 'border-red-500 bg-red-500 text-white'
                          : 'border-gray-300 bg-gray-100 text-gray-400'
                        : isSelected
                        ? 'border-blue-500 bg-blue-500 text-white'
                        : 'border-gray-300 text-gray-600'
                    }`}>
                      {optionLetter}
                    </div>
                    
                    <div className="flex-1">
                      <div className="font-semibold text-lg mb-1">
                        {option}
                      </div>
                    </div>

                    {showExplanation && isCorrect && (
                      <div className="flex items-center gap-2 text-green-600">
                        <CheckCircle className="w-6 h-6" />
                        <span className="font-bold">Đúng!</span>
                      </div>
                    )}
                    {showExplanation && isSelected && !isCorrect && (
                      <div className="flex items-center gap-2 text-red-600">
                        <XCircle className="w-6 h-6" />
                        <span className="font-bold">Sai</span>
                      </div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Explanation */}
          {showExplanation && currentQuestion.explanation && (
            <div className="mb-8 p-6 bg-gradient-to-r from-blue-50 to-purple-50 rounded-2xl border border-blue-200">
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-full bg-blue-500 flex items-center justify-center flex-shrink-0 mt-1">
                  <Sparkles className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h4 className="font-bold text-blue-900 mb-2">Giải thích:</h4>
                  <p className="text-blue-800 leading-relaxed">{currentQuestion.explanation}</p>
                </div>
              </div>
            </div>
          )}

          {/* Navigation */}
          <div className="flex items-center justify-between">
            <button
              onClick={previousQuestion}
              disabled={currentQuestionIndex === 0}
              className="flex items-center gap-3 px-6 py-3 bg-gray-100 text-gray-700 rounded-xl hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 hover-lift"
            >
              <ChevronLeft className="w-5 h-5" />
              <span className="font-semibold">Câu trước</span>
            </button>

            <div className="flex items-center gap-4">
              {currentQuestionIndex < quiz.questionCount - 1 ? (
                <button
                  onClick={nextQuestion}
                  disabled={!currentAnswer}
                  className="flex items-center gap-3 px-8 py-4 bg-gradient-to-r from-blue-500 to-purple-600 text-white rounded-xl hover:from-blue-600 hover:to-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 hover-lift shadow-lg hover:shadow-xl"
                >
                  <span className="font-semibold">Câu tiếp theo</span>
                  <ChevronRight className="w-5 h-5" />
                </button>
              ) : (
                <button
                  onClick={submitQuiz}
                  disabled={!currentAnswer}
                  className="flex items-center gap-3 px-8 py-4 bg-gradient-to-r from-green-500 to-teal-600 text-white rounded-xl hover:from-green-600 hover:to-teal-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 hover-lift shadow-lg hover:shadow-xl"
                >
                  <Trophy className="w-6 h-6" />
                  <span className="font-semibold">Hoàn thành quiz</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default QuizTaking;