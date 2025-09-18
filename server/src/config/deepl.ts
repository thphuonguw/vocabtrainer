import axios from 'axios';

const DEEPL_API_KEY = process.env.DEEPL_API_KEY;
const DEEPL_BASE_URL = 'https://api-free.deepl.com/v2/translate';

if (!DEEPL_API_KEY) {
  console.warn('⚠️ DEEPL_API_KEY is not set. DeepL translation will be disabled.');
  console.warn('Please add DEEPL_API_KEY to your .env file');
} else {
  console.log('✅ DeepL API key found, DeepL translation enabled');
}

// Rate limiter for DeepL API
class DeepLRateLimiter {
  private queue: Array<() => Promise<any>> = [];
  private processing = false;
  private lastRequest = 0;
  private readonly minInterval = 100; // 100ms between requests (10 req/s)

  async addToQueue<T>(fn: () => Promise<T>): Promise<T> {
    return new Promise((resolve, reject) => {
      this.queue.push(async () => {
        try {
          const result = await fn();
          resolve(result);
        } catch (error) {
          reject(error);
        }
      });
      this.processQueue();
    });
  }

  private async processQueue() {
    if (this.processing || this.queue.length === 0) return;
    
    this.processing = true;
    while (this.queue.length > 0) {
      const now = Date.now();
      const timeSinceLastRequest = now - this.lastRequest;
      
      if (timeSinceLastRequest < this.minInterval) {
        await new Promise(resolve => setTimeout(resolve, this.minInterval - timeSinceLastRequest));
      }
      
      const fn = this.queue.shift();
      if (fn) {
        this.lastRequest = Date.now();
        await fn();
      }
    }
    this.processing = false;
  }
}

const deeplRateLimiter = new DeepLRateLimiter();

export const translateWithDeepL = async (
  text: string,
  targetLang: string = 'VI',
  sourceLang: string = 'EN'
): Promise<string> => {
  if (!DEEPL_API_KEY) {
    throw new Error('DeepL API key not configured');
  }

  const clean = (text || '').trim();
  if (!clean) return '';

  return deeplRateLimiter.addToQueue(async () => {
    try {
      console.log(`🌍 [DEEPL] Translating: "${clean.substring(0, 50)}..." (${sourceLang} → ${targetLang})`);
      
      // DeepL API requires form data, not JSON
      const formData = new URLSearchParams();
      formData.append('text', clean);
      formData.append('source_lang', sourceLang);
      formData.append('target_lang', targetLang);
      formData.append('preserve_formatting', 'true');
      formData.append('split_sentences', 'nonewlines');

      const response = await axios.post(DEEPL_BASE_URL, formData, {
        headers: {
          'Authorization': `DeepL-Auth-Key ${DEEPL_API_KEY}`,
          'Content-Type': 'application/x-www-form-urlencoded'
        },
        timeout: 10000,
      });

      const translatedText = response.data?.translations?.[0]?.text;
      if (translatedText && translatedText !== clean) {
        // Kiểm tra chất lượng dịch
        const isValidTranslation = (
          translatedText.length > 3 &&
          !translatedText.match(/^[A-Za-z\s]+$/) && // Không phải toàn tiếng Anh
          !translatedText.includes('contrmộtry') && // Loại bỏ lỗi typo
          translatedText.trim().length > 0
        );
        
        if (isValidTranslation) {
          console.log(`✅ [DEEPL] Success: "${translatedText.substring(0, 50)}..."`);
          return translatedText;
        } else {
          console.log(`⚠️ [DEEPL] Invalid translation quality: "${translatedText}"`);
          throw new Error('DeepL returned low quality translation');
        }
      }
      
      throw new Error('DeepL returned empty or unchanged text');
    } catch (error: any) {
      console.error('⚠️ DeepL error:', error.message);
      throw error;
    }
  });
};

export const translateBatchWithDeepL = async (
  texts: string[],
  targetLang: string = 'VI',
  sourceLang: string = 'EN'
): Promise<string[]> => {
  if (!DEEPL_API_KEY) {
    throw new Error('DeepL API key not configured');
  }

  if (!texts || texts.length === 0) return [];

  const cleanTexts = texts.map(t => (t || '').trim()).filter(t => t);
  if (cleanTexts.length === 0) return [];

  return deeplRateLimiter.addToQueue(async () => {
    try {
      console.log(`🌍 [DEEPL] Batch translating: ${cleanTexts.length} texts (${sourceLang} → ${targetLang})`);
      
      // DeepL API requires form data for batch translation
      const formData = new URLSearchParams();
      cleanTexts.forEach(text => formData.append('text', text));
      formData.append('source_lang', sourceLang);
      formData.append('target_lang', targetLang);
      formData.append('preserve_formatting', 'true');
      formData.append('split_sentences', 'nonewlines');

      const response = await axios.post(DEEPL_BASE_URL, formData, {
        headers: {
          'Authorization': `DeepL-Auth-Key ${DEEPL_API_KEY}`,
          'Content-Type': 'application/x-www-form-urlencoded'
        },
        timeout: 15000,
      });

      const translations = response.data?.translations || [];
      const results = cleanTexts.map((original, index) => {
        const translation = translations[index]?.text;
        return translation && translation !== original ? translation : original;
      });

      console.log(`✅ [DEEPL] Batch success: ${results.length} translations`);
      return results;
    } catch (error: any) {
      console.error('⚠️ DeepL batch error:', error.message);
      throw error;
    }
  });
};

// Language code mapping
export const getDeepLLangCode = (lang: string): string => {
  const mapping: Record<string, string> = {
    'Vietnamese': 'VI',
    'vi': 'VI',
    'vietnamese': 'VI',
    'English': 'EN',
    'en': 'EN',
    'english': 'EN',
    'en-US': 'EN',
    'en-GB': 'EN'
  };
  
  return mapping[lang] || 'VI';
};

// Test function to verify DeepL connection
export const testDeepLConnection = async (): Promise<boolean> => {
  if (!DEEPL_API_KEY) {
    console.error('❌ DeepL API key not configured');
    return false;
  }

  try {
    console.log('🧪 Testing DeepL connection...');
    const formData = new URLSearchParams();
    formData.append('text', 'Hello world');
    formData.append('source_lang', 'EN');
    formData.append('target_lang', 'VI');

    const response = await axios.post(DEEPL_BASE_URL, formData, {
      headers: {
        'Authorization': `DeepL-Auth-Key ${DEEPL_API_KEY}`,
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      timeout: 5000,
    });

    const translatedText = response.data?.translations?.[0]?.text;
    if (translatedText) {
      console.log(`✅ DeepL test successful: "Hello world" → "${translatedText}"`);
      return true;
    } else {
      console.error('❌ DeepL test failed: No translation returned');
      return false;
    }
  } catch (error: any) {
    console.error('❌ DeepL test failed:', error.message);
    if (error.response) {
      console.error('Response status:', error.response.status);
      console.error('Response data:', error.response.data);
    }
    return false;
  }
};

export { deeplRateLimiter };
