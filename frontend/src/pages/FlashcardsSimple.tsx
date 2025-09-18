import React, { useState, useEffect } from 'react';
import api from '../services/api';

type FlashcardSet = {
  _id?: string;
  id: string;
  name: string;
  description?: string;
  createdAt: number;
  cards: any[];
};

const FlashcardsSimple: React.FC = () => {
  console.log('FlashcardsSimple component rendering...');
  
  const [sets, setSets] = useState<FlashcardSet[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadSets = async () => {
      try {
        console.log('Loading flashcard sets...');
        const token = localStorage.getItem('token') || '';
        const { data } = await api.get('/flashcards', { 
          headers: { Authorization: `Bearer ${token}` } 
        });
        
        console.log('API response:', data);
        
        const mapped: FlashcardSet[] = (data?.data || []).map((d: any) => ({
          _id: d._id,
          id: d._id,
          name: d.name,
          createdAt: new Date(d.createdAt || Date.now()).getTime(),
          cards: d.cards || [],
        }));
        
        console.log('Mapped sets:', mapped);
        setSets(mapped);
      } catch (err: any) {
        console.error('Error loading sets:', err);
        setError(err?.message || 'Lỗi tải dữ liệu');
      } finally {
        setLoading(false);
      }
    };

    loadSets();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 font-sans flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Đang tải...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 font-sans flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-red-600 mb-4">Lỗi tải dữ liệu</h1>
          <p className="text-gray-600 mb-4">{error}</p>
          <button 
            onClick={() => window.location.reload()} 
            className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
          >
            Tải lại trang
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 font-sans">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <header className="mb-6">
          <h1 className="text-3xl sm:text-4xl font-black text-gray-900">Flashcards</h1>
          <p className="text-gray-600">Quản lý các bộ flashcard của bạn.</p>
        </header>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {sets.map((set) => (
            <div key={set.id} className="bg-white rounded-lg shadow p-6">
              <h3 className="text-xl font-bold text-gray-900 mb-2">{set.name}</h3>
              <p className="text-gray-600 mb-4">
                {set.cards.length} thẻ • {new Date(set.createdAt).toLocaleDateString('vi-VN')}
              </p>
              <button className="w-full px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700">
                Xem chi tiết
              </button>
            </div>
          ))}
        </div>
        
        {sets.length === 0 && (
          <div className="text-center py-12">
            <p className="text-gray-600 mb-4">Chưa có bộ flashcard nào.</p>
            <button className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700">
              Tạo bộ mới
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default FlashcardsSimple;




