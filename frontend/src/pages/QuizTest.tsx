import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';

const QuizTest: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { quizId } = location.state || {};

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<any>(null);

  console.log('QuizTest component mounted');
  console.log('Location state:', location.state);
  console.log('QuizId:', quizId);

  const testAPI = async () => {
    try {
      setLoading(true);
      setError(null);

      const token = localStorage.getItem('token');
      if (!token) {
        setError('No token found');
        return;
      }

      console.log('Testing API with token:', token.substring(0, 20) + '...');

      // Test quiz list
      const response = await fetch('http://localhost:3000/api/quiz/list', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      console.log('Response status:', response.status);
      console.log('Response ok:', response.ok);

      if (!response.ok) {
        const errorText = await response.text();
        console.log('Error response:', errorText);
        setError(`API Error: ${response.status} - ${errorText}`);
        return;
      }

      const result = await response.json();
      console.log('API Response:', result);
      setData(result);

    } catch (error: any) {
      console.error('Test API error:', error);
      setError(error.message || 'Network error');
    } finally {
      setLoading(false);
    }
  };

  const testQuizDetails = async () => {
    if (!quizId) {
      setError('No quizId provided');
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const token = localStorage.getItem('token');
      if (!token) {
        setError('No token found');
        return;
      }

      console.log('Testing quiz details for quizId:', quizId);

      const response = await fetch(`http://localhost:3000/api/quiz/details/${quizId}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      console.log('Quiz details response status:', response.status);

      if (!response.ok) {
        const errorText = await response.text();
        console.log('Quiz details error:', errorText);
        setError(`Quiz Details Error: ${response.status} - ${errorText}`);
        return;
      }

      const result = await response.json();
      console.log('Quiz details response:', result);
      setData(result);

    } catch (error: any) {
      console.error('Test quiz details error:', error);
      setError(error.message || 'Network error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 p-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold mb-8">Quiz API Test</h1>
        
        <div className="bg-white rounded-lg shadow p-6 mb-6">
          <h2 className="text-xl font-semibold mb-4">Debug Info</h2>
          <div className="space-y-2 text-sm">
            <p><strong>QuizId:</strong> {quizId || 'None'}</p>
            <p><strong>Location State:</strong> {JSON.stringify(location.state, null, 2)}</p>
            <p><strong>Token:</strong> {localStorage.getItem('token') ? 'Present' : 'Missing'}</p>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6 mb-6">
          <h2 className="text-xl font-semibold mb-4">API Tests</h2>
          <div className="space-x-4">
            <button
              onClick={testAPI}
              disabled={loading}
              className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 disabled:opacity-50"
            >
              {loading ? 'Testing...' : 'Test Quiz List API'}
            </button>
            
            <button
              onClick={testQuizDetails}
              disabled={loading || !quizId}
              className="px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600 disabled:opacity-50"
            >
              {loading ? 'Testing...' : 'Test Quiz Details API'}
            </button>

            <button
              onClick={() => navigate('/quiz')}
              className="px-4 py-2 bg-gray-500 text-white rounded hover:bg-gray-600"
            >
              Back to Quiz List
            </button>
          </div>
        </div>

        {error && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-6">
            <strong>Error:</strong> {error}
          </div>
        )}

        {data && (
          <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded mb-6">
            <strong>Success!</strong> Data received:
            <pre className="mt-2 text-xs overflow-auto max-h-96">
              {JSON.stringify(data, null, 2)}
            </pre>
          </div>
        )}
      </div>
    </div>
  );
};

export default QuizTest;

