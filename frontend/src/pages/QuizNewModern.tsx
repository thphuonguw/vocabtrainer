import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  Play,
  Plus,
  Clock,
  Award,
  RefreshCw,
  ChevronRight,
  Volume2,
  Trophy,
  Target,
  BookOpen,
  ListChecks,
  Loader,
  Sparkles,
  Brain,
  Wand2,
  Trash2,
  Save,
  X
} from 'lucide-react';

// Types
interface Quiz {
  _id: string;
  title: string;
  description?: string;
  type: string;
  difficulty: 'easy' | 'medium' | 'hard';
  questionCount: number;
  status: 'active' | 'completed' | 'draft';
  createdAt: string;
  updatedAt: string;
  score?: number;
  completedAt?: string;
  progress?: number;
  percentage?: number;
  lastSession?: { sessionId: string; status: string; currentQuestionIndex: number; score: number; timeSpent: number; updatedAt: string } | null;
}

interface QuestionData {
  id: string;
  word: string;
  correctAnswer: string;
  pronunciation?: string;
  wrongAnswers: string[];
  difficulty: 'easy' | 'medium' | 'hard';
}

interface QuizDraft {
  title: string;
  difficulty: 'easy' | 'medium' | 'hard';
  questions: QuestionData[];
}

const QuizNewModern: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Quiz creation states
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [quizDraft, setQuizDraft] = useState<QuizDraft>({
    title: '',
    difficulty: 'medium',
    questions: []
  });
  
  // Question creation states
  const [showQuestionForm, setShowQuestionForm] = useState(false);
  const [currentQuestion, setCurrentQuestion] = useState({
    word: '',
    correctAnswer: '',
    difficulty: 'medium' as 'easy' | 'medium' | 'hard'
  });
  const [generatingAnswers, setGeneratingAnswers] = useState(false);
  const [creatingQuiz, setCreatingQuiz] = useState(false);

  // Flashcard states
  const [showFlashcardModal, setShowFlashcardModal] = useState(false);
  const [flashcardSets, setFlashcardSets] = useState<Array<{ _id: string; name: string; createdAt: string; cards?: Array<unknown> }>>([]);
  const [loadingFlashcards, setLoadingFlashcards] = useState(false);
  // Create-from-flashcard modal
  const [createFromSetOpen, setCreateFromSetOpen] = useState(false);
  const [selectedSet, setSelectedSet] = useState<{ _id: string; name: string } | null>(null);
  const [createForm, setCreateForm] = useState<{ title: string; difficulty: 'easy'|'medium'|'hard'; count: number }>({ title: '', difficulty: 'easy', count: 10 });

  // Pretty confirm dialog
  const [confirmDialog, setConfirmDialog] = useState<{ open: boolean; message: string; onConfirm: (() => void) | null }>({ open: false, message: '', onConfirm: null });
  const showConfirm = (message: string, onConfirm: () => void) => setConfirmDialog({ open: true, message, onConfirm });
  const closeConfirm = () => setConfirmDialog({ open: false, message: '', onConfirm: null });

  // Check if there's a specific quiz to start from location state
  const { quizId } = (location.state || {}) as { quizId?: string };

  useEffect(() => {
    fetchQuizzes();
    
    // If there's a specific quiz ID, navigate to it immediately
    if (quizId) {
      startQuiz(quizId);
    }
  }, [quizId]);

  const fetchQuizzes = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        setError('Vui lòng đăng nhập để xem quiz');
        return;
      }

      const response = await fetch('http://localhost:3000/api/quiz/list', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const data = await response.json();
        console.log('Quiz list response:', data);
        setQuizzes(data.data?.quizzes || []);
      } else {
        setError('Không thể tải danh sách quiz');
      }
    } catch (error) {
      console.error('Error fetching quizzes:', error);
      setError('Lỗi kết nối server');
    } finally {
      setLoading(false);
    }
  };

  const deleteQuiz = (quizId: string) => {
    showConfirm('Bạn có chắc muốn xóa quiz này?', async () => {
      try {
        const token = localStorage.getItem('token');
        if (!token) return;
        const res = await fetch(`http://localhost:3000/api/quiz/${quizId}`, {
          method: 'DELETE',
          headers: { 'Authorization': `Bearer ${token}` }
        });
        closeConfirm();
        if (res.ok) {
          fetchQuizzes();
        } else {
          const d = await res.json().catch(() => ({}));
          alert(d.message || 'Xóa quiz thất bại');
        }
      } catch {
        closeConfirm();
        alert('Lỗi kết nối khi xóa quiz');
      }
    });
  };

  const fetchFlashcardSets = async () => {
    setLoadingFlashcards(true);
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        setError('Vui lòng đăng nhập để xem flashcard');
        return;
      }

      const response = await fetch('http://localhost:3000/api/flashcards', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const data = await response.json();
        setFlashcardSets(data.data || []);
      } else {
        setError('Không thể tải danh sách flashcard');
      }
    } catch (error) {
      console.error('Error fetching flashcard sets:', error);
      setError('Lỗi kết nối server');
    } finally {
      setLoadingFlashcards(false);
    }
  };

  const deleteFlashcardSet = (setId: string) => {
    showConfirm('Xóa bộ flashcard này?', async () => {
      try {
        const token = localStorage.getItem('token');
        if (!token) return;
        const res = await fetch(`http://localhost:3000/api/flashcards/${setId}`, {
          method: 'DELETE',
          headers: { 'Authorization': `Bearer ${token}` }
        });
        closeConfirm();
        if (res.ok) {
          fetchFlashcardSets();
        } else {
          const d = await res.json().catch(() => ({}));
          alert(d.message || 'Xóa flashcard thất bại');
        }
      } catch {
        closeConfirm();
        alert('Lỗi kết nối khi xóa flashcard');
      }
    });
  };

  const startQuiz = (quizId: string) => {
    // Navigate to the new quiz taking interface
    navigate('/quiz-taking', { state: { quizId } });
  };

  const createQuizFromFlashcard = async (flashcardSet: { _id: string; name: string }) => {
    // Open pretty modal to input info
    setSelectedSet(flashcardSet);
    setCreateForm({ title: `Quiz ${flashcardSet.name}`, difficulty: 'easy', count: 10 });
    setCreateFromSetOpen(true);
  };

  const submitCreateFromSet = async () => {
    if (!selectedSet) return;
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        showConfirm('Vui lòng đăng nhập để tạo quiz', () => {});
        return;
      }
      const title = createForm.title.trim();
      if (!title) return;
      const difficulty = createForm.difficulty;
      const count = createForm.count || 10;

      const response = await fetch('http://localhost:3000/api/quiz/create-from-flashcard', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ flashcardSetId: selectedSet._id, title, difficulty, questionCount: count })
      });

      const data = await response.json().catch(() => ({}));
      if (response.ok && data?.success) {
        setCreateFromSetOpen(false);
        setShowFlashcardModal(false);
        fetchQuizzes();
        // Hiển thị toast đẹp
        showConfirm('✅ Tạo quiz thành công! Bắt đầu làm ngay?', () => {
          startQuiz(data.data._id);
        });
      } else {
        showConfirm(`❌ Lỗi tạo quiz: ${data?.message || 'Không rõ'}`, () => {});
      }
    } catch {
      showConfirm('❌ Lỗi kết nối khi tạo quiz', () => {});
    }
  };

  const generateWrongAnswers = async () => {
    if (!currentQuestion.word.trim() || !currentQuestion.correctAnswer.trim()) {
      alert('Vui lòng nhập từ và đáp án đúng');
      return;
    }

    setGeneratingAnswers(true);
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        alert('Vui lòng đăng nhập');
        return;
      }

      const response = await fetch('http://localhost:3000/api/quiz/generate-wrong-answers', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          word: currentQuestion.word,
          correctAnswer: currentQuestion.correctAnswer,
          difficulty: currentQuestion.difficulty
        })
      });

      if (response.ok) {
        const data = await response.json();
        
        // Add question to draft
        const newQuestion: QuestionData = {
          id: `q_${Date.now()}`,
          word: currentQuestion.word.trim(),
          correctAnswer: currentQuestion.correctAnswer.trim(),
          pronunciation: data.data.pronunciation || '',
          wrongAnswers: data.data.wrongAnswers || [],
          difficulty: currentQuestion.difficulty
        };

        setQuizDraft(prev => ({
          ...prev,
          questions: [...prev.questions, newQuestion]
        }));

        // Reset form
        setCurrentQuestion({
          word: '',
          correctAnswer: '',
          difficulty: 'medium'
        });
        setShowQuestionForm(false);
        
        alert('Đã thêm câu hỏi thành công!');
      } else {
        const errorData = await response.json();
        alert(errorData.message || 'Lỗi khi tạo đáp án');
      }
    } catch {
      console.error('Error generating wrong answers');
      alert('Lỗi kết nối server');
    } finally {
      setGeneratingAnswers(false);
    }
  };

  const removeQuestion = (questionId: string) => {
    setQuizDraft(prev => ({
      ...prev,
      questions: prev.questions.filter(q => q.id !== questionId)
    }));
  };

  const createQuizFromDraft = async () => {
    if (!quizDraft.title.trim()) {
      alert('Vui lòng nhập tên quiz');
      return;
    }

    if (quizDraft.questions.length === 0) {
      alert('Vui lòng thêm ít nhất 1 câu hỏi');
      return;
    }

    setCreatingQuiz(true);
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        alert('Vui lòng đăng nhập');
        return;
      }

      const response = await fetch('http://localhost:3000/api/quiz/create-from-questions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          title: quizDraft.title,
          difficulty: quizDraft.difficulty,
          questions: quizDraft.questions
        })
      });

      if (response.ok) {
        const data = await response.json();
        alert('Tạo quiz thành công!');
        
        // Reset draft
        setQuizDraft({
          title: '',
          difficulty: 'medium',
          questions: []
        });
        setShowCreateForm(false);
        
        // Refresh quiz list first
        await fetchQuizzes();
        
        // Start the new quiz after a short delay to ensure list is updated
        setTimeout(() => {
          startQuiz(data.data.quizId);
        }, 500);
      } else {
        const errorData = await response.json();
        alert(errorData.message || 'Lỗi khi tạo quiz');
      }
    } catch (error) {
      console.error('Error creating quiz:', error);
      alert('Lỗi kết nối server');
    } finally {
      setCreatingQuiz(false);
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

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'easy': return 'bg-[var(--color-primary-100)] text-[var(--color-primary-900)] border-[var(--color-primary-200)]';
      case 'medium': return 'bg-[var(--color-warning-100)] text-[var(--color-warning-700)] border-[var(--color-warning-200)]';
      case 'hard': return 'bg-[var(--color-danger-100)] text-[var(--color-danger-700)] border-[var(--color-danger-200)]';
      default: return 'bg-[var(--color-gray-100)] text-[var(--color-gray-700)] border-[var(--color-gray-200)]';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'bg-[var(--color-info-100)] text-[var(--color-info-700)] border-[var(--color-info-200)]';
      case 'completed': return 'bg-[var(--color-success-100)] text-[var(--color-success-700)] border-[var(--color-success-200)]';
      case 'draft': return 'bg-[var(--color-gray-100)] text-[var(--color-gray-700)] border-[var(--color-gray-200)]';
      default: return 'bg-[var(--color-gray-100)] text-[var(--color-gray-700)] border-[var(--color-gray-200)]';
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[var(--color-primary-50)] via-[var(--bg-body)] to-[var(--color-primary-100)] flex items-center justify-center">
        <div className="flex items-center gap-3">
          <Loader className="w-8 h-8 animate-spin text-blue-600" />
          <span className="text-xl text-[var(--text-secondary)]">Đang tải quiz...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[var(--color-primary-50)] via-[var(--bg-body)] to-[var(--color-primary-100)] flex items-center justify-center">
        <div className="text-center">
          <div className="text-red-500 text-xl mb-4">{error}</div>
          <button 
            onClick={fetchQuizzes}
            className="btn btn-primary"
          >
            Thử lại
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[var(--color-primary-50)] via-[var(--bg-body)] to-[var(--color-primary-100)] font-sans">
      {/* Animated background elements */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-80 h-80 rounded-full bg-gradient-to-br from-blue-200/30 to-purple-200/30 animate-pulse"></div>
        <div className="absolute -bottom-40 -left-40 w-96 h-96 rounded-full bg-gradient-to-tr from-indigo-200/20 to-pink-200/20 animate-pulse delay-1000"></div>
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-64 h-64 rounded-full bg-gradient-to-r from-cyan-200/10 to-blue-200/10 animate-spin-slow"></div>
      </div>

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Enhanced Header */}
        <header className="text-center mb-12 animate-slideDown">
          <div className="inline-flex items-center gap-3 mb-4">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center shadow-lg animate-scaleIn">
              <Trophy className="w-7 h-7 text-white" />
            </div>
            <h1 className="text-4xl lg:text-6xl font-black bg-gradient-to-r from-blue-600 via-purple-600 to-indigo-600 bg-clip-text text-transparent">
              Quiz Center
            </h1>
          </div>
          <p className="text-xl text-[var(--text-secondary)] max-w-3xl mx-auto leading-relaxed animate-fadeIn delay-200">
            🎯 Tạo quiz từng câu một • 🤖 Tạo đáp án sai thông minh • 🚀 Làm bài ngay lập tức
          </p>
        </header>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-12 animate-slideUp delay-300">
          <button
            onClick={() => setShowCreateForm(true)}
            className="group flex items-center gap-3 px-8 py-3 bg-gradient-to-r from-purple-500 to-pink-600 text-white rounded-2xl hover:from-purple-600 hover:to-pink-700 shadow-lg hover:shadow-xl transition-all duration-300 hover-lift"
          >
            <Brain className="w-5 h-5 group-hover:scale-110 transition-transform" />
            Tạo Quiz Mới
            <span className="bg-[var(--bg-card)]/20 px-2 py-1 rounded-lg text-xs font-medium">SMART</span>
          </button>
          <button
            onClick={() => {
              setShowFlashcardModal(true);
              fetchFlashcardSets();
            }}
            className="group flex items-center gap-3 px-8 py-3 bg-gradient-to-r from-green-500 to-teal-600 text-white rounded-2xl hover:from-green-600 hover:to-teal-700 shadow-lg hover:shadow-xl transition-all duration-300 hover-lift"
          >
            <BookOpen className="w-5 h-5 group-hover:scale-110 transition-transform" />
            Từ Flashcard
            <span className="bg-[var(--bg-card)]/20 px-2 py-1 rounded-lg text-xs font-medium">📚</span>
          </button>
          <button
            onClick={() => navigate('/hoc-tu-vung')}
            className="group flex items-center gap-3 px-6 py-3 bg-[var(--bg-card)]/80 backdrop-blur-sm border border-[var(--border-color)] rounded-2xl text-[var(--text-primary)] hover:bg-[var(--bg-card)] hover:border-[var(--color-primary-300)] hover:shadow-lg transition-all duration-300 hover-lift"
          >
            <BookOpen className="w-5 h-5 group-hover:scale-110 transition-transform" />
            Phân tích văn bản
          </button>
        </div>

        {/* Quiz List */}
        <div className="animate-slideUp delay-500">
          <div className="flex items-center justify-between mb-8">
            <h2 className="text-2xl font-bold text-[var(--text-primary)] flex items-center gap-2">
              <ListChecks className="w-6 h-6 text-blue-600" />
              Danh sách Quiz ({quizzes.length})
            </h2>
            <button
              onClick={fetchQuizzes}
              className="flex items-center gap-2 px-4 py-2 bg-[var(--color-primary-100)] text-[var(--color-primary-900)] rounded-xl hover:bg-[var(--color-primary-200)] transition-colors"
            >
              <RefreshCw className="w-4 h-4" />
              Làm mới
            </button>
          </div>

          {quizzes.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {quizzes.map((quiz) => (
                <div key={quiz._id} className="group bg-[var(--bg-card)]/80 backdrop-blur-sm rounded-2xl p-6 shadow-lg hover:shadow-xl transition-all duration-300 border border-white/20 hover-lift">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex-1">
                      <h3 className="font-bold text-lg text-[var(--text-primary)] group-hover:text-blue-600 transition-colors line-clamp-2 mb-2">
                        {quiz.title}
                      </h3>
                      {quiz.description && (
                        <p className="text-[var(--text-secondary)] text-sm line-clamp-2 mb-3">
                          {quiz.description}
                        </p>
                      )}
                    </div>
                    <div className="flex flex-col gap-2 ml-4">
                      <span className={`px-2 py-1 rounded-lg text-xs font-medium border ${getDifficultyColor(quiz.difficulty)}`}>
                        {quiz.difficulty === 'easy' ? 'Dễ' : quiz.difficulty === 'medium' ? 'Trung bình' : 'Khó'}
                      </span>
                      <span className={`px-2 py-1 rounded-lg text-xs font-medium border ${getStatusColor(quiz.status)}`}>
                        {quiz.status === 'active' ? 'Hoạt động' :
                         quiz.status === 'completed' ? 'Hoàn thành' : 'Nháp'}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 text-sm text-[var(--text-secondary)] mb-4">
                    <div className="flex items-center gap-1">
                      <Target className="w-4 h-4" />
                      {quiz.questionCount} câu
                    </div>
                    <div className="flex items-center gap-1">
                      <Clock className="w-4 h-4" />
                      {new Date(quiz.createdAt).toLocaleDateString('vi-VN')}
                    </div>
                  </div>

                  {/* Progress bar */}
                  {typeof quiz.progress === 'number' && (
                    <div className="mb-4">
                      <div className="flex items-center justify-between mb-1 text-xs text-[var(--text-secondary)]">
                        <span>Tiến trình</span>
                        <span>{quiz.progress}%</span>
                      </div>
                      <div className="w-full h-2 bg-[var(--bg-surface)] rounded-full overflow-hidden">
                        <div className="h-2 bg-gradient-to-r from-blue-500 to-purple-600" style={{ width: `${quiz.progress}%` }} />
                      </div>
                    </div>
                  )}

                  {quiz.score !== undefined && (
                    <div className="mb-4 p-3 bg-gradient-to-r from-green-50 to-blue-50 rounded-xl border border-green-200">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium text-[var(--text-secondary)]">Điểm cao nhất:</span>
                        <div className="flex items-center gap-2">
                          <Award className="w-4 h-4 text-yellow-500" />
                          <span className="font-bold text-green-600">{quiz.percentage ?? quiz.score}%</span>
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => startQuiz(quiz._id)}
                      className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-gradient-to-r from-blue-500 to-purple-600 text-white rounded-xl hover:from-blue-600 hover:to-purple-700 shadow-lg hover:shadow-xl transition-all duration-300 group-hover:scale-105"
                    >
                      <Play className="w-5 h-5" />
                      Làm bài
                      <ChevronRight className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => deleteQuiz(quiz._id)}
                      className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-red-50 text-red-600 border border-red-200 rounded-xl hover:bg-red-100 transition-colors"
                    >
                      Xóa
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-16">
              <div className="w-20 h-20 bg-[var(--bg-surface)] rounded-full flex items-center justify-center mx-auto mb-6">
                <Trophy className="w-10 h-10 text-[var(--text-tertiary)]" />
              </div>
              <h3 className="text-xl font-bold text-[var(--text-primary)] mb-2">Chưa có quiz nào</h3>
              <p className="text-[var(--text-secondary)] mb-6">Hãy tạo quiz đầu tiên của bạn!</p>
              <button
                onClick={() => setShowCreateForm(true)}
                className="btn bg-gradient-to-r from-purple-500 to-pink-600 text-white"
              >
                Tạo Quiz Mới
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Create Quiz Modal */}
      {showCreateForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-[var(--bg-card)] rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto animate-scaleIn">
            <div className="flex items-center justify-between p-6 border-b border-[var(--border-color)]">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500 to-pink-600 flex items-center justify-center">
                  <Brain className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-[var(--text-primary)]">Tạo Quiz Mới</h3>
                  <p className="text-[var(--text-secondary)] text-sm">Thêm từng câu một với tạo đáp án sai thông minh</p>
                </div>
              </div>
              <button 
                onClick={() => {
                  setShowCreateForm(false);
                  setQuizDraft({ title: '', difficulty: 'medium', questions: [] });
                }}
                className="w-8 h-8 bg-[var(--bg-surface)] hover:bg-[var(--bg-card)] rounded-full flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              {/* Quiz Info */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-[var(--text-secondary)] mb-2">
                    Tên Quiz <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={quizDraft.title}
                    onChange={(e) => setQuizDraft({...quizDraft, title: e.target.value})}
                    placeholder="Ví dụ: Quiz từ vựng cơ bản"
                    className="w-full px-4 py-3 border border-[var(--border-color)] rounded-xl focus:ring-2 focus:ring-[var(--color-primary-400)] focus:border-transparent bg-[var(--bg-card)] text-[var(--text-primary)] placeholder-[var(--text-tertiary)]"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-[var(--text-secondary)] mb-2">Độ khó</label>
                  <select
                    value={quizDraft.difficulty}
                    onChange={(e) => setQuizDraft({...quizDraft, difficulty: e.target.value as 'easy' | 'medium' | 'hard'})}
                    className="w-full px-4 py-3 border border-[var(--border-color)] rounded-xl focus:ring-2 focus:ring-[var(--color-primary-400)] focus:border-transparent bg-[var(--bg-card)] text-[var(--text-primary)]"
                  >
                    <option value="easy">Dễ</option>
                    <option value="medium">Trung bình</option>
                    <option value="hard">Khó</option>
                  </select>
                </div>
              </div>

              {/* Questions List */}
              <div>
                <div className="flex items-center justify-between mb-4">
                  <h4 className="text-lg font-semibold text-[var(--text-primary)]">
                    Câu hỏi ({quizDraft.questions.length})
                  </h4>
                  <button
                    onClick={() => setShowQuestionForm(true)}
                    className="flex items-center gap-2 px-4 py-2 bg-green-500 text-white rounded-xl hover:bg-green-600 transition-colors"
                  >
                    <Plus className="w-4 h-4" />
                    Thêm câu hỏi
                  </button>
                </div>

                {quizDraft.questions.length > 0 ? (
                  <div className="space-y-3">
                    {quizDraft.questions.map((question, index) => (
                      <div key={question.id} className="bg-[var(--bg-surface)] rounded-xl p-4 border border-[var(--border-color)]">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-3 mb-2">
                              <span className="bg-[var(--color-primary-100)] text-[var(--color-primary-900)] px-2 py-1 rounded-lg text-sm font-medium">
                                Câu {index + 1}
                              </span>
                              <span className={`px-2 py-1 rounded-lg text-xs font-medium ${getDifficultyColor(question.difficulty)}`}>
                                {question.difficulty === 'easy' ? 'Dễ' : question.difficulty === 'medium' ? 'Trung bình' : 'Khó'}
                              </span>
                            </div>
                            <div className="flex items-center gap-3 mb-2">
                              <h5 className="font-bold text-lg text-[var(--text-primary)]">{question.word}</h5>
                              {question.pronunciation && (
                                <button
                                  onClick={() => speakWord(question.word)}
                                  className="text-blue-500 hover:text-blue-600 transition-colors"
                                  title="Phát âm"
                                >
                                  <Volume2 className="w-4 h-4" />
                                </button>
                              )}
                            </div>
                            <p className="text-[var(--text-secondary)] mb-2">
                              <strong>Đáp án đúng:</strong> {question.correctAnswer}
                            </p>
                            {question.wrongAnswers.length > 0 && (
                              <div>
                                <strong className="text-[var(--text-secondary)]">Đáp án sai:</strong>
                                <div className="flex flex-wrap gap-2 mt-1">
                                  {question.wrongAnswers.map((wrong, idx) => (
                                    <span key={idx} className="bg-red-100 text-red-700 px-2 py-1 rounded-lg text-sm">
                                      {wrong}
                                    </span>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                          <button
                            onClick={() => removeQuestion(question.id)}
                            className="text-red-500 hover:text-red-600 transition-colors p-1"
                            title="Xóa câu hỏi"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 text-[var(--text-secondary)]">
                    <Brain className="w-12 h-12 mx-auto mb-3 text-[var(--text-tertiary)]" />
                    <p>Chưa có câu hỏi nào. Hãy thêm câu hỏi đầu tiên!</p>
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 p-6 border-t border-[var(--border-color)]">
              <button
                onClick={() => {
                  setShowCreateForm(false);
                  setQuizDraft({ title: '', difficulty: 'medium', questions: [] });
                }}
                className="px-6 py-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
              >
                Hủy
              </button>
              <button
                onClick={createQuizFromDraft}
                disabled={creatingQuiz || !quizDraft.title.trim() || quizDraft.questions.length === 0}
                className="flex items-center gap-2 px-6 py-2 bg-gradient-to-r from-purple-500 to-pink-600 text-white rounded-xl hover:from-purple-600 hover:to-pink-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300"
              >
                {creatingQuiz ? (
                  <>
                    <Loader className="w-4 h-4 animate-spin" />
                    Đang tạo...
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    Tạo Quiz ({quizDraft.questions.length} câu)
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Question Modal */}
      {showQuestionForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-[var(--bg-card)] rounded-2xl shadow-2xl max-w-lg w-full animate-scaleIn">
            <div className="flex items-center justify-between p-6 border-b border-[var(--border-color)]">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-green-500 to-teal-600 flex items-center justify-center">
                  <Wand2 className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-[var(--text-primary)]">Thêm Câu Hỏi</h3>
                  <p className="text-[var(--text-secondary)] text-sm">Sẽ tạo 3 đáp án sai từ đáp án đúng</p>
                </div>
              </div>
              <button 
                onClick={() => {
                  setShowQuestionForm(false);
                  setCurrentQuestion({ word: '', correctAnswer: '', difficulty: 'medium' });
                }}
                className="w-8 h-8 bg-[var(--bg-surface)] hover:bg-[var(--bg-card)] rounded-full flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-[var(--text-secondary)] mb-2">
                  Từ vựng (Tiếng Anh) <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={currentQuestion.word}
                  onChange={(e) => setCurrentQuestion({...currentQuestion, word: e.target.value})}
                  placeholder="Ví dụ: Apple"
                  className="w-full px-4 py-3 border border-[var(--border-color)] rounded-xl focus:ring-2 focus:ring-green-500 focus:border-transparent bg-[var(--bg-card)] text-[var(--text-primary)] placeholder-[var(--text-tertiary)]"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-[var(--text-secondary)] mb-2">
                  Đáp án đúng (Tiếng Việt/Anh) <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={currentQuestion.correctAnswer}
                  onChange={(e) => setCurrentQuestion({...currentQuestion, correctAnswer: e.target.value})}
                  placeholder="Ví dụ: Quả táo"
                  className="w-full px-4 py-3 border border-[var(--border-color)] rounded-xl focus:ring-2 focus:ring-green-500 focus:border-transparent bg-[var(--bg-card)] text-[var(--text-primary)] placeholder-[var(--text-tertiary)]"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-[var(--text-secondary)] mb-2">Độ khó</label>
                <select
                  value={currentQuestion.difficulty}
                  onChange={(e) => setCurrentQuestion({...currentQuestion, difficulty: e.target.value as 'easy' | 'medium' | 'hard'})}
                  className="w-full px-4 py-3 border border-[var(--border-color)] rounded-xl focus:ring-2 focus:ring-green-500 focus:border-transparent bg-[var(--bg-card)] text-[var(--text-primary)]"
                >
                  <option value="easy">Dễ</option>
                  <option value="medium">Trung bình</option>
                  <option value="hard">Khó</option>
                </select>
              </div>

              <div className="bg-blue-50 p-4 rounded-xl border border-blue-200">
                <div className="flex items-start gap-3">
                  <Sparkles className="w-5 h-5 text-blue-600 mt-0.5" />
                  <div>
                    <h4 className="font-medium text-blue-900 mb-1">Hệ thống sẽ làm gì?</h4>
                    <p className="text-blue-700 text-sm">
                      Dựa trên từ "{currentQuestion.word}" và đáp án "{currentQuestion.correctAnswer}", 
                      hệ thống sẽ tạo 3 đáp án sai hợp lý và thêm phát âm cho từ vựng.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 p-6 border-t border-[var(--border-color)]">
              <button
                onClick={() => {
                  setShowQuestionForm(false);
                  setCurrentQuestion({ word: '', correctAnswer: '', difficulty: 'medium' });
                }}
                className="px-6 py-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
              >
                Hủy
              </button>
              <button
                onClick={generateWrongAnswers}
                disabled={generatingAnswers || !currentQuestion.word.trim() || !currentQuestion.correctAnswer.trim()}
                className="flex items-center gap-2 px-6 py-2 bg-gradient-to-r from-green-500 to-teal-600 text-white rounded-xl hover:from-green-600 hover:to-teal-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300"
              >
                {generatingAnswers ? (
                  <>
                    <Loader className="w-4 h-4 animate-spin" />
                    Đang tạo...
                  </>
                ) : (
                  <>
                    <Wand2 className="w-4 h-4" />
                    Tạo đáp án thông minh
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Flashcard Selection Modal */}
      {showFlashcardModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-[var(--bg-card)] rounded-3xl shadow-2xl max-w-4xl w-full max-h-[80vh] overflow-hidden">
            <div className="p-6 border-b border-gray-200">
              <div className="flex items-center justify-between">
                <h2 className="text-2xl font-bold text-[var(--text-primary)] flex items-center gap-3">
                  <BookOpen className="w-8 h-8 text-green-500" />
                  Chọn bộ flashcard để tạo quiz
                </h2>
                <button
                  onClick={() => setShowFlashcardModal(false)}
                  className="p-2 hover:bg-[var(--bg-surface)] rounded-xl transition-colors"
                >
                  <X className="w-6 h-6 text-[var(--text-secondary)]" />
                </button>
              </div>
            </div>
            
            <div className="p-6 max-h-[60vh] overflow-y-auto">
              {loadingFlashcards ? (
                <div className="flex items-center justify-center py-12">
                  <Loader className="w-8 h-8 animate-spin text-green-500" />
                  <span className="ml-3 text-[var(--text-secondary)]">Đang tải danh sách flashcard...</span>
                </div>
              ) : flashcardSets.length === 0 ? (
                <div className="text-center py-12">
                  <BookOpen className="w-16 h-16 text-[var(--text-tertiary)] mx-auto mb-4" />
                  <h3 className="text-xl font-semibold text-[var(--text-secondary)] mb-2">Chưa có bộ flashcard nào</h3>
                  <p className="text-[var(--text-secondary)] mb-6">Hãy tạo bộ flashcard trước để có thể tạo quiz</p>
                  <button
                    onClick={() => {
                      setShowFlashcardModal(false);
                      navigate('/flashcards');
                    }}
                    className="px-6 py-3 bg-green-500 text-white rounded-xl hover:bg-green-600 transition-colors"
                  >
                    Tạo flashcard
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {flashcardSets.map((set) => (
                    <div
                      key={set._id}
                      className="group bg-gradient-to-br from-green-50 to-teal-50 rounded-2xl border border-green-200 p-6 hover:shadow-lg transition-all duration-300 hover-lift"
                    >
                      <div className="flex items-start justify-between mb-4">
                        <div className="w-12 h-12 bg-gradient-to-br from-green-500 to-teal-500 rounded-2xl flex items-center justify-center">
                          <BookOpen className="w-6 h-6 text-white" />
                        </div>
                        <span className="text-xs text-[var(--text-tertiary)] bg-[var(--bg-card)] px-2 py-1 rounded-full">
                          {new Date(set.createdAt).toLocaleDateString('vi-VN')}
                        </span>
                      </div>
                      
                      <h3 className="text-lg font-bold text-[var(--text-primary)] mb-2 group-hover:text-green-600 transition-colors">
                        {set.name}
                      </h3>
                      
                      <div className="flex items-center gap-2 mb-4">
                        <div className="flex items-center gap-1 text-sm text-[var(--text-secondary)]">
                          <span className="text-green-500">📊</span>
                          <span className="font-semibold">{set.cards?.length || 0}</span>
                          <span>thẻ</span>
                        </div>
                      </div>
                      
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          onClick={() => createQuizFromFlashcard(set)}
                          className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-gradient-to-r from-green-500 to-teal-500 text-white font-bold rounded-xl hover:from-green-600 hover:to-teal-600 shadow-lg hover:shadow-xl transition-all duration-300 hover-lift"
                        >
                          <Trophy className="w-5 h-5" />
                          Tạo Quiz
                        </button>
                        <button
                          onClick={() => deleteFlashcardSet(set._id)}
                          className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-red-50 text-red-600 font-bold border border-red-200 rounded-xl hover:bg-red-100 transition-all"
                        >
                          Xóa bộ
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Confirm Dialog */}
      {confirmDialog.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40" onClick={closeConfirm}></div>
          <div className="relative bg-[var(--bg-card)] rounded-2xl shadow-2xl w-full max-w-md p-6">
            <h3 className="text-lg font-bold text-[var(--text-primary)] mb-3">Xác nhận</h3>
            <p className="text-gray-700 mb-6">{confirmDialog.message}</p>
            <div className="flex items-center justify-end gap-3">
              <button onClick={closeConfirm} className="px-4 py-2 rounded-lg border border-gray-200 hover:bg-gray-50">Hủy</button>
              <button onClick={() => { confirmDialog.onConfirm?.(); }} className="px-4 py-2 rounded-lg bg-red-600 text-white hover:bg-red-700">Xác nhận</button>
            </div>
          </div>
        </div>
      )}

      {/* Create-from-Flashcard Modal */}
      {createFromSetOpen && selectedSet && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40" onClick={() => setCreateFromSetOpen(false)}></div>
          <div className="relative bg-[var(--bg-card)] rounded-2xl shadow-2xl w-full max-w-md p-6">
            <h3 className="text-lg font-bold text-[var(--text-primary)] mb-4">Tạo quiz từ bộ "{selectedSet.name}"</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Tên quiz</label>
                <input
                  value={createForm.title}
                  onChange={(e) => setCreateForm({ ...createForm, title: e.target.value })}
                  className="w-full px-3 py-2 border rounded-lg"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium mb-1">Độ khó</label>
                  <select
                    aria-label="Độ khó"
                    value={createForm.difficulty}
                    onChange={(e) => setCreateForm({ ...createForm, difficulty: e.target.value as 'easy'|'medium'|'hard' })}
                    className="w-full px-3 py-2 border rounded-lg"
                  >
                    <option value="easy">Dễ</option>
                    <option value="medium">Trung bình</option>
                    <option value="hard">Khó</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Số câu hỏi</label>
                  <input
                    type="number"
                    min={5}
                    max={50}
                    value={createForm.count}
                    onChange={(e) => setCreateForm({ ...createForm, count: parseInt(e.target.value || '10') })}
                    className="w-full px-3 py-2 border rounded-lg"
                  />
                </div>
              </div>
            </div>
            <div className="flex items-center justify-end gap-3 mt-6">
              <button onClick={() => setCreateFromSetOpen(false)} className="px-4 py-2 rounded-lg border border-gray-200 hover:bg-gray-50">Hủy</button>
              <button onClick={submitCreateFromSet} className="px-4 py-2 rounded-lg bg-green-600 text-white hover:bg-green-700">Tạo Quiz</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default QuizNewModern;