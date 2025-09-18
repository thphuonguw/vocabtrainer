import React, { useState } from 'react';
import { translateWithGemini } from '../services/geminiService';

const TextTranslator: React.FC = () => {
  const [inputText, setInputText] = useState('');
  const [translatedText, setTranslatedText] = useState('');
  const [isTranslating, setIsTranslating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleTranslate = async () => {
    if (!inputText.trim()) return;
    
    setIsTranslating(true);
    setError(null);
    setTranslatedText('');
    
    
    try {
      const result = await translateWithGemini(inputText, 'Vietnamese', 'English');
      setTranslatedText(result);
    } catch (err: any) {
      console.error('Translation error:', err);
      setError(err.message || 'Lỗi dịch thuật');
    } finally {
      setIsTranslating(false);
    }
  };

  return (
    <div className="bg-white p-4 rounded-xl border">
      <div className="mb-3 font-black text-2xl">Dịch văn bản thông minh</div>

      <textarea value={inputText} onChange={(e)=>setInputText(e.target.value)} rows={6}
                className="w-full p-3 border rounded-lg focus:ring-2 focus:ring-indigo-500" />
      <div className="text-xs text-gray-500 mt-1">{inputText.length}/2000 ký tự</div>

      <button onClick={handleTranslate} disabled={!inputText.trim()||isTranslating}
              className="w-full mt-4 py-3 rounded-lg bg-indigo-600 text-white font-semibold disabled:opacity-50">
        Dịch
      </button>

      {error && <div className="mt-3 p-3 rounded bg-red-50 border text-red-700 text-sm">{error}</div>}

      {translatedText && (
        <div className="mt-5 p-4 rounded bg-blue-50 border-l-4 border-blue-400">
          <div className="font-bold mb-1">Bản dịch:</div>
          <div className="whitespace-pre-wrap text-gray-800">{translatedText}</div>
        </div>
      )}

      {/* Không hiển thị phân tích ở đây; phần phân tích dùng chức năng phía dưới trang */}
    </div>
  );
};

export default TextTranslator;