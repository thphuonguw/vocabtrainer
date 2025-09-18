import Groq from 'groq-sdk';
import { DictionaryEntry } from './dictionaryService';

export interface CategorizedWord {
  word: string;
  category: string;
  categoryVi: string;
  subcategory?: string;
  difficulty: 'easy' | 'medium' | 'hard';
  level: 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';
  priority: number; // 1-10, càng cao càng quan trọng
}

export class GroqCategorizerService {
  private groq: Groq;
  
  constructor() {
    this.groq = new Groq({
      apiKey: process.env.GROQ_API_KEY
    });
  }
  
  /**
   * Phân loại một từ vào chủ đề phù hợp
   */
  async categorizeWord(dictionaryEntry: DictionaryEntry): Promise<CategorizedWord | null> {
    try {
      const prompt = `
Analyze this English word and categorize it for English learning:

Word: "${dictionaryEntry.word}"
Phonetic: ${dictionaryEntry.phonetic || 'N/A'}
Meanings: ${dictionaryEntry.meanings.map(m => 
  `${m.partOfSpeech}: ${m.definitions[0]?.definition}`
).join('; ')}

Please categorize this word and respond ONLY with a JSON object in this exact format:
{
  "category": "one of: Family, Food, Animals, Colors, Body, Clothes, Weather, School, Travel, Work, Health, Technology, Sports, Home, Nature, Transportation, Entertainment, Shopping, Emotions, Time",
  "categoryVi": "Vietnamese translation of category",
  "subcategory": "more specific category if applicable",
  "difficulty": "easy/medium/hard based on word complexity",
  "level": "A1/A2/B1/B2/C1/C2 based on CEFR standards",
  "priority": 8
}

Rules:
- Choose the MOST appropriate main category
- difficulty: easy (common daily words), medium (less common), hard (academic/technical)
- level: A1-A2 (basic), B1-B2 (intermediate), C1-C2 (advanced)
- priority: 1-10 (10 = most important for learners)
- If word doesn't fit any category well, use "General"
`;

      const completion = await this.groq.chat.completions.create({
        messages: [{ role: 'user', content: prompt }],
        model: process.env.GROQ_MODEL || 'llama-3.3-70b-versatile',
        temperature: 0.3,
        max_tokens: 200
      });

      const response = completion.choices[0]?.message?.content?.trim();
      if (!response) return null;

      try {
        const categorization = JSON.parse(response);
        
        return {
          word: dictionaryEntry.word,
          category: categorization.category || 'General',
          categoryVi: categorization.categoryVi || 'Tổng quát',
          subcategory: categorization.subcategory,
          difficulty: categorization.difficulty || 'medium',
          level: categorization.level || 'A2',
          priority: categorization.priority || 5
        };
      } catch (parseError) {
        console.log(`❌ JSON parse error for "${dictionaryEntry.word}":`, parseError);
        return null;
      }
      
    } catch (error: any) {
      console.log(`❌ Groq categorization error for "${dictionaryEntry.word}":`, error.message);
      return null;
    }
  }
  
  /**
   * Phân loại batch từ vựng
   */
  async categorizeBatch(dictionaryEntries: DictionaryEntry[]): Promise<CategorizedWord[]> {
    console.log(`🤖 Categorizing ${dictionaryEntries.length} words with Groq AI...`);
    const results: CategorizedWord[] = [];
    
    // Xử lý từng từ một để tránh rate limit
    for (const entry of dictionaryEntries) {
      const categorized = await this.categorizeWord(entry);
      if (categorized) {
        results.push(categorized);
        console.log(`  ✅ Categorized: ${entry.word} → ${categorized.category}`);
      }
      
      // Delay để tránh rate limit
      await new Promise(resolve => setTimeout(resolve, 500));
    }
    
    console.log(`✅ Successfully categorized ${results.length}/${dictionaryEntries.length} words`);
    return results;
  }
  
  /**
   * Tạo mô tả chủ đề bằng AI
   */
  async generateTopicDescription(categoryName: string, words: string[]): Promise<{description: string, descriptionVi: string}> {
    try {
      const prompt = `
Create a brief description for this vocabulary topic:

Topic: ${categoryName}
Sample words: ${words.slice(0, 10).join(', ')}

Please respond with a JSON object:
{
  "description": "Brief English description (1-2 sentences)",
  "descriptionVi": "Vietnamese translation of the description"
}
`;

      const completion = await this.groq.chat.completions.create({
        messages: [{ role: 'user', content: prompt }],
        model: process.env.GROQ_MODEL || 'llama-3.3-70b-versatile',
        temperature: 0.5,
        max_tokens: 150
      });

      const response = completion.choices[0]?.message?.content?.trim();
      if (response) {
        const parsed = JSON.parse(response);
        return {
          description: parsed.description || `Learn vocabulary about ${categoryName.toLowerCase()}`,
          descriptionVi: parsed.descriptionVi || `Học từ vựng về ${categoryName.toLowerCase()}`
        };
      }
    } catch (error) {
      console.log(`❌ Error generating description for ${categoryName}:`, error);
    }
    
    return {
      description: `Learn vocabulary about ${categoryName.toLowerCase()}`,
      descriptionVi: `Học từ vựng về ${categoryName.toLowerCase()}`
    };
  }
  
  /**
   * Helper method to get Vietnamese category name
   */
  private getCategoryVi(category: string): string {
    const mapping: Record<string, string> = {
      'Family': 'Gia đình',
      'Food': 'Thức ăn',
      'Animals': 'Động vật',
      'Colors': 'Màu sắc',
      'Body': 'Cơ thể',
      'Clothes': 'Quần áo',
      'Weather': 'Thời tiết',
      'School': 'Trường học',
      'Travel': 'Du lịch',
      'Work': 'Công việc',
      'Health': 'Sức khỏe',
      'Technology': 'Công nghệ',
      'Sports': 'Thể thao',
      'Home': 'Nhà ở',
      'Nature': 'Thiên nhiên',
      'Transportation': 'Giao thông',
      'Entertainment': 'Giải trí',
      'Shopping': 'Mua sắm',
      'Emotions': 'Cảm xúc',
      'Time': 'Thời gian',
      'General': 'Tổng quát'
    };
    
    return mapping[category] || 'Tổng quát';
  }
}

export const groqCategorizerService = new GroqCategorizerService();
