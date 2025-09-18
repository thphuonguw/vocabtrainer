import React, { useState, useRef, useEffect } from 'react';
import { Mic, MicOff, Play, RotateCcw, CheckCircle, AlertCircle, XCircle, Upload, RefreshCw, BookOpen } from 'lucide-react';

interface ParagraphResult {
  scoreId: string;
  paragraph: string;
  accuracy: number;
  transcript: string;
  confidence: number;
  feedback: string;
  overallRating: 'excellent' | 'good' | 'needs_improvement' | 'poor';
  pronunciationDetails: {
    phonemes?: string[];
    stress?: string;
    rhythm?: string;
    intonation?: string;
    wordTimestamps?: Array<{
      word: string;
      start: number;
      end: number;
      confidence: number;
    }>;
  };
  createdAt: string;
}

interface ParagraphPracticeProps {
  onClose?: () => void;
  embedded?: boolean; // render inline instead of modal
}

const ParagraphPronunciationPractice: React.FC<ParagraphPracticeProps> = ({ onClose, embedded = false }) => {
  const [isRecording, setIsRecording] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [result, setResult] = useState<ParagraphResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [mediaRecorder, setMediaRecorder] = useState<MediaRecorder | null>(null);
  const [audioChunks, setAudioChunks] = useState<Blob[]>([]);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const [uploadMethod, setUploadMethod] = useState<'record' | 'upload'>('record');
  const [paragraph, setParagraph] = useState<string>('');
  const [topic, setTopic] = useState<string>('');
  const [difficulty, setDifficulty] = useState<'beginner' | 'intermediate' | 'advanced'>('intermediate');
  const [length, setLength] = useState<'short' | 'medium' | 'long'>('short');

  const audioRef = useRef<HTMLAudioElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Kiểm tra quyền truy cập microphone
  useEffect(() => {
    checkMicrophonePermission();
  }, []);

  const checkMicrophonePermission = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach(track => track.stop());
      setHasPermission(true);
    } catch (err) {
      setHasPermission(false);
      setError('Không có quyền truy cập microphone. Vui lòng cấp quyền để sử dụng tính năng này.');
    }
  };

  const generateParagraph = async () => {
    setIsGenerating(true);
    setError(null);
    setResult(null);
    setParagraph('');

    try {
      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:3000/api/pronunciation/generate-paragraph', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          topic: topic || 'cuộc sống hàng ngày',
          difficulty,
          length
        })
      });

      const data = await response.json();

      if (data.success) {
        setParagraph(data.data.paragraph);
      } else {
        setError(data.message || 'Lỗi khi tạo đoạn văn');
      }
    } catch (err: any) {
      setError('Lỗi kết nối: ' + err.message);
    } finally {
      setIsGenerating(false);
    }
  };

  const startRecording = async () => {
    try {
      setError(null);
      setResult(null);
      setAudioChunks([]);
      setAudioUrl(null);

      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          sampleRate: 48000
        } 
      });

      const recorder = new MediaRecorder(stream, {
        mimeType: 'audio/webm;codecs=opus'
      });

      const chunks: Blob[] = [];
      
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunks.push(event.data);
        }
      };

      recorder.onstop = () => {
        const audioBlob = new Blob(chunks, { type: 'audio/webm' });
        setAudioChunks(chunks);
        const url = URL.createObjectURL(audioBlob);
        setAudioUrl(url);
        stream.getTracks().forEach(track => track.stop());
      };

      recorder.start();
      setMediaRecorder(recorder);
      setIsRecording(true);
    } catch (err: any) {
      setError('Không thể bắt đầu ghi âm: ' + err.message);
    }
  };

  const stopRecording = () => {
    if (mediaRecorder && isRecording) {
      mediaRecorder.stop();
      setIsRecording(false);
      setMediaRecorder(null);
    }
  };

  const playRecording = () => {
    if (audioUrl && audioRef.current) {
      audioRef.current.play();
    }
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      if (!file.type.startsWith('audio/')) {
        setError('Vui lòng chọn file audio hợp lệ');
        return;
      }
      
      setError(null);
      setResult(null);
      setAudioChunks([file]);
      const url = URL.createObjectURL(file);
      setAudioUrl(url);
    }
  };

  const submitAudio = async () => {
    if (audioChunks.length === 0) {
      setError('Vui lòng ghi âm hoặc upload file audio trước khi gửi');
      return;
    }

    if (!paragraph) {
      setError('Vui lòng tạo đoạn văn trước khi chấm điểm');
      return;
    }

    setIsProcessing(true);
    setError(null);

    try {
      const audioBlob = audioChunks[0];
      const formData = new FormData();
      formData.append('paragraph', paragraph);
      formData.append('audio', audioBlob, 'pronunciation.webm');

      const token = localStorage.getItem('token');
      const response = await fetch('http://localhost:3000/api/pronunciation/score-paragraph', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData
      });

      const data = await response.json();

      if (data.success) {
        setResult(data.data);
      } else {
        setError(data.message || 'Lỗi khi chấm điểm phát âm');
      }
    } catch (err: any) {
      setError('Lỗi kết nối: ' + err.message);
    } finally {
      setIsProcessing(false);
    }
  };

  const resetPractice = () => {
    setResult(null);
    setError(null);
    setAudioChunks([]);
    setAudioUrl(null);
    setParagraph('');
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const getRatingColor = (rating: string) => {
    switch (rating) {
      case 'excellent': return 'text-green-600';
      case 'good': return 'text-blue-600';
      case 'needs_improvement': return 'text-yellow-600';
      case 'poor': return 'text-red-600';
      default: return 'text-gray-600';
    }
  };

  const getRatingIcon = (rating: string) => {
    switch (rating) {
      case 'excellent': return <CheckCircle className="w-5 h-5 text-green-600" />;
      case 'good': return <CheckCircle className="w-5 h-5 text-blue-600" />;
      case 'needs_improvement': return <AlertCircle className="w-5 h-5 text-yellow-600" />;
      case 'poor': return <XCircle className="w-5 h-5 text-red-600" />;
      default: return <AlertCircle className="w-5 h-5 text-gray-600" />;
    }
  };

  const getRatingText = (rating: string) => {
    switch (rating) {
      case 'excellent': return 'Xuất sắc';
      case 'good': return 'Tốt';
      case 'needs_improvement': return 'Cần cải thiện';
      case 'poor': return 'Cần luyện tập nhiều';
      default: return 'Chưa đánh giá';
    }
  };

  if (hasPermission === false && uploadMethod === 'record') {
    if (embedded) {
      return (
        <div className="p-4 sm:p-6 bg-[var(--bg-card)] border border-[var(--border-color)] rounded-2xl">
          <div className="text-center">
            <XCircle className="w-12 h-12 text-red-500 mx-auto mb-3" />
            <h3 className="text-lg font-semibold mb-2 text-[var(--text-primary)]">Không có quyền truy cập microphone</h3>
            <p className="text-[var(--text-secondary)] mb-4">Vui lòng cấp quyền microphone hoặc dùng tính năng upload file.</p>
            <div className="flex gap-2 justify-center">
              <button onClick={() => setUploadMethod('upload')} className="px-4 py-2 btn btn-primary">Upload File</button>
            </div>
          </div>
        </div>
      );
    }
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white rounded-lg p-6 max-w-md mx-4">
          <div className="text-center">
            <XCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
            <h3 className="text-lg font-semibold mb-2">Không có quyền truy cập microphone</h3>
            <p className="text-gray-600 mb-4">
              Vui lòng cấp quyền truy cập microphone hoặc sử dụng tính năng upload file.
            </p>
            <div className="flex gap-2 justify-center">
              <button
                onClick={() => setUploadMethod('upload')}
                className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
              >
                Upload File
              </button>
              <button
                onClick={onClose}
                className="px-4 py-2 bg-gray-500 text-white rounded hover:bg-gray-600"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={embedded ? '' : "fixed inset-0 bg-gradient-to-br from-indigo-900 via-purple-900 to-pink-900 bg-opacity-95 backdrop-blur-sm flex items-center justify-center z-50 animate-fadeIn"}>
      <div className={embedded ? "bg-[var(--bg-card)] rounded-2xl p-4 sm:p-6 lg:p-8 max-w-5xl mx-auto border border-[var(--border-color)] shadow" : "bg-white/95 backdrop-blur-md rounded-2xl sm:rounded-3xl p-4 sm:p-6 lg:p-8 max-w-5xl mx-2 sm:mx-4 max-h-[95vh] sm:max-h-[90vh] overflow-y-auto shadow-2xl border border-white/20 animate-slideUp"}>
        {/* Header */}
        <div className="flex justify-between items-center mb-6 sm:mb-8">
          <div className="flex items-center gap-2 sm:gap-4 flex-1 min-w-0">
            <div className="w-10 h-10 sm:w-14 sm:h-14 bg-gradient-to-r from-indigo-500 to-purple-600 rounded-xl sm:rounded-2xl flex items-center justify-center flex-shrink-0">
              <BookOpen className="w-5 h-5 sm:w-8 sm:h-8 text-white" />
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="text-lg sm:text-2xl lg:text-3xl font-bold text-[var(--text-primary)] truncate">
                Luyện phát âm đoạn văn
              </h2>
              <p className="text-[var(--text-secondary)] font-medium text-sm sm:text-base truncate">Tạo nội dung và luyện tập thông minh</p>
            </div>
          </div>
          {!embedded && (
            <button
              onClick={onClose}
              className="w-8 h-8 sm:w-12 sm:h-12 bg-gray-100 hover:bg-gray-200 rounded-xl sm:rounded-2xl flex items-center justify-center text-gray-500 hover:text-gray-700 transition-all duration-200 flex-shrink-0"
            >
              <XCircle className="w-4 h-4 sm:w-6 sm:h-6" />
            </button>
          )}
        </div>

        {/* Paragraph Generation Section */}
        {!paragraph && !result && (
          <div className="mb-6 sm:mb-8 p-4 sm:p-6 lg:p-8 bg-[var(--bg-card)] rounded-2xl sm:rounded-3xl border border-[var(--border-color)] shadow">
            <div className="flex items-center gap-2 sm:gap-3 mb-4 sm:mb-6">
              <div className="w-8 h-8 sm:w-10 sm:h-10 bg-blue-500 rounded-lg sm:rounded-xl flex items-center justify-center">
                <span className="text-white text-sm sm:text-lg">✨</span>
              </div>
              <h3 className="text-lg sm:text-2xl font-bold text-[var(--text-primary)]">Tạo đoạn văn luyện tập</h3>
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 mb-6 sm:mb-8">
              <div>
                <label className="block text-sm font-semibold text-[var(--text-secondary)] mb-3">🎯 Chủ đề</label>
                <input
                  type="text"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="Ví dụ: cuộc sống hàng ngày, du lịch, công việc..."
                  className="w-full px-4 py-3 border border-[var(--border-color)] bg-[var(--bg-surface)] text-[var(--text-primary)] rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
                />
              </div>
              
              <div>
                <label className="block text-sm font-semibold text-[var(--text-secondary)] mb-3">📊 Độ khó</label>
                <select
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value as any)}
                  className="w-full px-4 py-3 border border-[var(--border-color)] bg-[var(--bg-surface)] text-[var(--text-primary)] rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
                >
                  <option value="beginner">Cơ bản</option>
                  <option value="intermediate">Trung bình</option>
                  <option value="advanced">Nâng cao</option>
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-semibold text-[var(--text-secondary)] mb-3">📏 Độ dài</label>
                <select
                  value={length}
                  onChange={(e) => setLength(e.target.value as any)}
                  className="w-full px-4 py-3 border border-[var(--border-color)] bg-[var(--bg-surface)] text-[var(--text-primary)] rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all duration-200"
                >
                  <option value="short">Ngắn (2-3 câu)</option>
                  <option value="medium">Trung bình (4-5 câu)</option>
                  <option value="long">Dài (6-8 câu)</option>
                </select>
              </div>
            </div>
            
            <button
              onClick={generateParagraph}
              disabled={isGenerating}
              className="flex items-center gap-3 px-8 py-4 bg-gradient-to-r from-blue-500 to-purple-600 text-white rounded-2xl hover:from-blue-600 hover:to-purple-700 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-blue-500/25 transition-all duration-200 transform hover:scale-105 font-semibold text-lg"
            >
              {isGenerating ? (
                <>
                  <RefreshCw className="w-6 h-6 animate-spin" />
                  <span>Đang tạo...</span>
                </>
              ) : (
                <>
                  <BookOpen className="w-6 h-6" />
                  <span>🚀 Tạo đoạn văn</span>
                </>
              )}
            </button>
          </div>
        )}

        {/* Generated Paragraph */}
        {paragraph && !result && (
          <div className="mb-8 p-8 bg-[var(--bg-card)] rounded-3xl border border-[var(--border-color)] shadow">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-green-500 rounded-xl flex items-center justify-center">
                  <span className="text-white text-lg">📝</span>
                </div>
                <h3 className="text-2xl font-bold text-[var(--text-primary)]">Đoạn văn luyện tập</h3>
              </div>
              <button
                onClick={generateParagraph}
                className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-green-500 to-emerald-600 text-white rounded-xl hover:from-green-600 hover:to-emerald-700 shadow-lg shadow-green-500/25 transition-all duration-200 transform hover:scale-105 font-semibold"
              >
                <RefreshCw className="w-5 h-5" />
                Tạo đoạn văn khác
              </button>
            </div>
            <div className="bg-[var(--bg-surface)] rounded-2xl p-6 border border-[var(--border-color)]">
              <p className="text-[var(--text-primary)] text-xl leading-relaxed font-medium">{paragraph}</p>
            </div>
          </div>
        )}

        {/* Method Selection */}
        {paragraph && !result && (
          <div className="mb-8">
            <div className="flex gap-4 mb-6">
              <button
                onClick={() => setUploadMethod('record')}
                className={`flex items-center gap-3 px-6 py-4 rounded-2xl font-semibold transition-all duration-200 ${
                  uploadMethod === 'record' 
                    ? 'bg-gradient-to-r from-blue-500 to-purple-600 text-white shadow-lg shadow-blue-500/25' 
                    : 'bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-color)]'
                }`}
              >
                <Mic className="w-5 h-5" />
                Ghi âm
              </button>
              <button
                onClick={() => setUploadMethod('upload')}
                className={`flex items-center gap-3 px-6 py-4 rounded-2xl font-semibold transition-all duration-200 ${
                  uploadMethod === 'upload' 
                    ? 'bg-gradient-to-r from-blue-500 to-purple-600 text-white shadow-lg shadow-blue-500/25' 
                    : 'bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-color)]'
                }`}
              >
                <Upload className="w-5 h-5" />
                Upload File
              </button>
            </div>
          </div>
        )}

        {/* Recording/Upload Section */}
        {paragraph && !result && (
          <div className="text-center mb-8">
            {uploadMethod === 'record' ? (
              <>
                <div className="mb-6">
                  <div className="bg-[var(--bg-card)] rounded-2xl p-6 border border-[var(--border-color)]">
                    <p className="text-[var(--text-primary)] text-lg font-medium mb-2">
                      🎤 Sẵn sàng ghi âm đoạn văn
                    </p>
                    <p className="text-[var(--text-secondary)]">
                      Nhấn nút bên dưới để bắt đầu ghi âm đọc đoạn văn
                    </p>
                  </div>
                </div>

                <div className="flex justify-center items-center gap-4 mb-6">
                  {!isRecording ? (
                    <button
                      onClick={startRecording}
                      disabled={isProcessing}
                      className="flex items-center gap-3 px-8 py-4 bg-gradient-to-r from-red-500 to-pink-600 text-white rounded-2xl hover:from-red-600 hover:to-pink-700 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-red-500/25 transition-all duration-200 transform hover:scale-105"
                    >
                      <Mic className="w-6 h-6" />
                      <span className="font-semibold">Bắt đầu ghi âm</span>
                    </button>
                  ) : (
                    <button
                      onClick={stopRecording}
                      className="flex items-center gap-3 px-8 py-4 bg-gradient-to-r from-gray-500 to-gray-600 text-white rounded-2xl hover:from-gray-600 hover:to-gray-700 shadow-lg shadow-gray-500/25 transition-all duration-200 transform hover:scale-105"
                    >
                      <MicOff className="w-6 h-6" />
                      <span className="font-semibold">Dừng ghi âm</span>
                    </button>
                  )}
                </div>
              </>
            ) : (
              <>
                <div className="mb-6">
                  <div className="bg-[var(--bg-card)] rounded-2xl p-6 border border-[var(--border-color)]">
                    <p className="text-[var(--text-primary)] text-lg font-medium mb-2">
                      📁 Upload file audio
                    </p>
                    <p className="text-[var(--text-secondary)]">
                      Chọn file audio để chấm điểm phát âm đoạn văn
                    </p>
                  </div>
                </div>

                <div className="flex justify-center mb-6">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="audio/*"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="flex items-center gap-3 px-8 py-4 bg-gradient-to-r from-green-500 to-blue-600 text-white rounded-2xl hover:from-green-600 hover:to-blue-700 shadow-lg shadow-green-500/25 transition-all duration-200 transform hover:scale-105"
                  >
                    <Upload className="w-6 h-6" />
                    <span className="font-semibold">Chọn File Audio</span>
                  </button>
                </div>
              </>
            )}

            {/* Audio Playback */}
            {audioUrl && (
              <div className="mb-6">
                <div className="bg-[var(--bg-card)] rounded-2xl p-4 border border-[var(--border-color)]">
                  <p className="text-sm text-[var(--text-primary)] font-medium mb-3 text-center">🎵 Bản ghi âm của bạn</p>
                  <div className="flex justify-center items-center gap-3">
                    <button
                      onClick={playRecording}
                      className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-purple-500 to-pink-600 text-white rounded-xl hover:from-purple-600 hover:to-pink-700 shadow-lg shadow-purple-500/25 transition-all duration-200 transform hover:scale-105"
                    >
                      <Play className="w-5 h-5" />
                      <span className="font-medium">Phát lại</span>
                    </button>
                    <audio ref={audioRef} src={audioUrl} />
                  </div>
                </div>
              </div>
            )}

            {/* Submit Button */}
            {audioChunks.length > 0 && (
              <button
                onClick={submitAudio}
                disabled={isProcessing}
                className="px-8 py-4 bg-gradient-to-r from-green-500 to-emerald-600 text-white rounded-2xl hover:from-green-600 hover:to-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-green-500/25 transition-all duration-200 transform hover:scale-105 font-semibold text-lg"
              >
                {isProcessing ? (
                  <div className="flex items-center gap-2">
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    Đang xử lý...
                  </div>
                ) : (
                  '🚀 Gửi để chấm điểm'
                )}
              </button>
            )}
          </div>
        )}

        {/* Results Section */}
        {result && (
          <div className="space-y-6">
            {/* Overall Score */}
            <div className="text-center p-8 bg-[var(--bg-card)] rounded-3xl border border-[var(--border-color)] shadow">
              <div className="flex justify-center items-center gap-3 mb-4">
                {getRatingIcon(result.overallRating)}
                <span className={`text-xl font-bold ${getRatingColor(result.overallRating)}`}>
                  {getRatingText(result.overallRating)}
                </span>
              </div>
              <div className="text-5xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent mb-4">
                {result.accuracy}%
              </div>
            </div>

            {/* Original Paragraph */}
            <div className="p-6 bg-[var(--bg-card)] rounded-2xl border border-[var(--border-color)]">
              <div className="flex items-center gap-2 mb-3">
                <div className="w-8 h-8 bg-blue-500 rounded-lg flex items-center justify-center">
                  <span className="text-white text-sm">📝</span>
                </div>
                <h4 className="font-bold text-blue-800 text-lg">Đoạn văn gốc</h4>
              </div>
              <p className="text-[var(--text-primary)] text-lg font-medium bg-[var(--bg-surface)] rounded-xl p-4">{result.paragraph}</p>
            </div>

            {/* Transcript */}
            <div className="p-6 bg-[var(--bg-card)] rounded-2xl border border-[var(--border-color)]">
              <div className="flex items-center gap-2 mb-3">
                <div className="w-8 h-8 bg-green-500 rounded-lg flex items-center justify-center">
                  <span className="text-white text-sm">🎯</span>
                </div>
                <h4 className="font-bold text-green-800 text-lg">Đoạn văn được nhận diện</h4>
              </div>
              <p className="text-[var(--text-primary)] text-lg font-medium bg-[var(--bg-surface)] rounded-xl p-4">"{result.transcript}"</p>
            </div>

            {/* Feedback */}
            <div className="p-6 bg-[var(--bg-card)] rounded-2xl border border-[var(--border-color)]">
              <div className="flex items-center gap-2 mb-3">
                <div className="w-8 h-8 bg-yellow-500 rounded-lg flex items-center justify-center">
                  <span className="text-white text-sm">💡</span>
                </div>
                <h4 className="font-bold text-yellow-800 text-lg">Gợi ý cải thiện</h4>
              </div>
              <p className="text-[var(--text-primary)] bg-[var(--bg-surface)] rounded-xl p-4 leading-relaxed">{result.feedback}</p>
            </div>

            {/* Pronunciation Details */}
            {result.pronunciationDetails && (
              <div className="p-6 bg-gradient-to-r from-purple-50 to-pink-50 rounded-2xl border border-purple-100">
                <div className="flex items-center gap-2 mb-4">
                  <div className="w-8 h-8 bg-purple-500 rounded-lg flex items-center justify-center">
                    <span className="text-white text-sm">📊</span>
                  </div>
                  <h4 className="font-bold text-purple-800 text-lg">Chi tiết phát âm</h4>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {result.pronunciationDetails.stress && (
                    <div className="bg-[var(--bg-surface)] rounded-xl p-4">
                      <p className="font-semibold text-[var(--text-primary)] mb-1">Trọng âm</p>
                      <p className="text-[var(--text-secondary)]">{result.pronunciationDetails.stress}</p>
                    </div>
                  )}
                  {result.pronunciationDetails.rhythm && (
                    <div className="bg-[var(--bg-surface)] rounded-xl p-4">
                      <p className="font-semibold text-[var(--text-primary)] mb-1">Nhịp điệu</p>
                      <p className="text-[var(--text-secondary)]">{result.pronunciationDetails.rhythm}</p>
                    </div>
                  )}
                  {result.pronunciationDetails.intonation && (
                    <div className="bg-[var(--bg-surface)] rounded-xl p-4">
                      <p className="font-semibold text-[var(--text-primary)] mb-1">Ngữ điệu</p>
                      <p className="text-[var(--text-secondary)]">{result.pronunciationDetails.intonation}</p>
                    </div>
                  )}
                  {result.pronunciationDetails.phonemes && result.pronunciationDetails.phonemes.length > 0 && (
                    <div className="bg-[var(--bg-surface)] rounded-xl p-4 md:col-span-2">
                      <p className="font-semibold text-[var(--text-primary)] mb-1">Âm vị cần chú ý</p>
                      <p className="text-[var(--text-secondary)]">{result.pronunciationDetails.phonemes.join(', ')}</p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex justify-center gap-4">
              <button
                onClick={resetPractice}
                className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-blue-500 to-purple-600 text-white rounded-xl hover:from-blue-600 hover:to-purple-700 shadow-lg shadow-blue-500/25 transition-all duration-200 transform hover:scale-105 font-semibold"
              >
                <RotateCcw className="w-5 h-5" />
                Luyện lại
              </button>
              <button
                onClick={onClose}
                className="px-6 py-3 bg-gradient-to-r from-gray-500 to-gray-600 text-white rounded-xl hover:from-gray-600 hover:to-gray-700 shadow-lg shadow-gray-500/25 transition-all duration-200 transform hover:scale-105 font-semibold"
              >
                Đóng
              </button>
            </div>
          </div>
        )}

        {/* Error Message */}
        {error && (
          <div className="mt-6 p-6 bg-[var(--bg-card)] border border-[var(--border-color)] rounded-2xl">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-red-500 rounded-lg flex items-center justify-center">
                <XCircle className="w-5 h-5 text-white" />
              </div>
              <p className="text-red-500 font-medium">{error}</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ParagraphPronunciationPractice;
