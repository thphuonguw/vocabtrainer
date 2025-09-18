import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../services/api';
import { useToast } from '../hooks/useToast';
import ToastContainer from '../components/ToastContainer';

interface UserProgress {
  completionPercentage: number;
  completionStatus: 'not_started' | 'in_progress' | 'completed';
  masteredCount: number;
  lastAccess: string | null;
}

interface Topic {
  _id: string;
  name: string;
  nameVi: string;
  description?: string;
  descriptionVi?: string;
  icon: string;
  color: string;
  level: 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  vocabularyCount: number;
  userProgress?: UserProgress | null;
  tags: string[];
}

interface TopicsResponse {
  success: boolean;
  data: {
    topics: Topic[];
    total: number;
  };
}

const TopicLearning: React.FC = () => {
  const [topics, setTopics] = useState<Topic[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedLevel, setSelectedLevel] = useState<string>('all');
  const [selectedDifficulty, setSelectedDifficulty] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'name' | 'progress' | 'vocabularyCount'>('name');
  const { toasts, success, error, removeToast } = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    fetchTopics();
  }, []);

  const fetchTopics = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      
      if (!token) {
        error('Vui lòng đăng nhập để truy cập tính năng này');
        navigate('/login');
        return;
      }

      const response = await api.get<TopicsResponse>('/topics');
      
      if (response.data.success) {
        setTopics(response.data.data.topics);
        success(`Đã tải ${response.data.data.topics.length} chủ đề`);
      } else {
        error('Không thể tải danh sách chủ đề');
      }
    } catch (err: any) {
      console.error('Error fetching topics:', err);
      if (err.response?.status === 401) {
        error('Phiên đăng nhập đã hết hạn');
        navigate('/login');
      } else {
        error('Có lỗi xảy ra khi tải danh sách chủ đề');
      }
    } finally {
      setLoading(false);
    }
  };

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'beginner': return 'bg-green-100 text-green-800';
      case 'intermediate': return 'bg-yellow-100 text-yellow-800';
      case 'advanced': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getDifficultyText = (difficulty: string) => {
    switch (difficulty) {
      case 'beginner': return 'Cơ bản';
      case 'intermediate': return 'Trung bình';
      case 'advanced': return 'Nâng cao';
      default: return difficulty;
    }
  };

  const getProgressColor = (percentage: number) => {
    if (percentage === 0) return 'bg-gray-200';
    if (percentage < 30) return 'bg-red-200';
    if (percentage < 70) return 'bg-yellow-200';
    return 'bg-green-200';
  };

  const getProgressBarColor = (percentage: number) => {
    if (percentage === 0) return 'bg-gray-400';
    if (percentage < 30) return 'bg-red-500';
    if (percentage < 70) return 'bg-yellow-500';
    return 'bg-green-500';
  };

  const filteredAndSortedTopics = topics
    .filter(topic => {
      const matchesSearch = searchTerm === '' || 
        topic.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        topic.nameVi.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (topic.description && topic.description.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (topic.descriptionVi && topic.descriptionVi.toLowerCase().includes(searchTerm.toLowerCase()));
      
      const matchesLevel = selectedLevel === 'all' || topic.level === selectedLevel;
      const matchesDifficulty = selectedDifficulty === 'all' || topic.difficulty === selectedDifficulty;
      
      return matchesSearch && matchesLevel && matchesDifficulty;
    })
    .sort((a, b) => {
      switch (sortBy) {
        case 'progress':
          const aProgress = a.userProgress?.completionPercentage || 0;
          const bProgress = b.userProgress?.completionPercentage || 0;
          return bProgress - aProgress;
        case 'vocabularyCount':
          return b.vocabularyCount - a.vocabularyCount;
        default:
          return a.nameVi.localeCompare(b.nameVi);
      }
    });

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <p className="text-gray-600 text-lg">Đang tải chủ đề...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-[var(--color-primary-50)] via-[var(--bg-body)] to-[var(--color-primary-100)]">
      <ToastContainer toasts={toasts} onRemove={removeToast} />
      
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-[var(--text-primary)] mb-4">
            🎯 Học từ vựng theo chủ đề
          </h1>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            Khám phá và chinh phục từ vựng tiếng Anh qua các chủ đề thú vị. 
            Theo dõi tiến độ và nâng cao trình độ của bạn!
          </p>
        </div>

        {/* Filters */}
        <div className="bg-[var(--bg-card)] rounded-2xl shadow-lg p-6 mb-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Search */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                🔍 Tìm kiếm
              </label>
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Tìm chủ đề..."
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            {/* Level Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                📊 Trình độ
              </label>
              <select
                value={selectedLevel}
                onChange={(e) => setSelectedLevel(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="all">Tất cả</option>
                <option value="A1">A1 - Cơ bản</option>
                <option value="A2">A2 - Sơ cấp</option>
                <option value="B1">B1 - Trung cấp</option>
                <option value="B2">B2 - Trung cấp cao</option>
                <option value="C1">C1 - Nâng cao</option>
                <option value="C2">C2 - Thành thạo</option>
              </select>
            </div>

            {/* Difficulty Filter */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                ⚡ Độ khó
              </label>
              <select
                value={selectedDifficulty}
                onChange={(e) => setSelectedDifficulty(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="all">Tất cả</option>
                <option value="beginner">Cơ bản</option>
                <option value="intermediate">Trung bình</option>
                <option value="advanced">Nâng cao</option>
              </select>
            </div>

            {/* Sort By */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                🔄 Sắp xếp
              </label>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="name">Tên chủ đề</option>
                <option value="progress">Tiến độ</option>
                <option value="vocabularyCount">Số từ vựng</option>
              </select>
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-[var(--bg-card)] rounded-xl p-6 shadow-md">
            <div className="flex items-center">
              <div className="p-3 bg-blue-100 rounded-full mr-4">
                <span className="text-2xl">📚</span>
              </div>
              <div>
                <p className="text-sm text-gray-600">Tổng chủ đề</p>
                <p className="text-2xl font-bold text-[var(--text-primary)]">{topics.length}</p>
              </div>
            </div>
          </div>

          <div className="bg-[var(--bg-card)] rounded-xl p-6 shadow-md">
            <div className="flex items-center">
              <div className="p-3 bg-green-100 rounded-full mr-4">
                <span className="text-2xl">✅</span>
              </div>
              <div>
                <p className="text-sm text-gray-600">Đã hoàn thành</p>
                <p className="text-2xl font-bold text-[var(--text-primary)]">
                  {topics.filter(t => t.userProgress?.completionStatus === 'completed').length}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-[var(--bg-card)] rounded-xl p-6 shadow-md">
            <div className="flex items-center">
              <div className="p-3 bg-yellow-100 rounded-full mr-4">
                <span className="text-2xl">🔄</span>
              </div>
              <div>
                <p className="text-sm text-gray-600">Đang học</p>
                <p className="text-2xl font-bold text-[var(--text-primary)]">
                  {topics.filter(t => t.userProgress?.completionStatus === 'in_progress').length}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Topics Grid */}
        {filteredAndSortedTopics.length === 0 ? (
          <div className="text-center py-12">
            <div className="text-6xl mb-4">😔</div>
            <h3 className="text-xl font-semibold text-[var(--text-primary)] mb-2">
              Không tìm thấy chủ đề nào
            </h3>
            <p className="text-gray-600">
              Hãy thử thay đổi bộ lọc hoặc từ khóa tìm kiếm
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {filteredAndSortedTopics.map((topic, index) => (
              <Link
                key={topic._id}
                to={`/hoc-theo-chu-de/${topic._id}`}
                className="group block"
                style={{ animationDelay: `${index * 50}ms` }}
              >
                <div className="bg-[var(--bg-card)] rounded-2xl p-6 shadow-lg hover:shadow-xl transition-all duration-300 transform hover:-translate-y-2 border border-gray-100 h-full">
                  {/* Topic Header */}
                  <div className="flex items-start justify-between mb-4">
                    <div 
                      className="w-16 h-16 rounded-2xl flex items-center justify-center text-3xl shadow-md"
                      style={{ backgroundColor: topic.color + '20' }}
                    >
                      {topic.icon}
                    </div>
                    
                    {topic.userProgress && (
                      <div className="text-right">
                        <div className={`inline-block px-2 py-1 rounded-full text-xs font-bold ${
                          topic.userProgress.completionStatus === 'completed' 
                            ? 'bg-green-100 text-green-800'
                            : topic.userProgress.completionStatus === 'in_progress'
                            ? 'bg-blue-100 text-blue-800'
                            : 'bg-gray-100 text-gray-800'
                        }`}>
                          {topic.userProgress.completionPercentage}%
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Topic Info */}
                  <div className="mb-4">
                    <h3 className="font-bold text-lg text-[var(--text-primary)] mb-1 group-hover:text-blue-600 transition-colors">
                      {topic.nameVi}
                    </h3>
                    <p className="text-sm text-gray-500 mb-2">{topic.name}</p>
                    <p className="text-sm text-gray-600 line-clamp-2">
                      {topic.descriptionVi || topic.description}
                    </p>
                  </div>

                  {/* Badges */}
                  <div className="flex flex-wrap gap-2 mb-4">
                    <span className="inline-block px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-full font-semibold">
                      {topic.level}
                    </span>
                    <span className={`inline-block px-2 py-1 text-xs rounded-full font-semibold ${getDifficultyColor(topic.difficulty)}`}>
                      {getDifficultyText(topic.difficulty)}
                    </span>
                  </div>

                  {/* Progress Bar */}
                  {topic.userProgress && (
                    <div className="mb-4">
                      <div className="flex justify-between items-center mb-1">
                        <span className="text-xs text-gray-600">Tiến độ</span>
                        <span className="text-xs text-gray-600">
                          {topic.userProgress.masteredCount}/{topic.vocabularyCount} từ
                        </span>
                      </div>
                      <div className={`w-full h-2 rounded-full ${getProgressColor(topic.userProgress.completionPercentage)}`}>
                        <div 
                          className={`h-2 rounded-full transition-all duration-300 ${getProgressBarColor(topic.userProgress.completionPercentage)}`}
                          style={{ width: `${topic.userProgress.completionPercentage}%` }}
                        ></div>
                      </div>
                    </div>
                  )}

                  {/* Footer */}
                  <div className="flex justify-between items-center text-sm text-gray-500">
                    <span>{topic.vocabularyCount} từ vựng</span>
                    <div className="flex items-center text-blue-500 group-hover:text-blue-600">
                      <span className="mr-1">Học ngay</span>
                      <svg className="w-4 h-4 transform group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                      </svg>
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}

        {/* Footer CTA */}
        <div className="text-center mt-12">
          <div className="bg-gradient-to-r from-blue-500 to-purple-600 rounded-2xl p-8 text-white">
            <h2 className="text-2xl font-bold mb-4">
              🚀 Sẵn sàng nâng cao trình độ tiếng Anh?
            </h2>
            <p className="text-blue-100 mb-6 max-w-2xl mx-auto">
              Bắt đầu học ngay hôm nay và theo dõi tiến độ của bạn. 
              Mỗi từ vựng bạn học đều là một bước tiến gần hơn đến thành công!
            </p>
            <div className="flex flex-wrap justify-center gap-4">
              <button 
                onClick={fetchTopics}
                className="bg-[var(--bg-card)] text-blue-600 px-6 py-3 rounded-lg font-semibold hover:bg-blue-50 transition-colors"
              >
                🔄 Làm mới danh sách
              </button>
              <Link 
                to="/quiz" 
                className="bg-blue-700 text-white px-6 py-3 rounded-lg font-semibold hover:bg-blue-800 transition-colors"
              >
                🧠 Làm Quiz
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TopicLearning;
