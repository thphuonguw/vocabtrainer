import React, { useState, useEffect } from 'react';
import { 
  Newspaper, 
  Search, 
  BookOpen, 
  Brain, 
  Volume2, 
  Star, 
  Clock, 
  Calendar,
  Globe,
  RefreshCw,
  AlertCircle,
  XCircle
} from 'lucide-react';

interface NewsArticle {
  id: string;
  title: string;
  description: string;
  content: string;
  source: string;
  publishedAt: string;
  url: string;
  urlToImage: string | null;
  wordCount: number;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  estimatedReadTime: number;
}

interface VocabularyItem {
  word: string;
  definition: string;
  pronunciation: string;
  partOfSpeech: string;
  cefrLevel: 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';
  difficulty: 'easy' | 'medium' | 'hard';
  context: string;
  example: string;
  synonyms: string[];
  antonyms: string[];
  relatedWords: string[];
  frequency: number;
  position: number;
}

interface ArticleAnalysis {
  articleId: string;
  totalWords: number;
  vocabularyItems: VocabularyItem[];
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  estimatedStudyTime: number;
  topics: string[];
  keyPhrases: string[];
}

const NewsLearningPage: React.FC = () => {
  const [articles, setArticles] = useState<NewsArticle[]>([]);
  const [selectedArticle, setSelectedArticle] = useState<NewsArticle | null>(null);
  const [analysis, setAnalysis] = useState<ArticleAnalysis | null>(null);
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [highlightedWords, setHighlightedWords] = useState<Set<string>>(new Set());
  const [selectedWord, setSelectedWord] = useState<VocabularyItem | null>(null);
  const [showWordDetails, setShowWordDetails] = useState(false);
  const [savedWords, setSavedWords] = useState<Set<string>>(new Set());

  const categories = [
    { value: '', label: 'Tất cả' },
    { value: 'business', label: 'Kinh doanh' },
    { value: 'technology', label: 'Công nghệ' },
    { value: 'science', label: 'Khoa học' },
    { value: 'health', label: 'Sức khỏe' },
    { value: 'sports', label: 'Thể thao' },
    { value: 'entertainment', label: 'Giải trí' }
  ];

  useEffect(() => {
    fetchLatestNews();
  }, []);

  const fetchLatestNews = async () => {
    setLoading(true);
    setError(null);
    try {
      const token = localStorage.getItem('token');
      const params = new URLSearchParams();
      if (selectedCategory) params.append('category', selectedCategory);
      if (searchQuery) params.append('q', searchQuery);

      const response = await fetch(`http://localhost:3000/api/news/latest?${params}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      const data = await response.json();
      if (data.success) {
        setArticles(data.data.articles);
      } else {
        if (data.message?.includes('NEWS_API_KEY')) {
          setError('Chức năng tin tức chưa được cấu hình. Vui lòng liên hệ quản trị viên.');
        } else {
          setError(data.message || 'Lỗi khi tải tin tức');
        }
      }
    } catch (err: any) {
      setError('Lỗi kết nối: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const analyzeArticle = async (article: NewsArticle) => {
    setAnalyzing(true);
    setError(null);
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:3000/api/news/analyze-vocabulary', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          articleId: article.id,
          title: article.title,
          content: article.content
        })
      });

      const data = await response.json();
      if (data.success) {
        setAnalysis(data.data);
        setSelectedArticle(article);
        highlightVocabularyWords(data.data.vocabularyItems);
      } else {
        setError(data.message || 'Lỗi khi phân tích từ vựng');
      }
    } catch (err: any) {
      setError('Lỗi kết nối: ' + err.message);
    } finally {
      setAnalyzing(false);
    }
  };

  const highlightVocabularyWords = (vocabularyItems: VocabularyItem[]) => {
    const words = new Set(vocabularyItems.map(item => item.word.toLowerCase()));
    setHighlightedWords(words);
  };

  const handleWordClick = (word: string) => {
    if (!analysis) return;
    
    const vocabularyItem = analysis.vocabularyItems.find(
      item => item.word.toLowerCase() === word.toLowerCase()
    );
    
    if (vocabularyItem) {
      setSelectedWord(vocabularyItem);
      setShowWordDetails(true);
    }
  };

  const saveWord = (word: string) => {
    setSavedWords(prev => new Set([...prev, word]));
  };

  const removeWord = (word: string) => {
    setSavedWords(prev => {
      const newSet = new Set(prev);
      newSet.delete(word);
      return newSet;
    });
  };

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'beginner': return 'text-green-600 bg-green-100';
      case 'intermediate': return 'text-yellow-600 bg-yellow-100';
      case 'advanced': return 'text-red-600 bg-red-100';
      default: return 'text-gray-600 bg-gray-100';
    }
  };

  const getCefrColor = (level: string) => {
    switch (level) {
      case 'A1': case 'A2': return 'text-green-600 bg-green-100';
      case 'B1': case 'B2': return 'text-yellow-600 bg-yellow-100';
      case 'C1': case 'C2': return 'text-red-600 bg-red-100';
      default: return 'text-gray-600 bg-gray-100';
    }
  };

  const renderHighlightedContent = (content: string) => {
    if (!highlightedWords.size) return content;

    const words = content.split(/(\s+)/);
    return words.map((word, index) => {
      const cleanWord = word.replace(/[^\w]/g, '').toLowerCase();
      const isHighlighted = highlightedWords.has(cleanWord);
      
      if (isHighlighted && cleanWord) {
        return (
          <span
            key={index}
            className="bg-yellow-200 hover:bg-yellow-300 cursor-pointer px-1 rounded transition-colors duration-200"
            onClick={() => handleWordClick(cleanWord)}
            title="Click để xem chi tiết"
          >
            {word}
          </span>
        );
      }
      return word;
    });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[var(--color-primary-50)] via-[var(--bg-body)] to-[var(--color-primary-100)]">
      {/* Enhanced Hero Header */}
      <div className="relative py-16 px-4 sm:px-6 lg:px-8">
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute -top-40 -right-40 w-80 h-80 bg-gradient-to-br from-emerald-200/30 to-blue-200/30 rounded-full blur-3xl opacity-60 animate-pulse"></div>
          <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-gradient-to-br from-cyan-200/30 to-teal-200/30 rounded-full blur-3xl opacity-60 animate-pulse delay-1000"></div>
        </div>
        
        <div className="relative z-10 max-w-7xl mx-auto text-center">
          <div className="mb-6">
            <span className="inline-block px-4 py-2 bg-gradient-to-r from-emerald-100 to-blue-100 rounded-full text-sm font-semibold text-gray-700 animate-fadeIn">
              📰 Học tiếng Anh qua tin tức
            </span>
          </div>
          
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-[var(--text-primary)] mb-6 animate-slideUp">
            <span className="text-[var(--color-gray-900)]">Tin tức</span>
            <br />
            <span className="text-[var(--color-primary-600)] relative">
              thế giới thực
              <div className="absolute -bottom-2 left-0 w-full h-1 bg-gradient-to-r from-[var(--color-primary-400)] to-[var(--color-primary-600)] rounded-full animate-pulse"></div>
            </span>
          </h1>
          
          <p className="text-lg sm:text-xl text-[var(--text-secondary)] mb-8 max-w-3xl mx-auto animate-slideUp delay-200">
            Cải thiện tiếng Anh thông qua việc đọc tin tức thời sự. Học từ vựng trong ngữ cảnh thực tế! 🌍
          </p>
        </div>
      </div>

      {/* Enhanced Search and Filter Bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-12">
        <div className="bg-[var(--bg-card)]/70 backdrop-blur-xl rounded-3xl border border-gray-200/50 shadow-2xl p-6">
          <div className="flex flex-col lg:flex-row gap-6">
            <div className="flex-1 relative">
              <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                type="text"
                placeholder="Tìm kiếm tin tức theo tiêu đề hoặc nội dung..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-12 pr-4 py-4 border-2 border-gray-200 rounded-2xl focus:border-[var(--color-primary-400)] focus:ring-4 focus:ring-[var(--color-primary-100)] transition-all duration-300 bg-[var(--bg-card)]/80 backdrop-blur-sm text-lg"
              />
            </div>
            
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 bg-gradient-to-r from-emerald-500 to-blue-500 rounded-2xl flex items-center justify-center">
                <span className="text-white text-lg">🏷️</span>
              </div>
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="px-6 py-4 border-2 border-gray-200 rounded-2xl focus:border-[var(--color-primary-400)] focus:ring-4 focus:ring-[var(--color-primary-100)] transition-all duration-300 bg-[var(--bg-card)]/80 backdrop-blur-sm text-lg font-semibold min-w-[180px]"
              >
                {categories.map(cat => (
                  <option key={cat.value} value={cat.value}>{cat.label}</option>
                ))}
              </select>
              
              <button
                onClick={fetchLatestNews}
                disabled={loading}
                className="group inline-flex items-center gap-2 px-6 py-4 bg-gradient-to-r from-emerald-600 to-blue-600 text-white font-bold rounded-2xl shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 transform hover:-translate-y-1"
              >
                {loading ? <RefreshCw className="w-5 h-5 animate-spin" /> : <Search className="w-5 h-5 group-hover:scale-110 transition-transform" />}
                <span>Tìm kiếm</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {loading ? (
          <div className="flex items-center justify-center h-64">
            <div className="text-center">
              <RefreshCw className="w-8 h-8 animate-spin text-blue-500 mx-auto mb-4" />
              <p className="text-gray-600">Đang tải tin tức...</p>
            </div>
          </div>
        ) : error ? (
          <div className="bg-red-50 border border-red-200 rounded-xl p-6 text-center">
            <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-red-800 mb-2">Không thể tải tin tức</h3>
            <p className="text-red-600 mb-4">{error}</p>
            <button
              onClick={fetchLatestNews}
              className="px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors"
            >
              Thử lại
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Articles Grid */}
            <div className="lg:col-span-2">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {articles.map((article) => (
                  <div
                    key={article.id}
                    className="bg-[var(--bg-card)] rounded-2xl shadow-sm border border-gray-200 overflow-hidden hover:shadow-md transition-shadow duration-200"
                  >
                    {article.urlToImage && (
                      <div className="aspect-video overflow-hidden">
                        <img
                          src={article.urlToImage}
                          alt={article.title}
                          className="w-full h-full object-cover hover:scale-105 transition-transform duration-200"
                        />
                      </div>
                    )}
                    <div className="p-6">
                      <div className="flex items-center gap-2 mb-3">
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${getDifficultyColor(article.difficulty)}`}>
                          {article.difficulty}
                        </span>
                        <span className="text-gray-500 text-sm flex items-center gap-1">
                          <Clock className="w-4 h-4" />
                          {article.estimatedReadTime}m
                        </span>
                        <span className="text-gray-500 text-sm flex items-center gap-1">
                          <BookOpen className="w-4 h-4" />
                          {article.wordCount} từ
                        </span>
                      </div>
                      
                      <h3 className="text-lg font-bold text-gray-800 mb-2 line-clamp-2">
                        {article.title}
                      </h3>
                      
                      <p className="text-gray-600 text-sm mb-4 line-clamp-3">
                        {article.description}
                      </p>
                      
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 text-sm text-gray-500">
                          <Globe className="w-4 h-4" />
                          <span>{article.source}</span>
                        </div>
                        <div className="flex gap-2">
                          <button
                            onClick={() => setSelectedArticle(article)}
                            className="px-3 py-1 text-blue-600 hover:text-blue-700 text-sm font-medium"
                          >
                            Đọc
                          </button>
                          <button
                            onClick={() => analyzeArticle(article)}
                            disabled={analyzing}
                            className="px-3 py-1 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:opacity-50 text-sm font-medium"
                          >
                            {analyzing ? '...' : 'Học từ'}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Selected Article */}
            {selectedArticle && (
              <div className="lg:col-span-1">
                <div className="bg-[var(--bg-card)] rounded-2xl shadow-sm border border-gray-200 p-6 sticky top-8">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-8 h-8 bg-blue-500 rounded-lg flex items-center justify-center">
                      <span className="text-white text-sm">📰</span>
                    </div>
                    <h3 className="text-lg font-bold text-gray-800">Bài báo đã chọn</h3>
                  </div>
                  
                  <h4 className="font-semibold text-gray-800 mb-2">{selectedArticle.title}</h4>
                  <p className="text-gray-600 text-sm mb-4">{selectedArticle.description}</p>
                  
                  <div className="space-y-2 text-sm text-gray-500 mb-4">
                    <div className="flex items-center gap-2">
                      <Globe className="w-4 h-4" />
                      <span>{selectedArticle.source}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4" />
                      <span>{new Date(selectedArticle.publishedAt).toLocaleDateString('vi-VN')}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Clock className="w-4 h-4" />
                      <span>{selectedArticle.estimatedReadTime} phút đọc</span>
                    </div>
                  </div>
                  
                  <button
                    onClick={() => analyzeArticle(selectedArticle)}
                    disabled={analyzing}
                    className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-gradient-to-r from-blue-500 to-purple-600 text-white rounded-xl hover:from-blue-600 hover:to-purple-700 disabled:opacity-50 transition-all duration-200"
                  >
                    {analyzing ? (
                      <>
                        <RefreshCw className="w-5 h-5 animate-spin" />
                        <span>Đang phân tích...</span>
                      </>
                    ) : (
                      <>
                        <Brain className="w-5 h-5" />
                        <span>Phân tích từ vựng</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Word Details Modal */}
      {showWordDetails && selectedWord && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-[var(--bg-card)] rounded-2xl p-6 max-w-2xl mx-4 max-h-[80vh] overflow-y-auto shadow-2xl animate-slideUp">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-2xl font-bold text-gray-800">{selectedWord.word}</h3>
              <button
                onClick={() => setShowWordDetails(false)}
                className="w-8 h-8 bg-gray-100 hover:bg-gray-200 rounded-full flex items-center justify-center text-gray-500 hover:text-gray-700"
              >
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div className="flex items-center gap-4">
                <span className={`px-3 py-1 rounded-full ${getCefrColor(selectedWord.cefrLevel)}`}>
                  {selectedWord.cefrLevel}
                </span>
                <span className={`px-3 py-1 rounded-full ${getDifficultyColor(selectedWord.difficulty)}`}>
                  {selectedWord.difficulty}
                </span>
                <span className="px-3 py-1 rounded-full bg-blue-100 text-blue-700">
                  {selectedWord.partOfSpeech}
                </span>
              </div>

              <div>
                <h4 className="font-semibold text-gray-800 mb-2">Định nghĩa:</h4>
                <p className="text-gray-700">{selectedWord.definition}</p>
              </div>

              <div>
                <h4 className="font-semibold text-gray-800 mb-2">Phát âm:</h4>
                <p className="text-gray-700 font-mono">{selectedWord.pronunciation}</p>
              </div>

              <div>
                <h4 className="font-semibold text-gray-800 mb-2">Ví dụ:</h4>
                <p className="text-gray-700 italic">"{selectedWord.example}"</p>
              </div>

              <div>
                <h4 className="font-semibold text-gray-800 mb-2">Ngữ cảnh trong bài:</h4>
                <p className="text-gray-700">"{selectedWord.context}"</p>
              </div>

              {selectedWord.synonyms.length > 0 && (
                <div>
                  <h4 className="font-semibold text-gray-800 mb-2">Từ đồng nghĩa:</h4>
                  <div className="flex flex-wrap gap-2">
                    {selectedWord.synonyms.map((synonym, index) => (
                      <span key={index} className="px-2 py-1 bg-green-100 text-green-700 rounded-full text-sm">
                        {synonym}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex gap-3 pt-4">
                <button
                  onClick={() => {
                    if (savedWords.has(selectedWord.word)) {
                      removeWord(selectedWord.word);
                    } else {
                      saveWord(selectedWord.word);
                    }
                  }}
                  className={`flex items-center gap-2 px-4 py-2 rounded-xl transition-colors ${
                    savedWords.has(selectedWord.word)
                      ? 'bg-yellow-100 text-yellow-700'
                      : 'bg-gray-100 text-gray-700 hover:bg-yellow-100 hover:text-yellow-700'
                  }`}
                >
                  <Star className={`w-4 h-4 ${savedWords.has(selectedWord.word) ? 'fill-current' : ''}`} />
                  {savedWords.has(selectedWord.word) ? 'Đã lưu' : 'Lưu từ'}
                </button>
                <button
                  onClick={() => {
                    // TODO: Phát âm từ
                  }}
                  className="flex items-center gap-2 px-4 py-2 bg-blue-100 text-blue-700 rounded-xl hover:bg-blue-200 transition-colors"
                >
                  <Volume2 className="w-4 h-4" />
                  Phát âm
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Analysis Results Modal */}
      {analysis && selectedArticle && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-[var(--bg-card)] rounded-2xl p-6 max-w-4xl mx-4 max-h-[90vh] overflow-y-auto shadow-2xl animate-slideUp">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-2xl font-bold text-gray-800">Kết quả phân tích từ vựng</h3>
              <button
                onClick={() => setAnalysis(null)}
                className="w-8 h-8 bg-gray-100 hover:bg-gray-200 rounded-full flex items-center justify-center text-gray-500 hover:text-gray-700"
              >
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-6">
              {/* Article Content with Highlighted Words */}
              <div className="bg-gray-50 rounded-xl p-6">
                <h4 className="font-semibold text-gray-800 mb-4">Nội dung bài báo:</h4>
                <div className="prose prose-lg max-w-none text-gray-700 leading-relaxed">
                  {renderHighlightedContent(selectedArticle.content)}
                </div>
              </div>

              {/* Vocabulary Stats */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-blue-50 rounded-xl p-4">
                  <p className="text-blue-700 font-semibold mb-1">Tổng từ vựng</p>
                  <p className="text-2xl font-bold text-gray-800">{analysis.vocabularyItems.length}</p>
                </div>
                <div className="bg-green-50 rounded-xl p-4">
                  <p className="text-green-700 font-semibold mb-1">Thời gian học</p>
                  <p className="text-2xl font-bold text-gray-800">{analysis.estimatedStudyTime}m</p>
                </div>
                <div className="bg-purple-50 rounded-xl p-4">
                  <p className="text-purple-700 font-semibold mb-1">Độ khó</p>
                  <p className={`text-2xl font-bold px-3 py-1 rounded-full inline-block ${getDifficultyColor(analysis.difficulty)}`}>
                    {analysis.difficulty}
                  </p>
                </div>
              </div>

              {/* Vocabulary List */}
              <div>
                <h4 className="font-semibold text-gray-800 mb-4">Từ vựng mới:</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {analysis.vocabularyItems.slice(0, 10).map((item, index) => (
                    <div
                      key={index}
                      className="bg-[var(--bg-card)] border border-gray-200 rounded-xl p-4 hover:bg-gray-50 transition-colors cursor-pointer"
                      onClick={() => {
                        setSelectedWord(item);
                        setShowWordDetails(true);
                      }}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <h5 className="font-semibold text-gray-800">{item.word}</h5>
                        <div className="flex items-center gap-2">
                          <span className={`px-2 py-1 rounded-full text-xs ${getCefrColor(item.cefrLevel)}`}>
                            {item.cefrLevel}
                          </span>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              if (savedWords.has(item.word)) {
                                removeWord(item.word);
                              } else {
                                saveWord(item.word);
                              }
                            }}
                            className="text-gray-400 hover:text-yellow-500 transition-colors"
                          >
                            {savedWords.has(item.word) ? (
                              <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                            ) : (
                              <Star className="w-4 h-4" />
                            )}
                          </button>
                        </div>
                      </div>
                      <p className="text-sm text-gray-600 line-clamp-2">{item.definition}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default NewsLearningPage;

