import axios from 'axios';
import { DictionaryEntry } from './dictionaryService';
import { CategorizedWord } from './groqCategorizerService';

export interface TranslatedVocabulary {
  word: string;
  meaning: string;
  pronunciation?: string;
  example?: string;
  exampleVi?: string;
  partOfSpeech?: string;
  partOfSpeechVi?: string;
  level: string;
  difficulty: string;
  category: string;
  categoryVi: string;
  synonyms: string[];
  antonyms: string[];
}

export class DeepLVocabularyService {
  private readonly deepLApiKey: string;
  private readonly deepLBaseUrl = 'https://api-free.deepl.com/v2/translate';
  
  constructor() {
    this.deepLApiKey = process.env.DEEPL_API_KEY || '';
    if (!this.deepLApiKey) {
      console.warn('⚠️ DEEPL_API_KEY not found, translations may fail');
    }
  }
  
  /**
   * Dịch text bằng DeepL
   */
  private async translateText(text: string, targetLang = 'VI'): Promise<string> {
    try {
      if (!this.deepLApiKey) {
        return text; // Fallback nếu không có API key
      }
      
      const response = await axios.post(this.deepLBaseUrl, 
        new URLSearchParams({
          auth_key: this.deepLApiKey,
          text: text,
          target_lang: targetLang,
          source_lang: 'EN'
        }),
        {
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded'
          },
          timeout: 10000
        }
      );
      
      return response.data.translations[0]?.text || text;
    } catch (error: any) {
      console.log(`❌ DeepL translation error for "${text}":`, error.message);
      return text; // Fallback to original text
    }
  }
  
  /**
   * Dịch batch texts
   */
  private async translateBatch(texts: string[]): Promise<string[]> {
    if (!this.deepLApiKey || texts.length === 0) {
      return texts;
    }
    
    try {
      const response = await axios.post(this.deepLBaseUrl,
        new URLSearchParams({
          auth_key: this.deepLApiKey,
          text: texts.join('\n'),
          target_lang: 'VI',
          source_lang: 'EN'
        }),
        {
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded'
          },
          timeout: 15000
        }
      );
      
      const translatedText = response.data.translations[0]?.text || texts.join('\n');
      return translatedText.split('\n');
    } catch (error: any) {
      console.log(`❌ DeepL batch translation error:`, error.message);
      return texts;
    }
  }
  
  /**
   * Chuyển đổi part of speech sang tiếng Việt
   */
  private getPartOfSpeechVi(pos: string): string {
    const mapping: Record<string, string> = {
      'noun': 'danh từ',
      'verb': 'động từ',
      'adjective': 'tính từ',
      'adverb': 'trạng từ',
      'pronoun': 'đại từ',
      'preposition': 'giới từ',
      'conjunction': 'liên từ',
      'interjection': 'thán từ',
      'determiner': 'từ hạn định',
      'article': 'mạo từ'
    };
    
    return mapping[pos.toLowerCase()] || pos;
  }
  
  /**
   * Tạo từ vựng hoàn chỉnh từ Dictionary + Groq + DeepL
   */
  async createTranslatedVocabulary(
    dictionaryEntry: DictionaryEntry,
    categorization: CategorizedWord
  ): Promise<TranslatedVocabulary | null> {
    try {
      console.log(`🌍 Creating translated vocabulary for: ${dictionaryEntry.word}`);
      
      const mainMeaning = dictionaryEntry.meanings[0];
      const mainDefinition = mainMeaning?.definitions[0];
      
      if (!mainDefinition) {
        return null;
      }
      
      // Chuẩn bị texts cần dịch
      const textsToTranslate = [
        mainDefinition.definition, // Nghĩa chính
        mainDefinition.example || '' // Ví dụ
      ].filter(Boolean);
      
      // Dịch batch
      const translations = await this.translateBatch(textsToTranslate);
      
      const result: TranslatedVocabulary = {
        word: dictionaryEntry.word,
        meaning: translations[0] || mainDefinition.definition,
        pronunciation: dictionaryEntry.phonetic,
        example: mainDefinition.example,
        exampleVi: translations[1] || mainDefinition.example,
        partOfSpeech: mainMeaning.partOfSpeech,
        partOfSpeechVi: this.getPartOfSpeechVi(mainMeaning.partOfSpeech),
        level: categorization.level,
        difficulty: categorization.difficulty,
        category: categorization.category,
        categoryVi: categorization.categoryVi,
        synonyms: mainDefinition.synonyms || [],
        antonyms: mainDefinition.antonyms || []
      };
      
      console.log(`  ✅ Created vocabulary: ${dictionaryEntry.word} → ${result.meaning}`);
      return result;
      
    } catch (error: any) {
      console.log(`❌ Error creating vocabulary for "${dictionaryEntry.word}":`, error.message);
      return null;
    }
  }
  
  /**
   * Xử lý batch vocabulary creation
   */
  async createBatchTranslatedVocabulary(
    dictionaryEntries: DictionaryEntry[],
    categorizations: CategorizedWord[]
  ): Promise<TranslatedVocabulary[]> {
    console.log(`🌍 Creating ${dictionaryEntries.length} translated vocabularies...`);
    
    const results: TranslatedVocabulary[] = [];
    
    for (let i = 0; i < dictionaryEntries.length; i++) {
      const entry = dictionaryEntries[i];
      const categorization = categorizations.find(c => c.word === entry.word);
      
      if (categorization) {
        const vocabulary = await this.createTranslatedVocabulary(entry, categorization);
        if (vocabulary) {
          results.push(vocabulary);
        }
        
        // Delay để tránh rate limit
        await new Promise(resolve => setTimeout(resolve, 200));
      }
    }
    
    console.log(`✅ Successfully created ${results.length} translated vocabularies`);
    return results;
  }
}

export const deepLVocabularyService = new DeepLVocabularyService();
