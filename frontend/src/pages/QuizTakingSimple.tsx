import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';

const QuizTakingSimple: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { quizId } = location.state || {};

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [quiz, setQuiz] = useState<any>(null);

  console.log('QuizTakingSimple mounted');
  console.log('QuizId:', quizId);
  console.log('Location state:', location.state);

  useEffect(() => {
    console.log('useEffect triggered');
    if (quizId) {
      fetchQuiz();
    } else {
      setError('Không có quizId');
      setLoading(false);
    }
  }, [quizId]);

  const fetchQuiz = async () => {
    try {
      console.log('Fetching quiz...');
      setLoading(true);
      setError(null);

      const token = localStorage.getItem('token');
      if (!token) {
        setError('Không có token');
        return;
      }

      console.log('Token found, making request...');

      const response = await fetch(`http://localhost:3000/api/quiz/details/${quizId}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      console.log('Response status:', response.status);

      if (!response.ok) {
        const errorText = await response.text();
        console.log('Error response:', errorText);
        setError(`API Error: ${response.status} - ${errorText}`);
        return;
      }

      const data = await response.json();
      console.log('Quiz data:', data);
      setQuiz(data.data);

    } catch (error) {
      console.error('Fetch error:', error);
      setError('Lỗi kết nối: ' + (error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Đang tải quiz...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center max-w-md mx-auto p-6">
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
            <strong>Lỗi:</strong> {error}
          </div>
          <button
            onClick={() => navigate('/quiz')}
            className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
          >
            Quay lại danh sách quiz
          </button>
        </div>
      </div>
    );
  }

  if (!quiz) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-600 mb-4">Không tìm thấy quiz</p>
          <button
            onClick={() => navigate('/quiz')}
            className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
          >
            Quay lại danh sách quiz
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100 p-8">
      <div className="max-w-4xl mx-auto">
        <div className="bg-white rounded-lg shadow p-6">
          <h1 className="text-3xl font-bold mb-4">{quiz.title}</h1>
          <p className="text-gray-600 mb-4">Quiz ID: {quizId}</p>
          <p className="text-gray-600 mb-4">Số câu hỏi: {quiz.questionCount}</p>
          <p className="text-gray-600 mb-4">Độ khó: {quiz.difficulty}</p>
          
          <div className="mt-6">
            <button
              onClick={() => navigate('/quiz')}
              className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 mr-4"
            >
              Quay lại danh sách
            </button>
            <button
              onClick={() => window.location.reload()}
              className="px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600"
            >
              Reload
            </button>
          </div>

          <div className="mt-6">
            <h3 className="text-lg font-semibold mb-2">Debug Info:</h3>
            <pre className="bg-gray-100 p-4 rounded text-sm overflow-auto">
              {JSON.stringify(quiz, null, 2)}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
};

export default QuizTakingSimple;

