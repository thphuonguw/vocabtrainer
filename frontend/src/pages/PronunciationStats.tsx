import React from 'react';
import ParagraphPronunciationPractice from '../components/ParagraphPronunciationPractice';

const PronunciationStats: React.FC = () => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-[var(--color-primary-50)] via-[var(--bg-body)] to-[var(--color-primary-100)]">
      <div className="relative py-16 px-4 sm:px-6 lg:px-8">
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute -top-40 -right-40 w-80 h-80 bg-gradient-to-br from-blue-200/30 to-purple-200/30 rounded-full blur-3xl opacity-60 animate-pulse"></div>
          <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-gradient-to-br from-cyan-200/30 to-indigo-200/30 rounded-full blur-3xl opacity-60 animate-pulse delay-1000"></div>
        </div>
        <div className="relative z-10 max-w-3xl mx-auto text-center">
          <h1 className="text-4xl sm:text-5xl font-black text-[var(--text-primary)] mb-4">Luyện phát âm</h1>
          <p className="text-[var(--text-secondary)] mb-8">Tạo nội dung và luyện tập phát âm thông minh.</p>
        </div>
      </div>
      <div className="max-w-5xl mx-auto px-4 pb-12">
        <ParagraphPronunciationPractice onClose={() => { /* inline mode: no-op */ }} />
      </div>
    </div>
  );
};

export default PronunciationStats;
