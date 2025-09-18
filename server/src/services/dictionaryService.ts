import axios from 'axios';

export interface DictionaryEntry {
  word: string;
  phonetic?: string;
  meanings: {
    partOfSpeech: string;
    definitions: {
      definition: string;
      example?: string;
      synonyms?: string[];
      antonyms?: string[];
    }[];
  }[];
}

export class DictionaryService {
  private readonly baseUrl = 'https://api.dictionaryapi.dev/api/v2/entries/en';
  
  /**
   * Lấy thông tin từ từ Dictionary API
   */
  async getWordDefinition(word: string): Promise<DictionaryEntry | null> {
    try {
      console.log(`📚 Fetching dictionary data for: ${word}`);
      
      const response = await axios.get(`${this.baseUrl}/${word.toLowerCase()}`, {
        timeout: 10000
      });
      
      if (response.data && response.data.length > 0) {
        const entry = response.data[0];
        
        return {
          word: entry.word,
          phonetic: entry.phonetic || entry.phonetics?.[0]?.text,
          meanings: entry.meanings.map((meaning: any) => ({
            partOfSpeech: meaning.partOfSpeech,
            definitions: meaning.definitions.slice(0, 3).map((def: any) => ({
              definition: def.definition,
              example: def.example,
              synonyms: def.synonyms?.slice(0, 3) || [],
              antonyms: def.antonyms?.slice(0, 3) || []
            }))
          }))
        };
      }
      
      return null;
    } catch (error: any) {
      console.log(`❌ Dictionary API error for "${word}":`, error.message);
      return null;
    }
  }
  
  /**
   * Lấy danh sách từ phổ biến theo level
   */
  getCommonWordsByLevel(level: 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2'): string[] {
    const wordLists = {
      A1: [
        'apple', 'book', 'car', 'dog', 'eat', 'family', 'good', 'house', 'love', 'name',
        'school', 'water', 'work', 'year', 'big', 'small', 'new', 'old', 'happy', 'sad',
        'red', 'blue', 'green', 'white', 'black', 'mother', 'father', 'brother', 'sister', 'friend',
        'food', 'milk', 'bread', 'fish', 'meat', 'head', 'hand', 'foot', 'eye', 'ear',
        'shirt', 'pants', 'shoes', 'hat', 'dress', 'hot', 'cold', 'sunny', 'rain', 'snow'
      ],
      A2: [
        'adventure', 'airport', 'animal', 'apartment', 'beautiful', 'bicycle', 'breakfast', 'business', 'camera', 'computer',
        'dangerous', 'different', 'dinner', 'doctor', 'expensive', 'festival', 'guitar', 'holiday', 'important', 'interesting',
        'kitchen', 'language', 'market', 'music', 'newspaper', 'office', 'painting', 'police', 'question', 'restaurant',
        'station', 'student', 'teacher', 'television', 'university', 'vacation', 'vegetable', 'weather', 'weekend', 'yesterday',
        'hospital', 'medicine', 'healthy', 'exercise', 'shopping', 'clothes', 'season', 'spring', 'summer', 'winter'
      ],
      B1: [
        'achievement', 'advantage', 'agriculture', 'application', 'architecture', 'atmosphere', 'audience', 'behavior', 'campaign', 'candidate',
        'certificate', 'challenge', 'character', 'civilization', 'climate', 'colleague', 'communication', 'community', 'competition', 'confidence',
        'consequence', 'conservation', 'construction', 'contribution', 'cooperation', 'creativity', 'criticism', 'culture', 'democracy', 'development',
        'discrimination', 'economy', 'education', 'election', 'emergency', 'employment', 'environment', 'equipment', 'establishment', 'examination',
        'experience', 'explanation', 'exploration', 'expression', 'facility', 'generation', 'government', 'improvement', 'independence', 'industry'
      ],
      B2: [
        'acceleration', 'accessibility', 'accommodation', 'accumulation', 'administration', 'advertisement', 'appreciation', 'architecture', 'association', 'authorization',
        'availability', 'breakthrough', 'bureaucracy', 'calculation', 'capability', 'characteristic', 'classification', 'collaboration', 'combination', 'commitment',
        'communication', 'compensation', 'comprehension', 'concentration', 'consideration', 'constitution', 'construction', 'consultation', 'contemporary', 'contribution',
        'coordination', 'corporation', 'correspondence', 'demonstration', 'determination', 'discrimination', 'distribution', 'documentation', 'effectiveness', 'establishment',
        'examination', 'explanation', 'exploration', 'identification', 'implementation', 'independence', 'infrastructure', 'investigation', 'maintenance', 'organization'
      ],
      C1: [
        'abstraction', 'acceleration', 'accommodation', 'accumulation', 'administration', 'amplification', 'anticipation', 'appreciation', 'approximation', 'articulation',
        'assimilation', 'authorization', 'categorization', 'characterization', 'classification', 'collaboration', 'commemoration', 'commercialization', 'communication', 'compensation',
        'comprehension', 'concentration', 'conceptualization', 'configuration', 'consideration', 'consolidation', 'constitution', 'contemplation', 'contradiction', 'contribution',
        'coordination', 'correspondence', 'crystallization', 'decentralization', 'deforestation', 'demonstration', 'determination', 'differentiation', 'discrimination', 'documentation',
        'elaboration', 'establishment', 'experimentation', 'exploitation', 'exploration', 'identification', 'implementation', 'industrialization', 'infrastructure', 'investigation'
      ],
      C2: [
        'abstraction', 'acceleration', 'accommodation', 'accumulation', 'administration', 'amplification', 'anticipation', 'appreciation', 'approximation', 'articulation',
        'assimilation', 'authorization', 'categorization', 'characterization', 'circumnavigation', 'classification', 'collaboration', 'commemoration', 'commercialization', 'communication',
        'compensation', 'comprehension', 'concentration', 'conceptualization', 'configuration', 'consideration', 'consolidation', 'constitution', 'contemplation', 'contradiction',
        'contribution', 'coordination', 'correspondence', 'crystallization', 'decentralization', 'deforestation', 'demonstration', 'determination', 'differentiation', 'discrimination',
        'documentation', 'elaboration', 'establishment', 'experimentation', 'exploitation', 'exploration', 'identification', 'implementation', 'industrialization', 'infrastructure'
      ]
    };
    
    return wordLists[level] || wordLists.A1;
  }
  
  /**
   * Lấy batch từ vựng với thông tin chi tiết
   */
  async getBatchWordDefinitions(words: string[]): Promise<DictionaryEntry[]> {
    console.log(`📚 Fetching definitions for ${words.length} words...`);
    const results: DictionaryEntry[] = [];
    
    // Giới hạn 5 từ cùng lúc để tránh rate limit
    const batchSize = 5;
    for (let i = 0; i < words.length; i += batchSize) {
      const batch = words.slice(i, i + batchSize);
      
      const promises = batch.map(word => this.getWordDefinition(word));
      const batchResults = await Promise.all(promises);
      
      batchResults.forEach(result => {
        if (result) results.push(result);
      });
      
      // Delay giữa các batch
      if (i + batchSize < words.length) {
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
    }
    
    console.log(`✅ Successfully fetched ${results.length}/${words.length} definitions`);
    return results;
  }
}

export const dictionaryService = new DictionaryService();
