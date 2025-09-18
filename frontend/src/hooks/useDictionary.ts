import { useState, useCallback } from 'react';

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

interface UseDictionaryReturn {
  data: DictionaryData | null;
  loading: boolean;
  error: string | null;
  lookup: (word: string) => Promise<void>;
  clear: () => void;
}

export const useDictionary = (): UseDictionaryReturn => {
  const [data, setData] = useState<DictionaryData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const lookup = useCallback(async (word: string) => {
    if (!word.trim()) return;
    
    setLoading(true);
    setError(null);
    
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`http://localhost:3000/api/dictionary/lookup?word=${encodeURIComponent(word)}`, {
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
  }, []);

  const clear = useCallback(() => {
    setData(null);
    setError(null);
    setLoading(false);
  }, []);

  return { data, loading, error, lookup, clear };
};

