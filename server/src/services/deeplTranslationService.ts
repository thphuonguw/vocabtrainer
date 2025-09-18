import axios from 'axios';

export interface DeepLTranslationResult {
  text: string;
  detected_source_language?: string;
}

export interface DeepLResponse {
  translations: DeepLTranslationResult[];
}

class DeepLTranslationService {
  private readonly apiKey: string;
  private readonly baseUrl: string;
  private readonly timeout = 15000;

  constructor() {
    this.apiKey = process.env.DEEPL_API_KEY || '';
    this.baseUrl = process.env.DEEPL_API_URL || 'https://api-free.deepl.com/v2/translate';
    
    if (!this.apiKey) {
      console.warn('⚠️  DEEPL_API_KEY not found in environment variables. Translation service will be disabled.');
    }
  }

  async translateText(text: string, sourceLang: string = 'EN', targetLang: string = 'VI'): Promise<string | null> {
    if (!this.apiKey) {
      console.warn('⚠️  DeepL API key not configured, skipping translation');
      return null;
    }

    if (!text || text.trim().length === 0) {
      return null;
    }

    try {
      console.log(`🌐 Translating text: "${text.substring(0, 50)}..." (${sourceLang} → ${targetLang})`);

      const response = await axios.post<DeepLResponse>(
        this.baseUrl,
        new URLSearchParams({
          auth_key: this.apiKey,
          text: text,
          source_lang: sourceLang,
          target_lang: targetLang,
          preserve_formatting: '1',
          formality: 'default'
        }),
        {
          timeout: this.timeout,
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
            'User-Agent': 'EnglishVocab-Learning-App/1.0'
          }
        }
      );

      if (!response.data?.translations || response.data.translations.length === 0) {
        console.error('❌ No translation returned from DeepL API');
        return null;
      }

      const translation = response.data.translations[0].text;
      console.log(`✅ Translation successful: "${translation.substring(0, 50)}..."`);
      
      return translation;

    } catch (error: any) {
      if (error.response?.status === 456) {
        console.error('❌ DeepL API quota exceeded');
      } else if (error.response?.status === 403) {
        console.error('❌ DeepL API authentication failed - check API key');
      } else if (error.response?.status === 400) {
        console.error('❌ DeepL API bad request - check parameters');
      } else {
        console.error('❌ DeepL API error:', error.message);
      }
      return null;
    }
  }

  async translateMultiple(
    texts: string[], 
    sourceLang: string = 'EN', 
    targetLang: string = 'VI'
  ): Promise<Map<string, string>> {
    const results = new Map<string, string>();
    
    if (!this.apiKey) {
      console.warn('⚠️  DeepL API key not configured, skipping batch translation');
      return results;
    }

    const validTexts = texts.filter(text => text && text.trim().length > 0);
    if (validTexts.length === 0) {
      return results;
    }

    console.log(`🌐 Batch translating ${validTexts.length} texts (${sourceLang} → ${targetLang})`);

    // Process in smaller batches to avoid API limits
    const batchSize = 10;
    for (let i = 0; i < validTexts.length; i += batchSize) {
      const batch = validTexts.slice(i, i + batchSize);
      
      try {
        // Join texts with delimiter for batch processing
        const joinedText = batch.join('\n|||SEPARATOR|||\n');
        const translation = await this.translateText(joinedText, sourceLang, targetLang);
        
        if (translation) {
          const translatedBatch = translation.split('\n|||SEPARATOR|||\n');
          
          // Map original texts to translations
          batch.forEach((originalText, index) => {
            if (index < translatedBatch.length) {
              results.set(originalText, translatedBatch[index].trim());
            }
          });
        }
      } catch (error) {
        console.error(`❌ Batch translation error for batch ${i / batchSize + 1}:`, error);
        
        // Fallback: translate individually
        for (const text of batch) {
          try {
            const translation = await this.translateText(text, sourceLang, targetLang);
            if (translation) {
              results.set(text, translation);
            }
            // Add small delay between individual requests
            await new Promise(resolve => setTimeout(resolve, 200));
          } catch (individualError) {
            console.error(`❌ Individual translation failed for: "${text.substring(0, 30)}..."`);
          }
        }
      }

      // Add delay between batches
      if (i + batchSize < validTexts.length) {
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
    }

    console.log(`✅ Batch translation completed: ${results.size}/${validTexts.length} successful`);
    return results;
  }

  async translateDefinitionAndExample(
    definition: string, 
    example?: string
  ): Promise<{ definition: string; example?: string }> {
    const textsToTranslate: string[] = [definition];
    if (example) {
      textsToTranslate.push(example);
    }

    const translations = await this.translateMultiple(textsToTranslate);
    
    return {
      definition: translations.get(definition) || definition,
      example: example ? translations.get(example) : undefined
    };
  }

  isConfigured(): boolean {
    return Boolean(this.apiKey);
  }

  async checkApiHealth(): Promise<boolean> {
    if (!this.apiKey) {
      return false;
    }

    try {
      const result = await this.translateText('Hello', 'EN', 'VI');
      return result !== null;
    } catch (error) {
      return false;
    }
  }
}

export const deeplTranslationService = new DeepLTranslationService();




