import React, { useState, useRef, useEffect } from 'react';
import { Mic, MicOff, Play, RotateCcw, CheckCircle, AlertCircle, XCircle, Upload } from 'lucide-react';

interface PronunciationResult {
  scoreId: string;
  word: string;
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
  attempts: number;
  bestScore: number;
  createdAt: string;
}

interface PronunciationTips {
  word: string;
  phonetic: string;
  pronunciationTips: string[];
  commonMistakes: string[];
  practiceSentences: string[];
  difficultyLevel: 'beginner' | 'intermediate' | 'advanced';
  audioTips: string;
}

interface PronunciationPracticeProps {
  word: string;
  onResult?: (result: PronunciationResult) => void;
  onClose?: () => void;
}

const PronunciationPractice: React.FC<PronunciationPracticeProps> = ({ 
  word, 
  onResult, 
  onClose 
}) => {
  const [isRecording, setIsRecording] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [result, setResult] = useState<PronunciationResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [mediaRecorder, setMediaRecorder] = useState<MediaRecorder | null>(null);
  const [audioChunks, setAudioChunks] = useState<Blob[]>([]);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const [uploadMethod, setUploadMethod] = useState<'record' | 'upload'>('record');
  const [pronunciationTips, setPronunciationTips] = useState<PronunciationTips | null>(null);
  const [loadingTips, setLoadingTips] = useState(false);

  const audioRef = useRef<HTMLAudioElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Kiểm tra quyền truy cập microphone
  useEffect(() => {
    checkMicrophonePermission();
    loadPronunciationTips();
  }, [word]);

  // Lấy thông tin phát âm nâng cao
  const loadPronunciationTips = async () => {
    setLoadingTips(true);
    try {
      const token = localStorage.getItem('token');
      if (!token) return;

      const response = await fetch(`/api/pronunciation/tips?word=${encodeURIComponent(word)}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          setPronunciationTips(data.data);
        }
      }
    } catch (error) {
      console.error('Error loading pronunciation tips:', error);
    } finally {
      setLoadingTips(false);
    }
  };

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

    setIsProcessing(true);
    setError(null);

    try {
      console.log('🎤 Submitting pronunciation for word:', word);
      
      const audioBlob = audioChunks[0];
      const formData = new FormData();
      formData.append('word', word);
      formData.append('audio', audioBlob, 'pronunciation.webm');

      const token = localStorage.getItem('token');
      console.log('🔑 Token exists:', !!token);

      const response = await fetch('http://localhost:3000/api/pronunciation/score', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData
      });

      console.log('📡 Response status:', response.status);
      const data = await response.json();
      console.log('📊 Response data:', data);

      if (data.success) {
        console.log('✅ Pronunciation scored successfully:', data.data);
        setResult(data.data);
        onResult?.(data.data);
      } else {
        console.error('❌ Pronunciation scoring failed:', data.message);
        setError(data.message || 'Lỗi khi chấm điểm phát âm');
      }
    } catch (err: any) {
      console.error('❌ Network error:', err);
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
    <div className="fixed inset-0 bg-gradient-to-br from-blue-900 via-purple-900 to-indigo-900 bg-opacity-95 backdrop-blur-sm flex items-center justify-center z-50 animate-fadeIn">
      <div className="bg-white/95 backdrop-blur-md rounded-2xl p-4 sm:p-6 lg:p-8 max-w-2xl mx-2 sm:mx-4 max-h-[95vh] sm:max-h-[90vh] overflow-y-auto shadow-2xl border border-white/20 animate-slideUp">
        {/* Header */}
        <div className="flex justify-between items-center mb-6 sm:mb-8">
          <div className="flex items-center gap-2 sm:gap-3 flex-1 min-w-0">
            <div className="w-10 h-10 sm:w-12 sm:h-12 bg-gradient-to-r from-blue-500 to-purple-600 rounded-xl flex items-center justify-center flex-shrink-0">
              <Mic className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="text-lg sm:text-2xl font-bold text-gray-800 truncate">
                Luyện phát âm
              </h2>
              <p className="text-blue-600 font-semibold text-sm sm:text-lg truncate">{word}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 sm:w-10 sm:h-10 bg-gray-100 hover:bg-gray-200 rounded-full flex items-center justify-center text-gray-500 hover:text-gray-700 transition-all duration-200 flex-shrink-0"
          >
            <XCircle className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>
        </div>

        {/* Method Selection */}
        {!result && (
          <div className="mb-6 sm:mb-8">
            <div className="flex gap-2 sm:gap-3 mb-4 sm:mb-6">
              <button
                onClick={() => setUploadMethod('record')}
                className={`flex items-center gap-1 sm:gap-2 px-3 sm:px-6 py-2 sm:py-3 rounded-xl font-medium transition-all duration-200 text-sm sm:text-base ${
                  uploadMethod === 'record' 
                    ? 'bg-gradient-to-r from-blue-500 to-purple-600 text-white shadow-lg shadow-blue-500/25' 
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                <Mic className="w-4 h-4 sm:w-5 sm:h-5" />
                <span className="hidden sm:inline">Ghi âm</span>
                <span className="sm:hidden">Mic</span>
              </button>
              <button
                onClick={() => setUploadMethod('upload')}
                className={`flex items-center gap-1 sm:gap-2 px-3 sm:px-6 py-2 sm:py-3 rounded-xl font-medium transition-all duration-200 text-sm sm:text-base ${
                  uploadMethod === 'upload' 
                    ? 'bg-gradient-to-r from-blue-500 to-purple-600 text-white shadow-lg shadow-blue-500/25' 
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                <Upload className="w-4 h-4 sm:w-5 sm:h-5" />
                <span className="hidden sm:inline">Upload File</span>
                <span className="sm:hidden">File</span>
              </button>
            </div>
          </div>
        )}

        {/* Recording/Upload Section */}
        {!result && (
          <div className="text-center mb-8">
            {uploadMethod === 'record' ? (
              <>
                <div className="mb-6">
                  <div className="bg-gradient-to-r from-blue-50 to-purple-50 rounded-2xl p-6 border border-blue-100">
                    <p className="text-gray-700 text-lg font-medium mb-2">
                      🎤 Sẵn sàng ghi âm
                    </p>
                    <p className="text-gray-600">
                      Nhấn nút bên dưới để bắt đầu ghi âm phát âm từ <span className="font-semibold text-blue-600">"{word}"</span>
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
                  <div className="bg-gradient-to-r from-green-50 to-blue-50 rounded-2xl p-6 border border-green-100">
                    <p className="text-gray-700 text-lg font-medium mb-2">
                      📁 Upload file audio
                    </p>
                    <p className="text-gray-600">
                      Chọn file audio để chấm điểm phát âm từ <span className="font-semibold text-green-600">"{word}"</span>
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
                <div className="bg-gradient-to-r from-purple-50 to-pink-50 rounded-2xl p-4 border border-purple-100">
                  <p className="text-sm text-gray-700 font-medium mb-3 text-center">🎵 Bản ghi âm của bạn</p>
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

        {/* Pronunciation Tips Section */}
        {pronunciationTips && !result && (
          <div className="space-y-6">
            <div className="text-center">
              <h3 className="text-2xl font-bold text-gray-900 mb-2">💡 Mẹo phát âm</h3>
              <p className="text-gray-600">Hướng dẫn chi tiết để phát âm từ <span className="font-semibold text-blue-600">"{word}"</span> tốt hơn</p>
            </div>

            {/* Pronunciation Tips */}
            <div className="grid md:grid-cols-2 gap-6">
              {/* Tips */}
              <div className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-2xl p-6 border border-green-100">
                <h4 className="text-lg font-bold text-green-800 mb-4 flex items-center gap-2">
                  <span className="text-2xl">🎯</span>
                  Mẹo phát âm
                </h4>
                <ul className="space-y-3">
                  {pronunciationTips.pronunciationTips.map((tip, index) => (
                    <li key={index} className="flex items-start gap-3">
                      <span className="w-6 h-6 bg-green-500 text-white rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0 mt-0.5">
                        {index + 1}
                      </span>
                      <span className="text-gray-700 text-sm leading-relaxed">{tip}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Common Mistakes */}
              <div className="bg-gradient-to-br from-red-50 to-pink-50 rounded-2xl p-6 border border-red-100">
                <h4 className="text-lg font-bold text-red-800 mb-4 flex items-center gap-2">
                  <span className="text-2xl">⚠️</span>
                  Lỗi thường gặp
                </h4>
                <ul className="space-y-3">
                  {pronunciationTips.commonMistakes.map((mistake, index) => (
                    <li key={index} className="flex items-start gap-3">
                      <span className="w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0 mt-0.5">
                        {index + 1}
                      </span>
                      <span className="text-gray-700 text-sm leading-relaxed">{mistake}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Practice Sentences */}
            <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-2xl p-6 border border-blue-100">
              <h4 className="text-lg font-bold text-blue-800 mb-4 flex items-center gap-2">
                <span className="text-2xl">📝</span>
                Câu luyện tập
              </h4>
              <div className="space-y-3">
                {pronunciationTips.practiceSentences.map((sentence, index) => (
                  <div key={index} className="bg-white/60 rounded-xl p-4 border border-blue-200">
                    <p className="text-gray-800 italic">"{sentence}"</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Audio Tips */}
            <div className="bg-gradient-to-br from-purple-50 to-pink-50 rounded-2xl p-6 border border-purple-100">
              <h4 className="text-lg font-bold text-purple-800 mb-4 flex items-center gap-2">
                <span className="text-2xl">🎤</span>
                Mẹo ghi âm
              </h4>
              <p className="text-gray-700 leading-relaxed">{pronunciationTips.audioTips}</p>
            </div>
          </div>
        )}

        {/* Results Section */}
        {result && (
          <div className="space-y-6">
            {/* Overall Score */}
            <div className="text-center p-8 bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50 rounded-3xl border border-blue-100 shadow-lg">
              <div className="flex justify-center items-center gap-3 mb-4">
                {getRatingIcon(result.overallRating)}
                <span className={`text-xl font-bold ${getRatingColor(result.overallRating)}`}>
                  {getRatingText(result.overallRating)}
                </span>
              </div>
              <div className="text-5xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent mb-4">
                {result.accuracy}%
              </div>
              <div className="grid grid-cols-3 gap-4 text-sm">
                <div className="bg-white/60 rounded-xl p-3">
                  <p className="text-gray-600">Lần thử</p>
                  <p className="font-bold text-gray-800">{result.attempts}</p>
                </div>
                <div className="bg-white/60 rounded-xl p-3">
                  <p className="text-gray-600">Tốt nhất</p>
                  <p className="font-bold text-gray-800">{result.bestScore}%</p>
                </div>
              </div>
            </div>

            {/* Transcript */}
            <div className="p-6 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-2xl border border-blue-100">
              <div className="flex items-center gap-2 mb-3">
                <div className="w-8 h-8 bg-blue-500 rounded-lg flex items-center justify-center">
                  <span className="text-white text-sm">🎯</span>
                </div>
                <h4 className="font-bold text-blue-800 text-lg">Từ được nhận diện</h4>
              </div>
              <p className="text-blue-700 text-lg font-medium bg-white/60 rounded-xl p-4">"{result.transcript}"</p>
            </div>

            {/* Feedback */}
            <div className="p-6 bg-gradient-to-r from-yellow-50 to-orange-50 rounded-2xl border border-yellow-100">
              <div className="flex items-center gap-2 mb-3">
                <div className="w-8 h-8 bg-yellow-500 rounded-lg flex items-center justify-center">
                  <span className="text-white text-sm">💡</span>
                </div>
                <h4 className="font-bold text-yellow-800 text-lg">Gợi ý cải thiện</h4>
              </div>
              <p className="text-yellow-700 bg-white/60 rounded-xl p-4 leading-relaxed">{result.feedback}</p>
            </div>

            {/* Pronunciation Details */}
            {result.pronunciationDetails && (
              <div className="p-6 bg-gradient-to-r from-green-50 to-emerald-50 rounded-2xl border border-green-100">
                <div className="flex items-center gap-2 mb-4">
                  <div className="w-8 h-8 bg-green-500 rounded-lg flex items-center justify-center">
                    <span className="text-white text-sm">📊</span>
                  </div>
                  <h4 className="font-bold text-green-800 text-lg">Chi tiết phát âm</h4>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {result.pronunciationDetails.stress && (
                    <div className="bg-white/60 rounded-xl p-4">
                      <p className="font-semibold text-green-700 mb-1">Trọng âm</p>
                      <p className="text-gray-700">{result.pronunciationDetails.stress}</p>
                    </div>
                  )}
                  {result.pronunciationDetails.rhythm && (
                    <div className="bg-white/60 rounded-xl p-4">
                      <p className="font-semibold text-green-700 mb-1">Nhịp điệu</p>
                      <p className="text-gray-700">{result.pronunciationDetails.rhythm}</p>
                    </div>
                  )}
                  {result.pronunciationDetails.intonation && (
                    <div className="bg-white/60 rounded-xl p-4">
                      <p className="font-semibold text-green-700 mb-1">Ngữ điệu</p>
                      <p className="text-gray-700">{result.pronunciationDetails.intonation}</p>
                    </div>
                  )}
                  {result.pronunciationDetails.phonemes && result.pronunciationDetails.phonemes.length > 0 && (
                    <div className="bg-white/60 rounded-xl p-4 md:col-span-2">
                      <p className="font-semibold text-green-700 mb-1">Âm vị cần chú ý</p>
                      <p className="text-gray-700">{result.pronunciationDetails.phonemes.join(', ')}</p>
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
          <div className="mt-6 p-6 bg-gradient-to-r from-red-50 to-pink-50 border border-red-200 rounded-2xl">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-red-500 rounded-lg flex items-center justify-center">
                <XCircle className="w-5 h-5 text-white" />
              </div>
              <p className="text-red-700 font-medium">{error}</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default PronunciationPractice;
