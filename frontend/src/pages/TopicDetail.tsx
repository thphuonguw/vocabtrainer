import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import api from '../services/api';
import { useToast } from '../hooks/useToast';
import ToastContainer from '../components/ToastContainer';
import { useNotebook } from '../contexts/NotebookContext';

interface Meaning {
  partOfSpeech: string;
  definition: string;
  example?: string;
  vi: {
    definition: string;
    example?: string;
  };
}

interface Vocabulary {
  _id: string;
  word: string;
  phonetic?: string;
  audioUrl?: string;
  meanings: Meaning[];
  synonyms: string[];
  antonyms: string[];
  level: string;
  difficulty: string;
  source: string;
  tags?: string[];
}

interface Topic {
  _id: string;
  name: string;
  nameVi: string;
  description?: string;
  descriptionVi?: string;
  icon: string;
  color: string;
  level: string;
  difficulty: string;
  vocabularyCount: number;
}

interface UserProgress {
  completionPercentage: number;
  completionStatus: 'not_started' | 'in_progress' | 'completed';
  masteredCount: number;
  reviewCount: number;
  learningCount: number;
  lastAccess: string;
  vocabularyProgress: Record<string, {
    status: 'learning' | 'review' | 'mastered';
    lastReviewed: string;
    correctAttempts: number;
    totalAttempts: number;
  }>;
}

interface VocabularyResponse {
  success: boolean;
  data: {
    topic: Topic;
    vocabulary: Vocabulary[];
    userProgress: UserProgress | null;
    pagination: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
    };
  };
}

const TopicDetail: React.FC = () => {
  const { topicId } = useParams<{ topicId: string }>();
  const navigate = useNavigate();
  const { toasts, success, error, removeToast } = useToast();
  const audioRef = useRef<HTMLAudioElement>(null);

  const [topic, setTopic] = useState<Topic | null>(null);
  const [vocabularies, setVocabularies] = useState<Vocabulary[]>([]);
  const [userProgress, setUserProgress] = useState<UserProgress | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [showMeaning, setShowMeaning] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isTranslating, setIsTranslating] = useState(false);
  const { save } = useNotebook();

  // Utils: làm sạch chuỗi sinh từ AI/Dich có chứa SEPARATOR hoặc khoảng trắng thừa
  const cleanText = (text?: string) => {
    if (!text) return '';
    const SEP = '|||SEPARATOR|||';
    const withoutSep = text.includes(SEP) ? text.split(SEP).map(t => t.trim()).filter(Boolean).join(' ') : text;
    return withoutSep.replace(/\s+/g, ' ').trim();
  };

  // Loại trùng lặp trong danh sách từ
  const uniqueList = (items: string[] = []) => Array.from(new Set(items.filter(Boolean)));

  const fetchTopicData = useCallback(async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      
      if (!token) {
        error('Vui lòng đăng nhập để truy cập tính năng này');
        navigate('/login');
        return;
      }

      const response = await api.get<VocabularyResponse>(`/topics/${topicId}/vocabulary`, {
        params: {
          limit: 100,
          page: 1
        }
      });

      if (response.data.success) {
        setTopic(response.data.data.topic);
        setVocabularies(response.data.data.vocabulary);
        setUserProgress(response.data.data.userProgress);
        
        if (response.data.data.vocabulary.length === 0) {
          error('Chủ đề này chưa có từ vựng nào');
        }
      } else {
        error('Không thể tải dữ liệu chủ đề');
      }
    } catch (err: unknown) {
      console.error('Error fetching topic data:', err);
      const status = (typeof err === 'object' && err !== null && 'response' in err) ? (err as { response?: { status?: number } }).response?.status : undefined;
      if (status === 401) {
        error('Phiên đăng nhập đã hết hạn');
        navigate('/login');
      } else if (status === 404) {
        error('Không tìm thấy chủ đề');
        navigate('/hoc-theo-chu-de');
      } else {
        error('Có lỗi xảy ra khi tải dữ liệu');
      }
    } finally {
      setLoading(false);
    }
  }, [topicId, navigate, error]);

  useEffect(() => {
    if (topicId) {
      fetchTopicData();
    }
  }, [topicId, fetchTopicData]);

  const translateCurrentMeaning = async () => {
    try {
      const vocab = vocabularies[currentIndex];
      if (!vocab) return;
      const first = vocab.meanings[0];
      if (!first || (first.vi && first.vi.definition)) {
        return;
      }
      setIsTranslating(true);
      const res = await api.post('/translate/argos', {
        text: first.definition,
        from: 'en',
        to: 'vi'
      });
      const translated = res.data?.data?.translatedText as string | undefined;
      if (translated) {
        const updated = [...vocabularies];
        updated[currentIndex] = {
          ...vocab,
          meanings: [
            {
              ...first,
              vi: {
                definition: translated,
                example: first.example ? translated : first.vi?.example
              }
            },
            ...vocab.meanings.slice(1)
          ]
        };
        setVocabularies(updated);
        success('Đã dịch nghĩa bằng Argos');
      } else {
        error('Không dịch được nghĩa');
      }
    } catch (e) {
      console.error(e);
      error('Không thể gọi dịch');
    } finally {
      setIsTranslating(false);
    }
  };

  const playAudio = async (audioUrl: string) => {
    if (!audioUrl || !audioRef.current) return;

    try {
      setIsPlaying(true);
      audioRef.current.src = audioUrl;
      await audioRef.current.play();
    } catch (err) {
      console.error('Error playing audio:', err);
      error('Không thể phát âm thanh');
    } finally {
      setIsPlaying(false);
    }
  };

  const nextCard = () => {
    setCurrentIndex((prev) => (prev + 1) % vocabularies.length);
    setShowMeaning(false);
  };

  const prevCard = () => {
    setCurrentIndex((prev) => (prev - 1 + vocabularies.length) % vocabularies.length);
    setShowMeaning(false);
  };

  const markAsKnown = () => {
    const vocab = vocabularies[currentIndex];
    if (vocab) {
      updateVocabularyProgress(vocab.word, 'mastered', true);
      nextCard();
    }
  };

  const markAsReview = () => {
    const vocab = vocabularies[currentIndex];
    if (vocab) {
      updateVocabularyProgress(vocab.word, 'review', false);
      nextCard();
    }
  };

  const saveCurrentToNotebook = async () => {
    const vocab = vocabularies[currentIndex];
    if (!vocab) return;
    await save({
      word: vocab.word,
      phonetic: vocab.phonetic,
      audioUrl: vocab.audioUrl,
      meanings: vocab.meanings,
      source: 'topic'
    });
    success('Đã lưu vào sổ tay');
  };

  const updateVocabularyProgress = async (word: string, status: 'learning' | 'review' | 'mastered', isCorrect?: boolean) => {
    try {
      const response = await api.post('/topics/progress/update', {
        topicId,
        word,
        status,
        isCorrect,
        studyTimeSeconds: 30
      });

      if (response.data.success) {
        setUserProgress(prev => {
          if (!prev) return prev;
          return {
            ...prev,
            ...response.data.data.progress,
            vocabularyProgress: {
              ...prev.vocabularyProgress,
              [word]: {
                status,
                lastReviewed: new Date().toISOString(),
                correctAttempts: prev.vocabularyProgress[word]?.correctAttempts || 0,
                totalAttempts: (prev.vocabularyProgress[word]?.totalAttempts || 0) + 1
              }
            }
          };
        });

        success(`Đã cập nhật trạng thái "${word}" thành ${status === 'mastered' ? 'đã nhớ' : status === 'review' ? 'ôn tập' : 'đang học'}`);
      }
    } catch (err: unknown) {
      console.error('Error updating progress:', err);
      error('Không thể cập nhật tiến độ');
    }
  };

  const getWordStatus = (word: string) => {
    return userProgress?.vocabularyProgress[word]?.status || 'learning';
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'mastered': return 'bg-green-100 text-green-800';
      case 'review': return 'bg-yellow-100 text-yellow-800';
      case 'learning': return 'bg-blue-100 text-blue-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'mastered': return 'Đã nhớ';
      case 'review': return 'Ôn tập';
      case 'learning': return 'Đang học';
      default: return 'Chưa học';
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <p className="text-gray-600 text-lg">Đang tải từ vựng...</p>
        </div>
      </div>
    );
  }

  if (!topic || vocabularies.length === 0) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 flex items-center justify-center">
        <div className="text-center">
          <div className="text-6xl mb-4">😔</div>
          <h2 className="text-2xl font-bold text-[var(--text-primary)] mb-4">Không có dữ liệu</h2>
          <p className="text-gray-600 mb-6">Chủ đề này chưa có từ vựng hoặc không tồn tại</p>
          <Link 
            to="/hoc-theo-chu-de" 
            className="bg-blue-500 text-white px-6 py-3 rounded-lg hover:bg-blue-600 transition-colors"
          >
            Quay lại danh sách chủ đề
          </Link>
        </div>
      </div>
    );
  }

  const currentVocabulary = vocabularies[currentIndex];
  const currentMeaning = currentVocabulary.meanings[0];
  const needTranslate = !currentMeaning?.vi?.definition;

  return (
    <div className="min-h-screen bg-gradient-to-br from-[var(--color-primary-50)] via-[var(--bg-body)] to-[var(--color-primary-100)]">
      <ToastContainer toasts={toasts} onRemove={removeToast} />
      <audio ref={audioRef} onEnded={() => setIsPlaying(false)} />

      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center">
            <Link 
              to="/hoc-theo-chu-de"
              className="mr-4 p-2 bg-[var(--bg-card)] rounded-full shadow-md hover:shadow-lg transition-shadow"
            >
              <svg className="w-6 h-6 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </Link>
            
            <div className="flex items-center">
              <div 
                className="w-12 h-12 rounded-xl flex items-center justify-center text-2xl mr-4"
                style={{ backgroundColor: topic.color + '20' }}
              >
                {topic.icon}
              </div>
              <div>
                <h1 className="text-2xl font-bold text-[var(--text-primary)]">{topic.nameVi}</h1>
                <p className="text-gray-600">{topic.name}</p>
              </div>
            </div>
          </div>

          {/* Progress Summary */}
          {userProgress && (
            <div className="bg-[var(--bg-card)] rounded-xl p-4 shadow-md">
              <div className="text-center">
                <div className="text-2xl font-bold text-blue-600 mb-1">
                  {userProgress.completionPercentage}%
                </div>
                <div className="text-sm text-gray-600">
                  {userProgress.masteredCount}/{topic.vocabularyCount} từ
                </div>
                <div className="w-24 h-2 bg-gray-200 rounded-full mt-2">
                  <div 
                    className="h-2 bg-blue-500 rounded-full transition-all duration-300"
                    style={{ width: `${userProgress.completionPercentage}%` }}
                  ></div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Flashcard Only */}
        <div className="max-w-3xl mx-auto">
          {/* Card Counter */}
          <div className="flex items-center justify-between mb-4">
            <span className="text-gray-600">
              Thẻ {currentIndex + 1}/{vocabularies.length}
            </span>
            <div className="flex items-center gap-2">
              {needTranslate && (
                <button
                  onClick={translateCurrentMeaning}
                  disabled={isTranslating}
                  className="px-3 py-1 text-sm rounded-lg bg-purple-600 text-white hover:bg-purple-700 disabled:opacity-50"
                >
                  {isTranslating ? 'Đang dịch...' : 'Dịch nghĩa'}
                </button>
              )}
            </div>
          </div>

          {/* Flashcard */}
          <div 
            className="bg-[var(--bg-card)] rounded-3xl shadow-2xl p-8 mb-8 cursor-pointer transform transition-all duration-300 hover:scale-[1.01] border border-gray-100"
            onClick={() => setShowMeaning(!showMeaning)}
            style={{ minHeight: '420px' }}
          >
            {!showMeaning ? (
              // Front
              <div className="h-full flex flex-col justify-center items-center text-center">
                <h2 className="text-5xl font-extrabold text-[var(--text-primary)] mb-4 tracking-tight">
                  {currentVocabulary.word}
                </h2>
                {currentVocabulary.phonetic && (
                  <div className="flex items-center justify-center mb-4">
                    <span className="text-lg text-gray-600 mr-3">/{currentVocabulary.phonetic}/</span>
                    {currentVocabulary.audioUrl && (
                      <button
                        onClick={(e) => { e.stopPropagation(); playAudio(currentVocabulary.audioUrl!); }}
                        disabled={isPlaying}
                        className="p-2 bg-blue-100 rounded-full hover:bg-blue-200 transition-colors disabled:opacity-50"
                        aria-label="Phát âm thanh"
                      >
                        <svg className="w-5 h-5 text-blue-600" fill="currentColor" viewBox="0 0 24 24">
                          <path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z"/>
                        </svg>
                      </button>
                    )}
                  </div>
                )}
                <div className="flex flex-wrap items-center gap-2 mt-2">
                  <span className={`inline-block px-3 py-1 rounded-full text-sm font-semibold ${getStatusColor(getWordStatus(currentVocabulary.word))}`}>{getStatusText(getWordStatus(currentVocabulary.word))}</span>
                  {currentVocabulary.level && (
                    <span className="inline-block px-2 py-0.5 rounded-full text-xs font-semibold bg-indigo-100 text-indigo-800">{currentVocabulary.level}</span>
                  )}
                  {currentVocabulary.difficulty && (
                    <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-semibold ${currentVocabulary.difficulty==='advanced'?'bg-red-100 text-red-700':currentVocabulary.difficulty==='intermediate'?'bg-amber-100 text-amber-700':'bg-emerald-100 text-emerald-700'}`}>{currentVocabulary.difficulty}</span>
                  )}
                </div>
                <p className="mt-8 text-gray-500">👆 Nhấn để xem nghĩa</p>
              </div>
            ) : (
              // Back
              <div className="h-full">
                <div className="text-center mb-6">
                  <h2 className="text-3xl font-bold text-[var(--text-primary)] mb-2">{currentVocabulary.word}</h2>
                  {currentVocabulary.phonetic && (
                    <p className="text-gray-600">/{currentVocabulary.phonetic}/</p>
                  )}
                </div>

                {currentVocabulary.meanings && currentVocabulary.meanings.length > 0 && (
                  <div className="space-y-4 mb-6">
                    {currentVocabulary.meanings.slice(0,3).map((m, idx) => (
                      <div key={idx} className="border-l-4 border-blue-500 pl-4">
                        <div className="flex items-center mb-2">
                          <span className="bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded-full font-semibold mr-2">
                            {m.partOfSpeech}
                          </span>
                          {idx===0 && needTranslate && (
                            <span className="text-xs text-purple-700">(chưa có bản dịch – nhấn Dịch nghĩa)</span>
                          )}
                        </div>
                        <p className="text-[var(--text-primary)] mb-1">{cleanText(m.definition)}</p>
                        <p className="text-gray-600 text-sm mb-2">{cleanText(m.vi?.definition)}</p>
                        {m.example && (
                          <div className="bg-gray-50 p-3 rounded-lg">
                            <p className="text-gray-800 italic mb-1">"{cleanText(m.example)}"</p>
                            {cleanText(m.vi?.example) && (
                              <p className="text-gray-600 text-sm">"{cleanText(m.vi?.example)}"</p>
                            )}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {/* Synonyms & Antonyms & Tags */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                  {uniqueList(currentVocabulary.synonyms).length > 0 && (
                    <div>
                      <h4 className="text-sm font-semibold text-gray-700 mb-2">Từ đồng nghĩa</h4>
                      <div className="flex flex-wrap gap-1">
                        {uniqueList(currentVocabulary.synonyms).slice(0, 10).map((synonym) => (
                          <span key={synonym} className="bg-green-100 text-green-800 text-xs px-2 py-1 rounded">
                            {synonym}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                  {uniqueList(currentVocabulary.antonyms).length > 0 && (
                    <div>
                      <h4 className="text-sm font-semibold text-gray-700 mb-2">Từ trái nghĩa</h4>
                      <div className="flex flex-wrap gap-1">
                        {uniqueList(currentVocabulary.antonyms).slice(0, 10).map((antonym) => (
                          <span key={antonym} className="bg-red-100 text-red-800 text-xs px-2 py-1 rounded">
                            {antonym}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                  {Array.isArray(currentVocabulary.tags) && currentVocabulary.tags.length > 0 && (
                    <div>
                      <h4 className="text-sm font-semibold text-gray-700 mb-2">Tags</h4>
                      <div className="flex flex-wrap gap-1">
                        {currentVocabulary.tags.slice(0, 10).map((t) => (
                          <span key={t} className="bg-gray-100 text-gray-700 text-xs px-2 py-1 rounded">{t}</span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Navigation & Actions */}
          <div className="flex justify-between items-center">
            <button
              onClick={prevCard}
              className="bg-[var(--bg-card)] border border-gray-200 hover:bg-gray-50 text-gray-700 px-4 py-2 rounded-xl transition-colors"
            >
              ← Trước
            </button>

            <div className="flex space-x-3">
              <button
                onClick={saveCurrentToNotebook}
                className="bg-gradient-to-r from-blue-600 to-purple-600 text-white px-5 py-2 rounded-xl font-semibold"
              >
                📒 Lưu sổ tay
              </button>
              <button
                onClick={markAsReview}
                className="bg-yellow-500 hover:bg-yellow-600 text-white px-5 py-2 rounded-xl font-semibold transition-colors"
              >
                🔄 Ôn lại
              </button>
              <button
                onClick={markAsKnown}
                className="bg-green-600 hover:bg-green-700 text-white px-5 py-2 rounded-xl font-semibold transition-colors"
              >
                ✅ Đã nhớ
              </button>
            </div>

            <button
              onClick={nextCard}
              className="bg-[var(--bg-card)] border border-gray-200 hover:bg-gray-50 text-gray-700 px-4 py-2 rounded-xl transition-colors"
            >
              Sau →
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TopicDetail;
