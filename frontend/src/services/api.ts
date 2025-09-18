import axios from 'axios';

const api = axios.create({
  baseURL: (import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000') + '/api',
  withCredentials: true,
  timeout: 10000, // 10 seconds timeout
  headers: {
    'Content-Type': 'application/json',
  }
});

// Add request interceptor to include auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Add response interceptor to handle auth errors
api.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    if (error.code === 'ECONNABORTED') {
      console.error('Request timeout:', error.message);
      return Promise.reject(new Error('Kết nối quá chậm. Vui lòng thử lại.'));
    }
    
    if (error.response) {
      // Server responded with error status
      if (error.response.status === 401) {
        // Token expired or invalid, redirect to login
        localStorage.removeItem('token');
        window.location.href = '/login';
        return Promise.reject(new Error('Phiên đăng nhập đã hết hạn'));
      }
      
      const message = error.response.data?.message || 'Lỗi server';
      console.error('API Error:', error.response.status, message);
      return Promise.reject(new Error(message));
    } else if (error.request) {
      // Network error
      console.error('Network Error:', error.message);
      return Promise.reject(new Error('Không thể kết nối đến server. Vui lòng kiểm tra kết nối mạng.'));
    } else {
      // Other error
      console.error('Error:', error.message);
      return Promise.reject(error);
    }
  }
);

export default api;


