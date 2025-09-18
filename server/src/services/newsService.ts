import axios from 'axios';

const NEWS_API_KEY = process.env.NEWS_API_KEY || '';
const NEWS_API_BASE_URL = 'https://newsapi.org/v2';

interface NewsArticle {
  source: {
    id: string | null;
    name: string;
  };
  author: string | null;
  title: string;
  description: string;
  url: string;
  urlToImage: string | null;
  publishedAt: string;
  content: string | null;
}

interface NewsResponse {
  status: string;
  totalResults: number;
  articles: NewsArticle[];
}

interface ProcessedArticle {
  id: string;
  title: string;
  description: string;
  content: string;
  source: string;
  publishedAt: string;
  url: string;
  urlToImage: string | null;
  wordCount: number;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  estimatedReadTime: number; // in minutes
}

/**
 * Lấy tin tức mới nhất từ NewsAPI
 */
export const getLatestNews = async (options: {
  category?: string;
  country?: string;
  language?: string;
  pageSize?: number;
  page?: number;
  q?: string;
  sources?: string;
  from?: string;
  to?: string;
} = {}): Promise<ProcessedArticle[]> => {
  try {
    if (!NEWS_API_KEY) {
      throw new Error('NEWS_API_KEY không được cấu hình');
    }

    // Quyết định endpoint dựa trên tham số hợp lệ theo tài liệu NewsAPI
    // - /everything: yêu cầu ít nhất một trong các tham số: q | sources | domains | from/to
    // - /top-headlines: nên dùng khi chỉ có category/country hoặc không có filter nào
    const wantsEverything = Boolean(options.q || options.sources || options.from || options.to);

    let response;
    if (wantsEverything) {
      const params: any = {
        apiKey: NEWS_API_KEY,
        pageSize: options.pageSize || 10,
        page: options.page || 1,
        language: options.language || 'en'
      };
      if (options.q) params.q = options.q;
      if (options.sources) params.sources = options.sources;
      if (options.from) params.from = options.from;
      if (options.to) params.to = options.to;

      response = await axios.get<NewsResponse>(`${NEWS_API_BASE_URL}/everything`, { params });
    } else {
      // Fallback: lấy top headlines (có thể theo category). country mặc định: us
      const params: any = {
        apiKey: NEWS_API_KEY,
        pageSize: options.pageSize || 10,
        page: options.page || 1,
        country: options.country || 'us'
      };
      if (options.category) params.category = options.category;
      if (options.q) params.q = options.q;
      if (options.sources) params.sources = options.sources;

      response = await axios.get<NewsResponse>(`${NEWS_API_BASE_URL}/top-headlines`, { params });
    }

    if (response.data.status !== 'ok') {
      throw new Error('Lỗi khi lấy tin tức từ NewsAPI');
    }

    // Xử lý và làm sạch dữ liệu
    const processedArticles: ProcessedArticle[] = response.data.articles
      .filter(article => article.title && article.description)
      .map(article => {
        const content = article.content || article.description || '';
        const wordCount = content.split(/\s+/).length;
        
        return {
          id: generateArticleId(article.url),
          title: cleanText(article.title),
          description: cleanText(article.description),
          content: cleanText(content),
          source: article.source.name,
          publishedAt: article.publishedAt,
          url: article.url,
          urlToImage: article.urlToImage,
          wordCount,
          difficulty: calculateDifficulty(wordCount, content),
          estimatedReadTime: Math.ceil(wordCount / 200) // 200 từ/phút
        };
      });

    return processedArticles;
  } catch (error: any) {
    const detail = error?.response?.data?.message || error?.response?.data || error?.message;
    console.error('NewsAPI error:', detail);
    throw new Error(`Lỗi khi lấy tin tức: ${detail}`);
  }
};

/**
 * Lấy tin tức theo chủ đề cụ thể
 */
export const getNewsByTopic = async (topic: string, pageSize: number = 10): Promise<ProcessedArticle[]> => {
  return getLatestNews({
    q: topic,
    pageSize,
    language: 'en'
  });
};

/**
 * Lấy tin tức theo danh mục
 */
export const getNewsByCategory = async (category: string, pageSize: number = 10): Promise<ProcessedArticle[]> => {
  return getLatestNews({
    category,
    pageSize,
    language: 'en'
  });
};

/**
 * Lấy tin tức từ nguồn cụ thể
 */
export const getNewsBySource = async (source: string, pageSize: number = 10): Promise<ProcessedArticle[]> => {
  return getLatestNews({
    sources: source,
    pageSize,
    language: 'en'
  });
};

/**
 * Tạo ID duy nhất cho bài báo
 */
const generateArticleId = (url: string): string => {
  return Buffer.from(url).toString('base64').replace(/[^a-zA-Z0-9]/g, '').substring(0, 20);
};

/**
 * Làm sạch text từ HTML và ký tự đặc biệt
 */
const cleanText = (text: string): string => {
  return text
    .replace(/<[^>]*>/g, '') // Loại bỏ HTML tags
    .replace(/&[^;]+;/g, ' ') // Loại bỏ HTML entities
    .replace(/\s+/g, ' ') // Chuẩn hóa khoảng trắng
    .trim();
};

/**
 * Tính toán độ khó của bài báo dựa trên độ dài và từ vựng
 */
const calculateDifficulty = (wordCount: number, content: string): 'beginner' | 'intermediate' | 'advanced' => {
  // Đếm số từ phức tạp (có hơn 6 ký tự)
  const complexWords = content.split(/\s+/).filter(word => 
    word.length > 6 && /^[a-zA-Z]+$/.test(word)
  ).length;
  
  const complexWordRatio = complexWords / wordCount;
  
  if (wordCount < 200 || complexWordRatio < 0.1) {
    return 'beginner';
  } else if (wordCount < 500 || complexWordRatio < 0.2) {
    return 'intermediate';
  } else {
    return 'advanced';
  }
};

/**
 * Lấy danh sách nguồn tin có sẵn
 */
export const getAvailableSources = async (): Promise<Array<{id: string, name: string, category: string}>> => {
  try {
    if (!NEWS_API_KEY) {
      throw new Error('NEWS_API_KEY không được cấu hình');
    }

    const response = await axios.get(`${NEWS_API_BASE_URL}/sources`, {
      params: {
        apiKey: NEWS_API_KEY,
        language: 'en'
      }
    });

    return response.data.sources.map((source: any) => ({
      id: source.id,
      name: source.name,
      category: source.category
    }));
  } catch (error: any) {
    console.error('Get sources error:', error);
    throw new Error(`Lỗi khi lấy danh sách nguồn tin: ${error.message}`);
  }
};

/**
 * Tìm kiếm tin tức với từ khóa
 */
export const searchNews = async (query: string, options: {
  pageSize?: number;
  page?: number;
  from?: string;
  to?: string;
} = {}): Promise<ProcessedArticle[]> => {
  return getLatestNews({
    q: query,
    pageSize: options.pageSize || 10,
    page: options.page || 1,
    from: options.from,
    to: options.to
  });
};
