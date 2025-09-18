import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

const LearnVocabulary = () => {
  const [textInput, setTextInput] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [inputMethod, setInputMethod] = useState<'text' | 'file'>('text');
  const navigate = useNavigate();

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      if (file.type === 'text/plain' && file.size <= 2 * 1024 * 1024) { // 2MB limit
        setSelectedFile(file);
        setTextInput(''); // Clear textarea when a file is selected
        setError('');
      } else if (file.type !== 'text/plain') {
        setError('Lỗi: Vui lòng chỉ tải lên tệp có định dạng .txt.');
        setSelectedFile(null);
      } else {
        setError('Lỗi: Kích thước tệp không được vượt quá 2MB.');
        setSelectedFile(null);
      }
    }
  };

  const clearFile = () => {
    setSelectedFile(null);
    // This is a bit of a hack to clear the file input visually
    const fileInput = document.getElementById('fileUpload') as HTMLInputElement;
    if (fileInput) {
      fileInput.value = '';
    }
  }

  const handleTextChange = (event: React.ChangeEvent<HTMLTextAreaElement>) => {
    setTextInput(event.target.value);
    if (selectedFile) {
      clearFile();
    }
  }

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!textInput && !selectedFile) {
      setError('Vui lòng nhập văn bản hoặc tải lên một tệp để phân tích.');
      return;
    }

    setSubmitting(true);
    setError('');

    try {
      const token = localStorage.getItem('token');
      if (!token) {
        setError('Vui lòng đăng nhập để sử dụng tính năng này.');
        return;
      }

      if (selectedFile) {
        const formData = new FormData();
        formData.append('textFile', selectedFile);

        const res = await fetch('http://localhost:3000/api/text-analysis/upload', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`
          },
          body: formData
        });

        if (!res.ok) throw new Error('Lỗi server khi tải lên tệp');
        const data = await res.json();
        if (!data.success) throw new Error(data.message || 'Lỗi khi tải lên tệp');

        navigate('/ket-qua-phan-tich', {
          state: {
            textUploadId: data.data.textUploadId,
            content: `${data.data.contentLength} ký tự từ file`
          }
        });
      } else {
        const res = await fetch('http://localhost:3000/api/text-analysis/submit', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify({ content: textInput })
        });

        if (!res.ok) throw new Error('Lỗi server khi gửi nội dung');
        const data = await res.json();
        if (!data.success) throw new Error(data.message || 'Lỗi khi gửi nội dung');

        navigate('/ket-qua-phan-tich', {
          state: {
            textUploadId: data.data.textUploadId,
            content: textInput
          }
        });
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Có lỗi xảy ra';
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  // Drag and drop handlers
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      if (file.type === 'text/plain' && file.size <= 2 * 1024 * 1024) {
        setSelectedFile(file);
        setTextInput('');
        setError('');
        setInputMethod('file');
      } else {
        setError('Vui lòng chỉ tải lên tệp .txt với kích thước tối đa 2MB.');
      }
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[var(--color-primary-50)] via-[var(--bg-body)] to-[var(--color-primary-100)]">
      {/* Hero Section */}
      <div className="relative py-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto text-center">
          <div className="mb-6">
            <span className="inline-block px-4 py-2 bg-gradient-to-r from-blue-100 to-purple-100 rounded-full text-sm font-semibold text-[var(--text-secondary)] animate-fadeIn">
              🚀 Công cụ phân tích từ vựng thông minh
            </span>
          </div>
          
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-[var(--text-primary)] mb-6 animate-slideUp">
            <span className="text-[var(--text-primary)]">Phân tích từ vựng</span>
            <br />
            <span className="text-[var(--color-primary-600)] relative">
              thông minh
              <div className="absolute -bottom-2 left-0 w-full h-1 bg-gradient-to-r from-[var(--color-primary-400)] to-[var(--color-primary-600)] rounded-full animate-pulse"></div>
            </span>
          </h1>
          
          <p className="text-lg sm:text-xl text-[var(--text-secondary)] mb-12 max-w-3xl mx-auto animate-slideUp delay-200">
            Dán văn bản hoặc tải lên file để phân tích và phân loại từ vựng theo độ khó. 
            Hành trình nâng cao vốn từ của bạn bắt đầu từ đây! ✨
          </p>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
        {/* Input Method Toggle */}
        <div className="flex justify-center mb-8">
          <div className="bg-[var(--bg-card)] rounded-2xl p-2 shadow-lg border border-[var(--border-color)]">
            <button
              type="button"
              onClick={() => setInputMethod('text')}
              className={`px-6 py-3 rounded-xl font-semibold transition-all duration-300 ${
                inputMethod === 'text'
                  ? 'bg-[var(--color-primary-600)] text-white shadow-md'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <span className="mr-2">📝</span>
              Nhập văn bản
            </button>
            <button
              type="button"
              onClick={() => setInputMethod('file')}
              className={`px-6 py-3 rounded-xl font-semibold transition-all duration-300 ${
                inputMethod === 'file'
                  ? 'bg-[var(--color-primary-600)] text-white shadow-md'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <span className="mr-2">📄</span>
              Tải file
            </button>
          </div>
        </div>

        {/* Main Form */}
        <form onSubmit={handleSubmit} className="bg-[var(--bg-card)] rounded-3xl p-8 shadow-2xl border border-[var(--border-color)] animate-slideUp delay-300">
          {inputMethod === 'text' ? (
            /* Text Input */
            <div className="space-y-4">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-cyan-500 rounded-xl flex items-center justify-center">
                  <span className="text-white text-lg">📝</span>
                </div>
                <div>
                  <h3 className="font-bold text-[var(--text-primary)]">Nhập văn bản tiếng Anh</h3>
                  <p className="text-sm text-[var(--text-secondary)]">Dán đoạn văn bạn muốn phân tích từ vựng</p>
                </div>
              </div>
              
              <div className="relative">
                <textarea
                  value={textInput}
                  onChange={handleTextChange}
                  rows={10}
                  className="w-full p-6 border-2 border-[var(--border-color)] rounded-2xl focus:border-[var(--color-primary-400)] focus:ring-4 focus:ring-[var(--color-primary-100)] transition-all duration-300 resize-none text-[var(--text-primary)] placeholder-[var(--text-tertiary)] bg-[var(--bg-card)]"
                  placeholder="Ví dụ: The quick brown fox jumps over the lazy dog. This sentence contains every letter of the alphabet and is commonly used for typing practice..."
                />
                <div className="absolute bottom-4 right-4 text-sm text-[var(--text-tertiary)]">
                  {textInput.length} ký tự
                </div>
              </div>
            </div>
          ) : (
            /* File Upload */
            <div className="space-y-4">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 bg-gradient-to-r from-green-500 to-emerald-500 rounded-xl flex items-center justify-center">
                  <span className="text-white text-lg">📄</span>
                </div>
                <div>
                  <h3 className="font-bold text-[var(--text-primary)]">Tải lên file văn bản</h3>
                  <p className="text-sm text-[var(--text-secondary)]">Chọn file .txt với kích thước tối đa 2MB</p>
                </div>
              </div>

              {!selectedFile ? (
                <div
                  className={`relative border-2 border-dashed rounded-2xl p-12 text-center transition-all duration-300 cursor-pointer ${
                    dragActive
                      ? 'border-[var(--color-primary-400)] bg-[var(--color-primary-50)]'
                      : 'border-[var(--border-color)] bg-[var(--bg-surface)] hover:bg-[var(--bg-card)] hover:border-[var(--color-primary-300)]'
                  }`}
                  onDragEnter={handleDrag}
                  onDragLeave={handleDrag}
                  onDragOver={handleDrag}
                  onDrop={handleDrop}
                >
                  <input
                    id="fileUpload"
                    type="file"
                    accept=".txt,text/plain"
                    onChange={handleFileChange}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  />
                  
                  <div className="space-y-4">
                    <div className="w-16 h-16 bg-gradient-to-r from-blue-500 to-purple-500 rounded-2xl flex items-center justify-center mx-auto">
                      <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                      </svg>
                    </div>
                    
                    <div>
                      <p className="text-lg font-semibold text-[var(--text-secondary)]">
                        {dragActive ? 'Thả file vào đây' : 'Kéo thả file hoặc nhấn để chọn'}
                      </p>
                      <p className="text-sm text-[var(--text-tertiary)] mt-2">
                        Hỗ trợ file .TXT (tối đa 2MB)
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="bg-gradient-to-r from-green-50 to-emerald-50 border-2 border-green-200 rounded-2xl p-6">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-green-500 rounded-xl flex items-center justify-center">
                        <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                        </svg>
                      </div>
                      <div>
                        <p className="font-semibold text-[var(--text-primary)]">{selectedFile.name}</p>
                        <p className="text-sm text-[var(--text-secondary)]">{(selectedFile.size / 1024).toFixed(2)} KB</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={clearFile}
                      className="p-2 text-[var(--text-tertiary)] rounded-xl hover:bg-red-100 hover:text-red-600 transition-colors"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Error Message */}
          {error && (
            <div className="mt-6 bg-red-50 border-2 border-red-200 rounded-2xl p-4 animate-slideDown">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 bg-red-500 rounded-full flex items-center justify-center flex-shrink-0">
                  <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                  </svg>
                </div>
                <p className="text-red-700 font-medium">{error}</p>
              </div>
            </div>
          )}

          {/* Submit Button */}
          <div className="mt-8 text-center">
            <button
              type="submit"
              disabled={submitting || (!textInput && !selectedFile)}
              className="group relative inline-flex items-center gap-3 px-8 py-4 bg-gradient-to-r from-[var(--color-primary-600)] to-[var(--color-primary-700)] text-white font-bold text-lg rounded-2xl shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 transform hover:-translate-y-1"
            >
              {submitting ? (
                <>
                  <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  <span>Đang phân tích...</span>
                </>
              ) : (
                <>
                  <span className="text-2xl group-hover:animate-bounce">🔍</span>
                  <span>Phân tích từ vựng thông minh</span>
                  <svg className="w-5 h-5 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                  </svg>
                </>
              )}
            </button>
          </div>
        </form>

        {/* Features Section */}
        <div className="mt-16 grid grid-cols-1 md:grid-cols-3 gap-8">
          {[
            {
              icon: "🎯",
              title: "Phân loại thông minh",
              description: "Phân tích và phân loại từ vựng theo độ khó CEFR (A1-C2)",
              color: "from-red-500 to-pink-500"
            },
            {
              icon: "📊",
              title: "Thống kê chi tiết",
              description: "Xem thống kê từ vựng, tần suất xuất hiện và gợi ý học tập",
              color: "from-blue-500 to-cyan-500"
            },
            {
              icon: "💡",
              title: "Gợi ý học tập",
              description: "Nhận gợi ý cá nhân hóa để cải thiện vốn từ vựng hiệu quả",
              color: "from-green-500 to-emerald-500"
            }
          ].map((feature, index) => (
            <div
              key={index}
              className="group bg-[var(--bg-card)] rounded-2xl p-6 border border-[var(--border-color)] hover:shadow-lg transition-all duration-300 transform hover:-translate-y-1 animate-slideUp"
              style={{ animationDelay: `${(index + 4) * 100}ms` }}
            >
              <div className={`w-14 h-14 bg-gradient-to-r ${feature.color} rounded-2xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300`}>
                <span className="text-2xl">{feature.icon}</span>
              </div>
              <h3 className="font-bold text-[var(--text-primary)] mb-2">{feature.title}</h3>
              <p className="text-[var(--text-secondary)] text-sm leading-relaxed">{feature.description}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default LearnVocabulary;