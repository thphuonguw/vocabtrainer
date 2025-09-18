import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';

interface WordInput {
  id: string;
  word: string;
  meaning: string;
  language: 'vi' | 'en';
}

const CreateQuiz: React.FC = () => {
  const navigate = useNavigate();
  const [words, setWords] = useState<WordInput[]>([
    { id: '1', word: '', meaning: '', language: 'en' }
  ]);
  const [quizSettings, setQuizSettings] = useState({
    type: 'multiple_choice' as 'multiple_choice' | 'fill_blank' | 'matching' | 'mixed',
    difficulty: 'medium' as 'easy' | 'medium' | 'hard',
    questionCount: 5
  });
  const [quizTitle, setQuizTitle] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const addWord = () => {
    const newWord: WordInput = {
      id: Date.now().toString(),
      word: '',
      meaning: '',
      language: 'en'
    };
    setWords([...words, newWord]);
  };

  const removeWord = (id: string) => {
    if (words.length > 1) {
      setWords(words.filter(word => word.id !== id));
    }
  };

  const updateWord = (id: string, field: keyof WordInput, value: string) => {
    setWords(words.map(word => 
      word.id === id ? { ...word, [field]: value } : word
    ));
  };

  const handleCreateQuiz = async () => {
    try {
      setLoading(true);
      setError(null);

      // Validate words
      const validWords = words.filter(word => word.word.trim() && word.meaning.trim());
      if (validWords.length === 0) {
        setError('Vui lòng nhập ít nhất một từ vựng');
        return;
      }

      // Format words for API
      const formattedWords = validWords.map(word => ({
        word: word.word.trim(),
        meaning: word.meaning.trim(),
        language: word.language
      }));

      const response = await api.post('/quiz/create-manual', {
        words: formattedWords,
        type: quizSettings.type,
        difficulty: quizSettings.difficulty,
        questionCount: Math.min(quizSettings.questionCount, validWords.length),
        title: quizTitle && quizTitle.trim() ? quizTitle.trim() : undefined
      });

      if (response.data.success) {
        // Navigate to quiz history view so user sees the list immediately
        navigate(`/quiz?view=history`);
      } else {
        setError(response.data.message || 'Có lỗi xảy ra khi tạo quiz');
      }
    } catch (error: any) {
      console.error('Error creating quiz:', error);
      setError(error.response?.data?.message || 'Có lỗi xảy ra khi tạo quiz');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-6">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-800 mb-4">
            Tạo Quiz Thủ Công
          </h1>
          <p className="text-lg text-gray-600">
            Nhập từ vựng và để hệ thống tạo câu hỏi quiz thông minh
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Word Input Section */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-xl shadow-lg p-6">
              {/* Quiz Title */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Tên Quiz
                </label>
                <input
                  type="text"
                  value={quizTitle}
                  onChange={(e) => setQuizTitle(e.target.value)}
                  placeholder="Nhập tên quiz..."
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-semibold text-gray-800">
                  Danh Sách Từ Vựng
                </h2>
                <button
                  onClick={addWord}
                  className="bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg transition-colors"
                >
                  + Thêm Từ
                </button>
              </div>

              <div className="space-y-4">
                {words.map((word, index) => (
                  <div key={word.id} className="border border-gray-200 rounded-lg p-4">
                    <div className="flex justify-between items-center mb-3">
                      <span className="text-sm font-medium text-gray-600">
                        Từ {index + 1}
                      </span>
                      {words.length > 1 && (
                        <button
                          onClick={() => removeWord(word.id)}
                          className="text-red-500 hover:text-red-700 text-sm"
                        >
                          Xóa
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Từ tiếng Anh
                        </label>
                        <input
                          type="text"
                          value={word.word}
                          onChange={(e) => updateWord(word.id, 'word', e.target.value)}
                          placeholder="Nhập từ tiếng Anh..."
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Nghĩa tiếng Việt
                        </label>
                        <input
                          type="text"
                          value={word.meaning}
                          onChange={(e) => updateWord(word.id, 'meaning', e.target.value)}
                          placeholder="Nhập nghĩa tiếng Việt..."
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Quiz Settings */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-xl shadow-lg p-6">
              <h2 className="text-2xl font-semibold text-gray-800 mb-6">
                Cài Đặt Quiz
              </h2>

              <div className="space-y-6">
                {/* Quiz Type */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-3">
                    Loại Câu Hỏi
                  </label>
                  <div className="space-y-2">
                    {[
                      { value: 'multiple_choice', label: 'Trắc nghiệm' },
                      { value: 'fill_blank', label: 'Điền từ' },
                      { value: 'matching', label: 'Nối từ' },
                      { value: 'mixed', label: 'Hỗn hợp' }
                    ].map((option) => (
                      <label key={option.value} className="flex items-center">
                        <input
                          type="radio"
                          name="type"
                          value={option.value}
                          checked={quizSettings.type === option.value}
                          onChange={(e) => setQuizSettings({
                            ...quizSettings,
                            type: e.target.value as any
                          })}
                          className="mr-3"
                        />
                        <span className="text-sm text-gray-700">{option.label}</span>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Difficulty */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-3">
                    Độ Khó
                  </label>
                  <div className="space-y-2">
                    {[
                      { value: 'easy', label: 'Dễ', color: 'text-green-600' },
                      { value: 'medium', label: 'Trung bình', color: 'text-yellow-600' },
                      { value: 'hard', label: 'Khó', color: 'text-red-600' }
                    ].map((option) => (
                      <label key={option.value} className="flex items-center">
                        <input
                          type="radio"
                          name="difficulty"
                          value={option.value}
                          checked={quizSettings.difficulty === option.value}
                          onChange={(e) => setQuizSettings({
                            ...quizSettings,
                            difficulty: e.target.value as any
                          })}
                          className="mr-3"
                        />
                        <span className={`text-sm ${option.color}`}>{option.label}</span>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Question Count */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-3">
                    Số Câu Hỏi
                  </label>
                  <input
                    type="number"
                    min="1"
                    max={words.length}
                    value={quizSettings.questionCount}
                    onChange={(e) => setQuizSettings({
                      ...quizSettings,
                      questionCount: parseInt(e.target.value) || 1
                    })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    Tối đa {words.length} câu
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Error Message */}
        {error && (
          <div className="mt-6 bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded-lg">
            {error}
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex justify-center gap-4 mt-8">
          <button
            onClick={() => navigate('/quiz')}
            className="px-6 py-3 bg-gray-500 hover:bg-gray-600 text-white rounded-lg transition-colors"
          >
            Hủy
          </button>
          <button
            onClick={handleCreateQuiz}
            disabled={loading}
            className="px-8 py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white rounded-lg transition-colors flex items-center"
          >
            {loading ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                Đang tạo...
              </>
            ) : (
              'Tạo Quiz'
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default CreateQuiz;

