import React, { useState, useEffect, useRef } from 'react';
import { X, Volume2, BookOpen, Lightbulb, ArrowRight, Loader, AlertCircle, CheckCircle } from 'lucide-react';

interface DictionaryData {
  input: {
    word: string;
    language: 'en' | 'vi';
    translation: string;
  };
  dictionary: {
    word: string;
    pronunciation: string;
    partOfSpeech: string;
    definition: string;
    examples: string[];
    synonyms: string[];
    antonyms: string[];
    relatedWords: string[];
    cefrLevel: string;
    difficulty: 'easy' | 'medium' | 'hard';
    etymology?: string;
  };
  audio: {
    url: string;
    language: 'en' | 'vi';
  };
  metadata: {
    source: string;
    timestamp: string;
    confidence: number;
  };
}

interface DictionaryPopupProps {
  isOpen: boolean;
  onClose: () => void;
  word: string;
  position?: { x: number; y: number };
}

const DictionaryPopup: React.FC<DictionaryPopupProps> = ({ isOpen, onClose, word, position }) => {
  const [data, setData] = useState<DictionaryData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);
  const popupRef = useRef<HTMLDivElement>(null);

  // Fetch dictionary data
  const fetchDictionaryData = async (searchWord: string) => {
    if (!searchWord.trim()) return;
    
    setLoading(true);
    setError(null);
    
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`http://localhost:3000/api/dictionary/lookup?word=${encodeURIComponent(searchWord)}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const result = await response.json();
        setData(result.data);
      } else {
        const errorData = await response.json();
        setError(errorData.message || 'Không thể tìm thấy từ này');
      }
    } catch (err) {
      setError('Lỗi kết nối server');
    } finally {
      setLoading(false);
    }
  };

  // Play pronunciation
  const playPronunciation = () => {
    if (audioRef.current && data?.audio.url) {
      setIsPlaying(true);
      audioRef.current.play();
    }
  };

  // Handle audio events
  useEffect(() => {
    const audio = audioRef.current;
    if (audio) {
      const handleEnded = () => setIsPlaying(false);
      const handleError = () => setIsPlaying(false);
      
      audio.addEventListener('ended', handleEnded);
      audio.addEventListener('error', handleError);
      
      return () => {
        audio.removeEventListener('ended', handleEnded);
        audio.removeEventListener('error', handleError);
      };
    }
  }, [data]);

  // Fetch data when word changes
  useEffect(() => {
    if (isOpen && word) {
      fetchDictionaryData(word);
    }
  }, [isOpen, word]);

  // Close on escape key
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    
    if (isOpen) {
      document.addEventListener('keydown', handleEscape);
      return () => document.removeEventListener('keydown', handleEscape);
    }
  }, [isOpen, onClose]);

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

  if (!isOpen) return null;

  return (
    <>
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-black/20 backdrop-blur-sm z-40"
        onClick={onClose}
      />
      
      {/* Popup */}
      <div
        ref={popupRef}
        className="fixed z-50 bg-white rounded-2xl shadow-2xl border border-gray-200 max-w-2xl w-full max-h-[80vh] overflow-hidden animate-slideUp"
        style={{
          left: position?.x ? `${Math.min(position.x, window.innerWidth - 600)}px` : '50%',
          top: position?.y ? `${Math.min(position.y, window.innerHeight - 400)}px` : '50%',
          transform: position ? 'none' : 'translate(-50%, -50%)'
        }}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200 bg-gradient-to-r from-blue-50 to-indigo-50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl flex items-center justify-center">
              <BookOpen className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-gray-900">Từ điển Thông minh</h2>
              <p className="text-sm text-gray-600">Thông tin chi tiết về từ vựng</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-xl transition-colors"
          >
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 max-h-[60vh] overflow-y-auto">
          {loading && (
            <div className="flex items-center justify-center py-12">
              <Loader className="w-8 h-8 animate-spin text-blue-500" />
              <span className="ml-3 text-gray-600">Đang tải thông tin từ điển...</span>
            </div>
          )}

          {error && (
            <div className="flex items-center justify-center py-12">
              <div className="text-center">
                <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-gray-900 mb-2">Không thể tải từ điển</h3>
                <p className="text-gray-600 mb-4">{error}</p>
                <button
                  onClick={() => fetchDictionaryData(word)}
                  className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
                >
                  Thử lại
                </button>
              </div>
            </div>
          )}

          {data && !loading && (
            <div className="space-y-6">
              {/* Word Header */}
              <div className="text-center">
                <h1 className="text-3xl font-bold text-gray-900 mb-2">{data.dictionary.word}</h1>
                {data.dictionary.pronunciation && (
                  <div className="flex items-center justify-center gap-2 mb-3">
                    <span className="text-lg text-gray-600 font-mono">
                      {data.dictionary.pronunciation}
                    </span>
                    <button
                      onClick={playPronunciation}
                      disabled={isPlaying}
                      className="p-2 hover:bg-gray-100 rounded-full transition-colors disabled:opacity-50"
                    >
                      <Volume2 className={`w-5 h-5 text-blue-500 ${isPlaying ? 'animate-pulse' : ''}`} />
                    </button>
                  </div>
                )}
                
                <div className="flex items-center justify-center gap-3 mb-4">
                  <span className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm font-medium">
                    {data.dictionary.partOfSpeech}
                  </span>
                  <span className={`px-3 py-1 rounded-full text-sm font-medium ${getCEFRColor(data.dictionary.cefrLevel)}`}>
                    {data.dictionary.cefrLevel}
                  </span>
                  <span className={`px-3 py-1 rounded-full text-sm font-medium ${getDifficultyColor(data.dictionary.difficulty)}`}>
                    {data.dictionary.difficulty === 'easy' ? 'Dễ' : data.dictionary.difficulty === 'medium' ? 'Trung bình' : 'Khó'}
                  </span>
                </div>

                {/* Translation */}
                <div className="bg-gradient-to-r from-green-50 to-emerald-50 rounded-xl p-4 mb-6">
                  <div className="flex items-center gap-2 mb-2">
                    <ArrowRight className="w-4 h-4 text-green-600" />
                    <span className="text-sm font-medium text-green-800">Nghĩa tiếng Việt</span>
                  </div>
                  <p className="text-lg font-semibold text-green-900">{data.input.translation}</p>
                </div>
              </div>

              {/* Definition */}
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-3 flex items-center gap-2">
                  <Lightbulb className="w-5 h-5 text-yellow-500" />
                  Định nghĩa
                </h3>
                <p className="text-gray-700 leading-relaxed">{data.dictionary.definition}</p>
              </div>

              {/* Examples */}
              {data.dictionary.examples.length > 0 && (
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-3">Ví dụ</h3>
                  <div className="space-y-2">
                    {data.dictionary.examples.map((example, index) => (
                      <div key={index} className="bg-gray-50 rounded-lg p-3">
                        <p className="text-gray-700 italic">"{example}"</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Synonyms */}
              {data.dictionary.synonyms.length > 0 && (
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-3">Từ đồng nghĩa</h3>
                  <div className="flex flex-wrap gap-2">
                    {data.dictionary.synonyms.map((synonym, index) => (
                      <span
                        key={index}
                        className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm hover:bg-blue-200 transition-colors cursor-pointer"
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
                  <h3 className="text-lg font-semibold text-gray-900 mb-3">Từ trái nghĩa</h3>
                  <div className="flex flex-wrap gap-2">
                    {data.dictionary.antonyms.map((antonym, index) => (
                      <span
                        key={index}
                        className="px-3 py-1 bg-red-100 text-red-800 rounded-full text-sm hover:bg-red-200 transition-colors cursor-pointer"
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
                  <h3 className="text-lg font-semibold text-gray-900 mb-3">Từ liên quan</h3>
                  <div className="flex flex-wrap gap-2">
                    {data.dictionary.relatedWords.map((word, index) => (
                      <span
                        key={index}
                        className="px-3 py-1 bg-purple-100 text-purple-800 rounded-full text-sm hover:bg-purple-200 transition-colors cursor-pointer"
                      >
                        {word}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Etymology */}
              {data.dictionary.etymology && (
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-3">Nguồn gốc từ</h3>
                  <p className="text-gray-600 text-sm italic">{data.dictionary.etymology}</p>
                </div>
              )}

              {/* Metadata */}
              <div className="pt-4 border-t border-gray-200">
                <div className="flex items-center justify-between text-xs text-gray-500">
                  <span>Nguồn: {data.metadata.source}</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Audio element */}
        <audio ref={audioRef} src={data?.audio.url} />
      </div>
    </>
  );
};

export default DictionaryPopup;
