"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
Object.defineProperty(exports, "__esModule", { value: true });
const react_1 = __importStar(require("react"));
const react_router_dom_1 = require("react-router-dom");
const LearnVocabulary = () => {
    const [textInput, setTextInput] = (0, react_1.useState)('');
    const [selectedFile, setSelectedFile] = (0, react_1.useState)(null);
    const [error, setError] = (0, react_1.useState)('');
    const [submitting, setSubmitting] = (0, react_1.useState)(false);
    const navigate = (0, react_router_dom_1.useNavigate)();
    const handleFileChange = (event) => {
        var _a;
        const file = (_a = event.target.files) === null || _a === void 0 ? void 0 : _a[0];
        if (file) {
            if (file.type === 'text/plain' && file.size <= 2 * 1024 * 1024) { // 2MB limit
                setSelectedFile(file);
                setTextInput(''); // Clear textarea when a file is selected
                setError('');
            }
            else if (file.type !== 'text/plain') {
                setError('Lỗi: Vui lòng chỉ tải lên tệp có định dạng .txt.');
                setSelectedFile(null);
            }
            else {
                setError('Lỗi: Kích thước tệp không được vượt quá 2MB.');
                setSelectedFile(null);
            }
        }
    };
    const clearFile = () => {
        setSelectedFile(null);
        // This is a bit of a hack to clear the file input visually
        const fileInput = document.getElementById('fileUpload');
        if (fileInput) {
            fileInput.value = '';
        }
    };
    const handleTextChange = (event) => {
        setTextInput(event.target.value);
        if (selectedFile) {
            clearFile();
        }
    };
    const handleSubmit = (event) => __awaiter(void 0, void 0, void 0, function* () {
        event.preventDefault();
        if (!textInput && !selectedFile) {
            setError('Vui lòng nhập văn bản hoặc tải lên một tệp để phân tích.');
            return;
        }
        setError('');
        setSubmitting(true);
        const token = localStorage.getItem('token');
        if (!token) {
            setSubmitting(false);
            setError('Vui lòng đăng nhập để sử dụng chức năng này.');
            return;
        }
        try {
            if (selectedFile) {
                const formData = new FormData();
                formData.append('textFile', selectedFile);
                const res = yield fetch('http://localhost:3000/api/text-analysis/upload', {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${token}`
                    },
                    body: formData
                });
                if (!res.ok)
                    throw new Error('Lỗi server khi tải file');
                const data = yield res.json();
                if (!data.success)
                    throw new Error(data.message || 'Lỗi khi tải file');
                navigate('/ket-qua-phan-tich', {
                    state: {
                        textUploadId: data.data.textUploadId,
                        content: `${data.data.contentLength} ký tự từ file`
                    }
                });
            }
            else {
                const res = yield fetch('http://localhost:3000/api/text-analysis/submit', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${token}`
                    },
                    body: JSON.stringify({ content: textInput })
                });
                if (!res.ok)
                    throw new Error('Lỗi server khi gửi nội dung');
                const data = yield res.json();
                if (!data.success)
                    throw new Error(data.message || 'Lỗi khi gửi nội dung');
                navigate('/ket-qua-phan-tich', {
                    state: {
                        textUploadId: data.data.textUploadId,
                        content: textInput
                    }
                });
            }
        }
        catch (err) {
            setError((err === null || err === void 0 ? void 0 : err.message) || 'Có lỗi xảy ra');
        }
        finally {
            setSubmitting(false);
        }
    });
    return (<div className="min-h-screen bg-[var(--bg-surface)] font-sans">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <header className="text-center mb-10">
          <h1 className="text-4xl lg:text-5xl font-black text-gray-900">AI Vocabulary Analyzer</h1>
          <p className="text-lg text-[var(--text-secondary)] mt-4 max-w-2xl mx-auto">
            Dán văn bản hoặc tải lên tệp .txt. Công cụ AI của chúng tôi sẽ phân tích, phân loại và giúp bạn học từ vựng hiệu quả.
          </p>
        </header>

        <main>
          <form onSubmit={handleSubmit} className="card-base bg-white p-8 space-y-6 shadow-lg rounded-xl">
            {/* Textarea Input */}
            <div>
              <label htmlFor="textInput" className="sr-only">Đoạn văn bản</label>
              <textarea id="textInput" value={textInput} onChange={handleTextChange} rows={8} className="input-base text-base" style={{ height: '200px', resize: 'none' }} placeholder="Nhập đoạn văn tiếng Anh hoặc tải lên file .txt..."/>
            </div>

            <div className="relative flex items-center">
              <div className="flex-grow border-t border-gray-300"></div>
              <span className="flex-shrink mx-4 text-sm font-semibold text-gray-500">HOẶC</span>
              <div className="flex-grow border-t border-gray-300"></div>
            </div>

            {/* File Upload */}
            <div>
              {!selectedFile ? (<label htmlFor="fileUpload" className="relative flex flex-col items-center justify-center w-full h-32 border-2 border-gray-300 border-dashed rounded-lg cursor-pointer bg-gray-50 hover:bg-gray-100 transition">
                  <div className="flex flex-col items-center justify-center pt-5 pb-6">
                    <svg className="w-8 h-8 mb-4 text-gray-500" aria-hidden="true" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 20 16">
                        <path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 13h3a3 3 0 0 0 0-6h-.025A5.56 5.56 0 0 0 16 6.5 5.5 5.5 0 0 0 5.207 5.021C5.137 5.017 5.071 5 5 5a4 4 0 0 0 0 8h2.167M10 15V6m0 0L8 8m2-2 2 2"/>
                    </svg>
                    <p className="mb-2 text-sm text-gray-500"><span className="font-semibold">Nhấn để tải lên</span> hoặc kéo thả</p>
                    <p className="text-xs text-gray-500">Tệp .TXT (tối đa 2MB)</p>
                  </div>
                  <input id="fileUpload" type="file" accept=".txt,text/plain" onChange={handleFileChange} className="opacity-0 absolute inset-0 w-full h-full"/>
                </label>) : (<div className="flex items-center justify-between w-full h-32 px-6 border-2 border-green-300 rounded-lg bg-green-50">
                  <div className="flex items-center gap-3">
                    <svg className="w-8 h-8 text-green-600" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M10 2a8 8 0 100 16 8 8 0 000-16zM8.293 11.293a1 1 0 011.414 0L11 12.586l2.293-2.293a1 1 0 111.414 1.414l-3 3a1 1 0 01-1.414 0l-1.5-1.5a1 1 0 010-1.414z"/>
                    </svg>
                    <div>
                      <p className="font-semibold text-gray-800">{selectedFile.name}</p>
                      <p className="text-xs text-gray-600">{(selectedFile.size / 1024).toFixed(2)} KB</p>
                    </div>
                  </div>
                  <button type="button" onClick={clearFile} className="p-2 text-gray-500 rounded-full hover:bg-red-100 hover:text-red-600 transition">
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12"/>
                    </svg>
                  </button>
                </div>)}
            </div>

            {/* Error Message */}
            {error && (<div className="rounded-lg bg-red-50 text-red-700 p-4 font-medium text-sm flex items-center gap-3">
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd"/>
                </svg>
                <span>{error}</span>
              </div>)}

            {/* Submit Button */}
            <div className="pt-2">
              <button type="submit" disabled={submitting} className="btn btn-primary w-full py-3 text-base flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed">
                {submitting ? (<>
                    <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    <span>Đang phân tích...</span>
                  </>) : (<>
                    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M9 3.5a5.5 5.5 0 100 11 5.5 5.5 0 000-11zM2 9a7 7 0 1112.452 4.391l3.328 3.329a.75.75 0 11-1.06 1.06l-3.329-3.328A7 7 0 012 9z" clipRule="evenodd"/>
                    </svg>
                    <span>Phân tích đoạn văn</span>
                  </>)}
              </button>
            </div>
          </form>
        </main>
      </div>
    </div>);
};
exports.default = LearnVocabulary;
