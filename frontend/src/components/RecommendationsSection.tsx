import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';

interface Recommendation {
  id: string;
  name: string;
  description: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  vocabularyCount: number;
  isInProgress: boolean;
  progress: number;
}

interface RecommendationsData {
  recommendations: Recommendation[];
  totalUnlearned: number;
  totalCompleted: number;
  totalInProgress: number;
}

const RecommendationsSection: React.FC = () => {
  const [recommendations, setRecommendations] = useState<RecommendationsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchRecommendations();
  }, []);

  const fetchRecommendations = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const response = await api.get('/recommendations');
      
      if (response.data.success) {
        setRecommendations(response.data.data);
      } else {
        setError('Không thể tải đề xuất học tập');
      }
    } catch (err: any) {
      console.error('Fetch recommendations error:', err);
      setError('Lỗi kết nối. Vui lòng thử lại sau.');
    } finally {
      setLoading(false);
    }
  };

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'beginner': return 'from-green-500 to-emerald-500';
      case 'intermediate': return 'from-yellow-500 to-orange-500';
      case 'advanced': return 'from-red-500 to-pink-500';
      default: return 'from-blue-500 to-cyan-500';
    }
  };

  const getDifficultyText = (difficulty: string) => {
    switch (difficulty) {
      case 'beginner': return 'Cơ bản';
      case 'intermediate': return 'Trung bình';
      case 'advanced': return 'Nâng cao';
      default: return 'Khác';
    }
  };

  const getTopicIcon = (name: string) => {
    const lowerName = name.toLowerCase();
    if (lowerName.includes('food') || lowerName.includes('ăn') || lowerName.includes('thức ăn')) return '🍎';
    if (lowerName.includes('travel') || lowerName.includes('du lịch')) return '✈️';
    if (lowerName.includes('work') || lowerName.includes('công việc')) return '💼';
    if (lowerName.includes('health') || lowerName.includes('sức khỏe')) return '🏥';
    if (lowerName.includes('sport') || lowerName.includes('thể thao')) return '⚽';
    if (lowerName.includes('family') || lowerName.includes('gia đình')) return '👨‍👩‍👧‍👦';
    if (lowerName.includes('school') || lowerName.includes('trường học')) return '🏫';
    if (lowerName.includes('nature') || lowerName.includes('thiên nhiên')) return '🌲';
    return '📚';
  };

  if (loading) {
    return (
      <section className="py-12 bg-gradient-to-br from-blue-50 to-purple-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-8">
            <h2 className="text-3xl font-black text-gray-900 mb-2">Đề xuất dành cho bạn</h2>
            <p className="text-gray-600">Đang tải các chủ đề phù hợp...</p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-6">
            {[...Array(5)].map((_, index) => (
              <div key={index} className="bg-white rounded-2xl p-6 shadow-lg animate-pulse">
                <div className="w-12 h-12 bg-gray-200 rounded-full mb-4"></div>
                <div className="h-4 bg-gray-200 rounded mb-2"></div>
                <div className="h-3 bg-gray-200 rounded mb-4"></div>
                <div className="h-8 bg-gray-200 rounded"></div>
              </div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <section className="py-12 bg-gradient-to-br from-blue-50 to-purple-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <div className="text-6xl mb-4">😔</div>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Oops! Có lỗi xảy ra</h2>
            <p className="text-gray-600 mb-6">{error}</p>
            <button 
              onClick={fetchRecommendations}
              className="btn btn-primary"
            >
              Thử lại
            </button>
          </div>
        </div>
      </section>
    );
  }

  if (!recommendations || recommendations.recommendations.length === 0) {
    return (
      <section className="py-12 bg-gradient-to-br from-blue-50 to-purple-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <div className="text-6xl mb-4">🎉</div>
            <h2 className="text-3xl font-black text-gray-900 mb-2">Tuyệt vời!</h2>
            <p className="text-gray-600 mb-6">
              Bạn đã hoàn thành tất cả các chủ đề có sẵn. Hãy khám phá thêm các tính năng khác!
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link to="/quiz" className="btn btn-primary">
                Làm Quiz
              </Link>
              <Link to="/flashcards" className="btn btn-secondary">
                Ôn tập Flashcards
              </Link>
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="py-12 bg-gradient-to-br from-blue-50 to-purple-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-8">
          <div className="mb-4">
            <span className="inline-block px-4 py-2 bg-gradient-to-r from-blue-100 to-purple-100 rounded-full text-sm font-semibold text_gray-700">
              ✨ Được đề xuất riêng cho bạn
            </span>
          </div>
          <h2 className="text-3xl lg:text-4xl font-black text-gray-900 mb-2">
            Tiếp tục hành trình học tập
          </h2>
          <p className="text-gray-600 max-w-2xl mx-auto">
            Dựa trên tiến độ học tập của bạn, chúng tôi đề xuất những nội dung phù hợp nhất
          </p>
        </div>

        {/* Recommendations Grid (không còn link tới chủ đề) */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-6">
          {recommendations.recommendations.map((topic, index) => (
            <div
              key={topic.id}
              className="group relative bg-white rounded-2xl p-6 shadow-lg hover:shadow-xl transition-all duration-300 transform hover:-translate-y-2 border border-gray-100"
              style={{ animationDelay: `${index * 100}ms` }}
            >
              {/* Progress indicator for in-progress items */}
              {topic.isInProgress && (
                <div className="absolute top-3 right-3">
                  <div className="w-8 h-8 bg-blue-100 rounded-full flex items_center justify_center">
                    <div className="w-4 h-4 bg-blue-500 rounded-full animate-pulse"></div>
                  </div>
                </div>
              )}

              {/* Icon */}
              <div className="text-4xl mb-4 group-hover:animate-bounce">
                {getTopicIcon(topic.name)}
              </div>

              {/* Name */}
              <h3 className="text-lg font-bold text-gray-900 mb-2 group-hover:text-blue-600 transition-colors">
                {topic.name}
              </h3>

              {/* Description */}
              <p className="text-sm text-gray-600 mb-4 line-clamp-2">
                {topic.description || 'Nội dung học được đề xuất'}
              </p>

              {/* Difficulty Badge */}
              <div className={`inline-block px-3 py-1 bg-gradient-to-r ${getDifficultyColor(topic.difficulty)} text-white text-xs font-bold rounded-full mb-3`}>
                {getDifficultyText(topic.difficulty)}
              </div>

              {/* Vocabulary Count */}
              <div className="flex items-center justify-between text-sm text-gray-500">
                <span>{topic.vocabularyCount} từ vựng</span>
                {topic.isInProgress && (
                  <span className="text-blue-600 font-semibold">
                    {topic.progress}%
                  </span>
                )}
              </div>

              {/* Progress Bar for in-progress */}
              {topic.isInProgress && topic.progress > 0 && (
                <div className="mt-3">
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div 
                      className="bg-blue-500 h-2 rounded-full transition-all duration-300"
                      style={{ width: `${topic.progress}%` }}
                    ></div>
                  </div>
                </div>
              )}

              {/* Hover Effect */}
              <div className="absolute inset-0 bg-gradient-to-r from-blue-500/5 to-purple-500/5 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none"></div>
            </div>
          ))}
        </div>

        {/* Đã gỡ CTA tới trang chủ đề */}
      </div>
    </section>
  );
};

export default RecommendationsSection;
