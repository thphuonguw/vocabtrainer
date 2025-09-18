import axios from 'axios';

export interface DictionaryApiPhonetic {
  text?: string;
  audio?: string;
}

export interface DictionaryApiMeaning {
  partOfSpeech: string;
  definitions: Array<{
    definition: string;
    example?: string;
    synonyms?: string[];
    antonyms?: string[];
  }>;
  synonyms?: string[];
  antonyms?: string[];
}

export interface DictionaryApiResponse {
  word: string;
  phonetic?: string;
  phonetics?: DictionaryApiPhonetic[];
  meanings?: DictionaryApiMeaning[];
  sourceUrls?: string[];
}

class DictionaryApiService {
  private readonly baseUrl = 'https://api.dictionaryapi.dev/api/v2/entries/en';
  private readonly timeout = 10000;

  async getWordDefinition(word: string): Promise<DictionaryApiResponse | null> {
    try {
      console.log(`📖 Fetching definition for word: ${word}`);
      
      const response = await axios.get(`${this.baseUrl}/${encodeURIComponent(word.toLowerCase())}`, {
        timeout: this.timeout,
        headers: {
          'User-Agent': 'EnglishVocab-Learning-App/1.0'
        }
      });

      if (!response.data || !Array.isArray(response.data) || response.data.length === 0) {
        console.log(`❌ No definition found for word: ${word}`);
        return null;
      }

      const data = response.data[0] as DictionaryApiResponse;
      
      // Validate required fields
      if (!data.word || !data.meanings || data.meanings.length === 0) {
        console.log(`❌ Invalid data structure for word: ${word}`);
        return null;
      }

      console.log(`✅ Successfully fetched definition for: ${word}`);
      return data;

    } catch (error: any) {
      if (error.response?.status === 404) {
        console.log(`❌ Word not found in dictionary: ${word}`);
        return null;
      }
      
      console.error(`❌ Dictionary API error for word "${word}":`, error.message);
      return null;
    }
  }

  async getMultipleWords(words: string[]): Promise<Map<string, DictionaryApiResponse>> {
    const results = new Map<string, DictionaryApiResponse>();
    const batchSize = 5; // Limit concurrent requests
    
    console.log(`📖 Fetching definitions for ${words.length} words in batches of ${batchSize}`);

    for (let i = 0; i < words.length; i += batchSize) {
      const batch = words.slice(i, i + batchSize);
      const promises = batch.map(async (word) => {
        const result = await this.getWordDefinition(word);
        return { word, result };
      });

      const batchResults = await Promise.allSettled(promises);
      
      batchResults.forEach((promiseResult) => {
        if (promiseResult.status === 'fulfilled' && promiseResult.value.result) {
          results.set(promiseResult.value.word, promiseResult.value.result);
        }
      });

      // Add delay between batches to be respectful to the API
      if (i + batchSize < words.length) {
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
    }

    console.log(`✅ Successfully fetched ${results.size}/${words.length} word definitions`);
    return results;
  }

  getBestPhonetic(phonetics?: DictionaryApiPhonetic[]): { text?: string; audio?: string } {
    if (!phonetics || phonetics.length === 0) {
      return {};
    }

    // Prefer phonetic with both text and audio
    const withBoth = phonetics.find(p => p.text && p.audio);
    if (withBoth) {
      return { text: withBoth.text, audio: withBoth.audio };
    }

    // Fallback to any phonetic with text
    const withText = phonetics.find(p => p.text);
    if (withText) {
      return { text: withText.text, audio: withText.audio };
    }

    // Last resort: any phonetic with audio
    const withAudio = phonetics.find(p => p.audio);
    if (withAudio) {
      return { text: withAudio.text, audio: withAudio.audio };
    }

    return {};
  }

  extractBestMeanings(meanings: DictionaryApiMeaning[], limit: number = 3): Array<{
    partOfSpeech: string;
    definition: string;
    example?: string;
    synonyms: string[];
    antonyms: string[];
  }> {
    const result: Array<{
      partOfSpeech: string;
      definition: string;
      example?: string;
      synonyms: string[];
      antonyms: string[];
    }> = [];

    for (const meaning of meanings.slice(0, limit)) {
      if (!meaning.definitions || meaning.definitions.length === 0) continue;

      // Get the first definition (usually the most common)
      const definition = meaning.definitions[0];
      
      result.push({
        partOfSpeech: meaning.partOfSpeech,
        definition: definition.definition,
        example: definition.example,
        synonyms: [
          ...(definition.synonyms || []),
          ...(meaning.synonyms || [])
        ].slice(0, 5), // Limit synonyms
        antonyms: [
          ...(definition.antonyms || []),
          ...(meaning.antonyms || [])
        ].slice(0, 5) // Limit antonyms
      });
    }

    return result;
  }
}

export const dictionaryApiService = new DictionaryApiService();




