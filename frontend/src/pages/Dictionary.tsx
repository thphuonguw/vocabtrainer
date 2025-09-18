import React, { useState, useRef, useEffect } from 'react';
import { Search, Volume2, BookOpen, Lightbulb, ArrowRight, Loader, AlertCircle, X, History, Star, Share2, Download } from 'lucide-react';
import DictionaryPopup from '../components/DictionaryPopup';
import { useDictionary } from '../hooks/useDictionary';
import ToastContainer from '../components/ToastContainer';
import { useToast } from '../hooks/useToast';
import { useNotebook } from '../contexts/NotebookContext';

interface SearchHistory {
  word: string;
  timestamp: Date;
  language: 'en' | 'vi';
}

const Dictionary: React.FC = () => {
  const [searchWord, setSearchWord] = useState('');
  const [showPopup, setShowPopup] = useState(false);
  const [popupPosition, setPopupPosition] = useState<{ x: number; y: number } | undefined>();
  const [searchHistory, setSearchHistory] = useState<SearchHistory[]>([]);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const { data, loading, error, lookup, clear } = useDictionary();
  const notebook = useNotebook();
  const { toasts, success: toastSuccess, error: toastError, removeToast } = useToast();

  // Load data from localStorage + fetch server history
  useEffect(() => {
    const savedHistory = localStorage.getItem('dictionary-history');
    const savedFavorites = localStorage.getItem('dictionary-favorites');
    const savedRecent = localStorage.getItem('dictionary-recent');
    
    if (savedHistory) setSearchHistory(JSON.parse(savedHistory));
    if (savedFavorites) setFavorites(JSON.parse(savedFavorites));
    if (savedRecent) setRecentSearches(JSON.parse(savedRecent));
    // fetch server-side history
    (async () => {
      try {
        const token = localStorage.getItem('token');
        const res = await fetch('http://localhost:3000/api/dictionary/history?limit=50', {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        const json = await res.json();
        if (json?.success) {
          const items = (json.data?.items || []).map((x: any) => ({ word: x.word, timestamp: x.createdAt, language: x.language }));
          const seen = new Set<string>();
          const unique: SearchHistory[] = [];
          for (const it of items) {
            const key = it.word.toLowerCase();
            if (!seen.has(key)) { seen.add(key); unique.push(it); }
          }
          setSearchHistory(unique);
        }
      } catch {}
    })();
  }, []);

  // Save data to localStorage
  useEffect(() => {
    localStorage.setItem('dictionary-history', JSON.stringify(searchHistory));
  }, [searchHistory]);

  useEffect(() => {
    localStorage.setItem('dictionary-favorites', JSON.stringify(favorites));
  }, [favorites]);

  useEffect(() => {
    localStorage.setItem('dictionary-recent', JSON.stringify(recentSearches));
  }, [recentSearches]);

  // Handle search
  const handleSearch = async (word: string = searchWord) => {
    if (!word.trim()) return;
    
    const trimmedWord = word.trim();
    
    // Add to history
    const newHistoryItem: SearchHistory = {
      word: trimmedWord,
      timestamp: new Date(),
      language: /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i.test(trimmedWord) ? 'vi' : 'en'
    };
    
    setSearchHistory(prev => [newHistoryItem, ...prev.filter(h => h.word.toLowerCase() !== trimmedWord.toLowerCase())].slice(0, 50));
    setRecentSearches(prev => [trimmedWord, ...prev.filter(w => w.toLowerCase() !== trimmedWord.toLowerCase())].slice(0, 10));
    
    // Perform lookup
    await lookup(trimmedWord);
    
    // Show popup
    setShowPopup(true);
  };

  // Handle key press
  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSearch();
    }
  };

  // Toggle favorite
  const toggleFavorite = (word: string) => {
    setFavorites(prev => 
      prev.includes(word) 
        ? prev.filter(w => w !== word)
        : [...prev, word]
    );
  };

  // Clear history
  const clearHistory = () => {
    setSearchHistory([]);
  };

  // Get difficulty color
  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'easy': return 'bg-green-100 text-green-800';
      case 'medium': return 'bg-yellow-100 text-yellow-800';
      case 'hard': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  // Get CEFR level color
  const getCEFRColor = (level: string) => {
    switch (level) {
      case 'A1': case 'A2': return 'bg-blue-100 text-blue-800';
      case 'B1': case 'B2': return 'bg-purple-100 text-purple-800';
      case 'C1': case 'C2': return 'bg-orange-100 text-orange-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[var(--color-primary-50)] via-[var(--bg-body)] to-[var(--color-primary-100)]">
      {/* Header */}
      <div className="bg-[var(--bg-card)] shadow-sm border-b border-gray-200">
        <div className="max-w-6xl mx-auto px-4 py-6">
          <div className="text-center mb-8">
            <h1 className="text-4xl font-bold text-[var(--text-primary)] mb-4 flex items-center justify-center gap-3">
              <BookOpen className="w-10 h-10 text-blue-600" />
              Từ điển Đa năng
            </h1>
            <p className="text-lg text-gray-600 max-w-2xl mx-auto">
              Tra cứu từ vựng tiếng Anh và tiếng Việt thông minh, phát âm, ví dụ, từ đồng nghĩa và nhiều hơn nữa
            </p>
          </div>

          {/* Search Bar */}
          <div className="max-w-2xl mx-auto">
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                <Search className="h-5 w-5 text-gray-400" />
              </div>
              <input
                ref={searchInputRef}
                type="text"
                value={searchWord}
                onChange={(e) => setSearchWord(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="Nhập từ tiếng Anh hoặc tiếng Việt..."
                className="block w-full pl-12 pr-4 py-4 border border-gray-300 rounded-2xl focus:ring-2 focus:ring-blue-500 focus:border-transparent text-lg placeholder-gray-500 shadow-lg"
              />
              <button
                onClick={() => handleSearch()}
                disabled={loading || !searchWord.trim()}
                className="absolute inset-y-0 right-0 pr-4 flex items-center"
              >
                {loading ? (
                  <Loader className="h-5 w-5 animate-spin text-blue-500" />
                ) : (
                  <ArrowRight className="h-5 w-5 text-blue-500 hover:text-blue-600" />
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-6xl mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Search Results */}
          <div className="lg:col-span-2">
            {data && (
              <div className="bg-[var(--bg-card)] rounded-2xl shadow-lg border border-gray-200 overflow-hidden">
                {/* Word Header */}
                <div className="bg-gradient-to-r from-blue-500 to-indigo-600 p-6 text-white">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-3xl font-bold mb-2">{data.dictionary.word}</h2>
                      {data.dictionary.pronunciation && (
                        <div className="flex items-center gap-2">
                          <span className="text-lg font-mono opacity-90">
                            {data.dictionary.pronunciation}
                          </span>
                          <button className="p-1 hover:bg-[var(--bg-card)]/20 rounded-full transition-colors">
                            <Volume2 className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      {data && (
                        <button
                          onClick={async () => {
                            const ok = await notebook.addFromWord(data.dictionary.word);
                            if (ok) toastSuccess('Đã lưu vào Sổ tay');
                            else toastError('Lưu Sổ tay thất bại');
                          }}
                          className="px-3 py-2 bg-[var(--bg-card)]/15 hover:bg-[var(--bg-card)]/25 rounded-lg text-sm font-medium transition-colors flex items-center gap-2"
                          title="Lưu vào Sổ tay"
                        >
                          <BookOpen className="w-4 h-4" />
                          <span>📒 Lưu sổ tay</span>
                        </button>
                      )}
                      <button
                        onClick={() => toggleFavorite(data.dictionary.word)}
                        className="p-2 hover:bg-[var(--bg-card)]/20 rounded-full transition-colors"
                      >
                        <Star className={`w-5 h-5 ${favorites.includes(data.dictionary.word) ? 'fill-yellow-400 text-yellow-400' : ''}`} />
                      </button>
                      <button className="p-2 hover:bg-[var(--bg-card)]/20 rounded-full transition-colors">
                        <Share2 className="w-5 h-5" />
                      </button>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-3 mt-4">
                    <span className="px-3 py-1 bg-[var(--bg-card)]/20 rounded-full text-sm font-medium">
                      {data.dictionary.partOfSpeech}
                    </span>
                    <span className={`px-3 py-1 rounded-full text-sm font-medium ${getCEFRColor(data.dictionary.cefrLevel)}`}>
                      {data.dictionary.cefrLevel}
                    </span>
                    <span className={`px-3 py-1 rounded-full text-sm font-medium ${getDifficultyColor(data.dictionary.difficulty)}`}>
                      {data.dictionary.difficulty === 'easy' ? 'Dễ' : data.dictionary.difficulty === 'medium' ? 'Trung bình' : 'Khó'}
                    </span>
                  </div>
                </div>

                {/* Content */}
                <div className="p-6 space-y-6">
                  {/* Translation */}
                  <div className="bg-gradient-to-r from-green-50 to-emerald-50 rounded-xl p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <ArrowRight className="w-4 h-4 text-green-600" />
                      <span className="text-sm font-medium text-green-800">Nghĩa tiếng Việt</span>
                    </div>
                    <p className="text-xl font-semibold text-green-900">{data.input.translation}</p>
                  </div>

                  {/* Definition */}
                  <div>
                    <h3 className="text-lg font-semibold text-[var(--text-primary)] mb-3 flex items-center gap-2">
                      <Lightbulb className="w-5 h-5 text-yellow-500" />
                      Định nghĩa
                    </h3>
                    <p className="text-gray-700 leading-relaxed">{data.dictionary.definition}</p>
                  </div>

                  {/* Examples */}
                  {data.dictionary.examples.length > 0 && (
                    <div>
                      <h3 className="text-lg font-semibold text-[var(--text-primary)] mb-3">Ví dụ</h3>
                      <div className="space-y-3">
                        {data.dictionary.examples.map((example, index) => (
                          <div key={index} className="bg-gray-50 rounded-lg p-4">
                            <p className="text-gray-700 italic">"{example}"</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Synonyms */}
                  {data.dictionary.synonyms.length > 0 && (
                    <div>
                      <h3 className="text-lg font-semibold text-[var(--text-primary)] mb-3">Từ đồng nghĩa</h3>
                      <div className="flex flex-wrap gap-2">
                        {data.dictionary.synonyms.map((synonym, index) => (
                          <span
                            key={index}
                            className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm hover:bg-blue-200 transition-colors cursor-pointer"
                            onClick={() => handleSearch(synonym)}
                          >
                            {synonym}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Antonyms */}
                  {data.dictionary.antonyms.length > 0 && (
                    <div>
                      <h3 className="text-lg font-semibold text-[var(--text-primary)] mb-3">Từ trái nghĩa</h3>
                      <div className="flex flex-wrap gap-2">
                        {data.dictionary.antonyms.map((antonym, index) => (
                          <span
                            key={index}
                            className="px-3 py-1 bg-red-100 text-red-800 rounded-full text-sm hover:bg-red-200 transition-colors cursor-pointer"
                            onClick={() => handleSearch(antonym)}
                          >
                            {antonym}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Related Words */}
                  {data.dictionary.relatedWords.length > 0 && (
                    <div>
                      <h3 className="text-lg font-semibold text-[var(--text-primary)] mb-3">Từ liên quan</h3>
                      <div className="flex flex-wrap gap-2">
                        {data.dictionary.relatedWords.map((word, index) => (
                          <span
                            key={index}
                            className="px-3 py-1 bg-purple-100 text-purple-800 rounded-full text-sm hover:bg-purple-200 transition-colors cursor-pointer"
                            onClick={() => handleSearch(word)}
                          >
                            {word}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {error && (
              <div className="bg-[var(--bg-card)] rounded-2xl shadow-lg border border-gray-200 p-8 text-center">
                <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-[var(--text-primary)] mb-2">Không thể tải từ điển</h3>
                <p className="text-gray-600 mb-4">{error}</p>
                <button
                  onClick={() => handleSearch(searchWord)}
                  className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
                >
                  Thử lại
                </button>
              </div>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Lịch sử tra cứu */}
            {searchHistory.length > 0 && (
              <div className="bg-[var(--bg-card)] rounded-2xl shadow-lg border border-gray-200 p-6">
                <h3 className="text-lg font-semibold text-[var(--text-primary)] mb-4 flex items-center gap-2">
                  <History className="w-5 h-5 text-gray-600" />
                  Lịch sử tra cứu
                </h3>
                <div className="max-h-64 overflow-y-auto space-y-2">
                  {searchHistory.slice(0, 20).map((h, idx) => (
                    <button
                      key={`${h.word}-${idx}`}
                      onClick={() => handleSearch(h.word)}
                      className="w-full flex items-center justify-between px-3 py-2 hover:bg-gray-50 rounded-lg transition-colors text-gray-700"
                    >
                      <span>{h.word}</span>
                      <span className="text-xs text-gray-400">{new Date(h.timestamp).toLocaleDateString('vi-VN')}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
            {/* Recent Searches - removed per request */}

            {/* Favorites */}
            {favorites.length > 0 && (
              <div className="bg-[var(--bg-card)] rounded-2xl shadow-lg border border-gray-200 p-6">
                <h3 className="text-lg font-semibold text-[var(--text-primary)] mb-4 flex items-center gap-2">
                  <Star className="w-5 h-5 text-yellow-500" />
                  Yêu thích
                </h3>
                <div className="space-y-2">
                  {favorites.map((word, index) => (
                    <div key={index} className="flex items-center justify-between px-3 py-2 hover:bg-gray-50 rounded-lg transition-colors">
                      <button
                        onClick={() => handleSearch(word)}
                        className="flex-1 text-left text-gray-700"
                      >
                        {word}
                      </button>
                      <button
                        onClick={() => toggleFavorite(word)}
                        className="p-1 hover:bg-gray-200 rounded-full transition-colors"
                      >
                        <X className="w-4 h-4 text-gray-500" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Gợi ý từ từ kết quả hiện tại */}
            {data && (data.dictionary.synonyms.length > 0 || data.dictionary.relatedWords.length > 0) && (
              <div className="bg-[var(--bg-card)] rounded-2xl shadow-lg border border-gray-200 p-6">
                <h3 className="text-lg font-semibold text-[var(--text-primary)] mb-4 flex items-center gap-2">
                  <Lightbulb className="w-5 h-5 text-yellow-500" />
                  Gợi ý từ nên tra
                </h3>
                <div className="flex flex-wrap gap-2">
                  {[...data.dictionary.synonyms.slice(0,10), ...data.dictionary.relatedWords.slice(0,10)]
                    .filter((v, i, arr) => arr.indexOf(v) === i)
                    .map((w, idx) => (
                      <span
                        key={`${w}-${idx}`}
                        onClick={() => handleSearch(w)}
                        className="px-3 py-1 bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-full text-sm cursor-pointer"
                      >
                        {w}
                      </span>
                  ))}
                </div>
              </div>
            )}

            {/* Quick Actions */}
            <div className="bg-[var(--bg-card)] rounded-2xl shadow-lg border border-gray-200 p-6">
              <h3 className="text-lg font-semibold text-[var(--text-primary)] mb-4">Thao tác nhanh</h3>
              <div className="space-y-3">
                <button
                  onClick={() => setSearchWord('')}
                  className="w-full px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
                >
                  Xóa tìm kiếm
                </button>
                <button
                  onClick={clearHistory}
                  className="w-full px-4 py-2 bg-red-100 text-red-700 rounded-lg hover:bg-red-200 transition-colors"
                >
                  Xóa lịch sử
                </button>
                <button
                  onClick={() => notebook.open()}
                  className="w-full px-4 py-2 bg-gradient-to-r from-indigo-500 to-purple-600 text-white rounded-lg hover:opacity-90 transition-colors"
                >
                  Mở Sổ tay 📒
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Dictionary Popup */}
      <DictionaryPopup
        isOpen={showPopup}
        onClose={() => setShowPopup(false)}
        word={searchWord}
        position={popupPosition}
      />
      <ToastContainer toasts={toasts} onRemove={removeToast} />
    </div>
  );
};

export default Dictionary;
