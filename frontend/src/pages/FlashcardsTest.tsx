import React from 'react';

const FlashcardsTest: React.FC = () => {
  console.log('FlashcardsTest component rendering...');
  
  return (
    <div className="min-h-screen bg-gray-50 font-sans">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <header className="mb-6">
          <h1 className="text-3xl sm:text-4xl font-black text-gray-900">Flashcards Test</h1>
          <p className="text-gray-600">Trang test đơn giản để kiểm tra lỗi.</p>
        </header>
        
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-bold mb-4">Test Component</h2>
          <p className="text-gray-600">Nếu bạn thấy trang này, có nghĩa là component cơ bản hoạt động.</p>
          <button 
            onClick={() => alert('Test button works!')}
            className="mt-4 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
          >
            Test Button
          </button>
        </div>
      </div>
    </div>
  );
};

export default FlashcardsTest;




