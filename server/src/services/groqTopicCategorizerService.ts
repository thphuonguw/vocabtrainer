import Groq from 'groq-sdk';

export interface TopicSuggestion {
  topicName: string;
  topicNameVi: string;
  confidence: number;
  reason: string;
}

export interface WordCategorization {
  word: string;
  suggestedTopics: TopicSuggestion[];
  level: 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';
  difficulty: 'beginner' | 'intermediate' | 'advanced';
}

export interface TopicExpansion {
  topicName: string;
  suggestedWords: Array<{
    word: string;
    reason: string;
    priority: number;
  }>;
}

class GroqTopicCategorizerService {
  private client: Groq;
  private readonly model = 'llama3-8b-8192';

  constructor() {
    const apiKey = process.env.GROQ_API_KEY;
    if (!apiKey) {
      console.warn('⚠️  GROQ_API_KEY not found in environment variables. AI categorization will be disabled.');
      this.client = null as any;
    } else {
      this.client = new Groq({ apiKey });
    }
  }

  async categorizeWord(word: string, definition: string, existingTopics: string[]): Promise<WordCategorization | null> {
    if (!this.client) {
      console.warn('⚠️  Groq client not configured, skipping word categorization');
      return null;
    }

    try {
      console.log(`🤖 Categorizing word: ${word}`);

      const prompt = `
You are an English vocabulary expert. Given a word and its definition, choose the MOST relevant topic from the provided list ONLY.

Word: "${word}"
Definition: "${definition}"
Existing topics (choose from these only): ${existingTopics.join(', ')}

Rules:
- Pick exactly ONE topic from the list if possible. If none fits, set topicName to "General" and topicNameVi to "Tổng hợp".
- Return CEFR level (A1..C2) and difficulty (beginner|intermediate|advanced).
- Output MUST be valid pure JSON (no code fences, no comments).

JSON schema:
{
  "topicName": "<one of existing topics or General>",
  "topicNameVi": "<vi translation>",
  "level": "A1|A2|B1|B2|C1|C2",
  "difficulty": "beginner|intermediate|advanced",
  "confidence": 0.0
}`;

      const completion = await this.client.chat.completions.create({
        messages: [
          {
            role: 'system',
            content: 'You are an expert English vocabulary teacher specializing in categorizing words by topics and difficulty levels. Always respond with valid JSON.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        model: this.model,
        temperature: 0.3,
        max_tokens: 500
      });

      const response = completion.choices[0]?.message?.content;
      if (!response) {
        console.error('❌ No response from Groq API');
        return null;
      }

      try {
        const result = JSON.parse(response) as WordCategorization;
        
        // Validate the response structure
        if (!result.word || !result.suggestedTopics || !Array.isArray(result.suggestedTopics)) {
          console.error('❌ Invalid response structure from Groq API');
          return null;
        }

        console.log(`✅ Successfully categorized word: ${word} → ${result.suggestedTopics.map(t => t.topicName).join(', ')}`);
        return result;

      } catch (parseError) {
        console.error('❌ Failed to parse Groq API response as JSON:', parseError);
        return null;
      }

    } catch (error: any) {
      console.error('❌ Groq API error:', error.message);
      return null;
    }
  }

  async expandTopicVocabulary(
    topicName: string, 
    topicDescription: string, 
    existingWords: string[], 
    targetCount: number = 10
  ): Promise<TopicExpansion | null> {
    if (!this.client) {
      console.warn('⚠️  Groq client not configured, skipping topic expansion');
      return null;
    }

    try {
      console.log(`🤖 Expanding vocabulary for topic: ${topicName}`);

      const prompt = `
You are an English vocabulary expert. Suggest new vocabulary words for the following topic.

Topic: "${topicName}"
Description: "${topicDescription}"
Existing words: ${existingWords.join(', ')}

Please suggest ${targetCount} new vocabulary words that:
1. Fit well with this topic
2. Are not in the existing words list
3. Are useful for English learners
4. Cover different difficulty levels
5. Are commonly used in real situations

Respond in JSON format:
{
  "topicName": "${topicName}",
  "suggestedWords": [
    {
      "word": "example",
      "reason": "Brief explanation why this word fits the topic",
      "priority": 9
    }
  ]
}

Guidelines:
- Priority should be 1-10 (10 = highest priority)
- Focus on practical, commonly used words
- Avoid overly technical or rare words
- Include different parts of speech (nouns, verbs, adjectives, etc.)
`;

      const completion = await this.client.chat.completions.create({
        messages: [
          {
            role: 'system',
            content: 'You are an expert English vocabulary teacher specializing in topic-based learning. Always respond with valid JSON.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        model: this.model,
        temperature: 0.5,
        max_tokens: 800
      });

      const response = completion.choices[0]?.message?.content;
      if (!response) {
        console.error('❌ No response from Groq API');
        return null;
      }

      try {
        const result = JSON.parse(response) as TopicExpansion;
        
        // Validate the response structure
        if (!result.suggestedWords || !Array.isArray(result.suggestedWords)) {
          console.error('❌ Invalid response structure from Groq API');
          return null;
        }

        // Filter out existing words (case-insensitive)
        const existingWordsLower = existingWords.map(w => w.toLowerCase());
        result.suggestedWords = result.suggestedWords.filter(
          item => !existingWordsLower.includes(item.word.toLowerCase())
        );

        console.log(`✅ Successfully expanded topic: ${topicName} → ${result.suggestedWords.length} new words`);
        return result;

      } catch (parseError) {
        console.error('❌ Failed to parse Groq API response as JSON:', parseError);
        return null;
      }

    } catch (error: any) {
      console.error('❌ Groq API error:', error.message);
      return null;
    }
  }

  async generateTopicIdeas(count: number = 5): Promise<Array<{
    name: string;
    nameVi: string;
    description: string;
    descriptionVi: string;
    level: string;
    difficulty: string;
    icon: string;
  }> | null> {
    if (!this.client) {
      console.warn('⚠️  Groq client not configured, skipping topic generation');
      return null;
    }

    try {
      console.log(`🤖 Generating ${count} new topic ideas`);

      const prompt = `
You are an English vocabulary expert. Generate ${count} new learning topics for English vocabulary.

Each topic should:
1. Be practical and useful for English learners
2. Cover common real-life situations
3. Have clear scope and focus
4. Be suitable for different proficiency levels

Respond in JSON format:
{
  "topics": [
    {
      "name": "Topic Name in English",
      "nameVi": "Tên chủ đề tiếng Việt",
      "description": "Brief description in English",
      "descriptionVi": "Mô tả ngắn gọn tiếng Việt",
      "level": "A1",
      "difficulty": "beginner",
      "icon": "🏠"
    }
  ]
}

Guidelines:
- Use appropriate emoji icons for each topic
- Level should be A1, A2, B1, B2, C1, or C2
- Difficulty should be beginner, intermediate, or advanced
- Vietnamese translations should be natural and accurate
- Topics should be distinct and non-overlapping
`;

      const completion = await this.client.chat.completions.create({
        messages: [
          {
            role: 'system',
            content: 'You are an expert English vocabulary teacher specializing in curriculum design. Always respond with valid JSON.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        model: this.model,
        temperature: 0.7,
        max_tokens: 1000
      });

      const response = completion.choices[0]?.message?.content;
      if (!response) {
        console.error('❌ No response from Groq API');
        return null;
      }

      try {
        const result = JSON.parse(response);
        
        if (!result.topics || !Array.isArray(result.topics)) {
          console.error('❌ Invalid response structure from Groq API');
          return null;
        }

        console.log(`✅ Successfully generated ${result.topics.length} topic ideas`);
        return result.topics;

      } catch (parseError) {
        console.error('❌ Failed to parse Groq API response as JSON:', parseError);
        return null;
      }

    } catch (error: any) {
      console.error('❌ Groq API error:', error.message);
      return null;
    }
  }

  isConfigured(): boolean {
    return Boolean(this.client);
  }

  async checkApiHealth(): Promise<boolean> {
    if (!this.client) {
      return false;
    }

    try {
      const result = await this.categorizeWord('test', 'a simple test word', ['General']);
      return result !== null;
    } catch (error) {
      return false;
    }
  }
}

export const groqTopicCategorizerService = new GroqTopicCategorizerService();



