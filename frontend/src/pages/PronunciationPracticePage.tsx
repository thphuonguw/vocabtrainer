import React from 'react';
import ParagraphPronunciationPractice from '../components/ParagraphPronunciationPractice';

const PronunciationPracticePage: React.FC = () => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-[var(--color-primary-50)] via-[var(--bg-body)] to-[var(--color-primary-100)]">
      <div className="relative py-12 px-4 sm:px-6 lg:px-8">
        <div className="relative z-10 max-w-5xl mx-auto">
          <div className="mb-6 text-center">
            <h1 className="text-4xl sm:text-5xl font-black text-[var(--text-primary)]">Luyện phát âm đoạn văn</h1>
            <p className="text-[var(--text-secondary)] mt-2">Tạo nội dung và luyện tập phát âm thông minh.</p>
          </div>
          <ParagraphPronunciationPractice embedded onClose={() => { /* standalone page: no-op */ }} />
        </div>
      </div>
    </div>
  );
};

export default PronunciationPracticePage;


