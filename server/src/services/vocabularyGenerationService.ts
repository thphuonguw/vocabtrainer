import { dictionaryApiService, DictionaryApiResponse } from './dictionaryApiService';
import { deeplTranslationService } from './deeplTranslationService';
import { groqTopicCategorizerService } from './groqTopicCategorizerService';
import { Topic, ITopic } from '../models/Topic';
import { Vocabulary, IVocabulary, IMeaning } from '../models/Vocabulary';
import mongoose from 'mongoose';

export interface VocabularyGenerationResult {
  success: boolean;
  wordsAdded: number;
  wordsSkipped: number;
  errors: string[];
}

class VocabularyGenerationService {
  
  async generateVocabularyForTopic(
    topicId: string | mongoose.Types.ObjectId, 
    targetCount: number = 10,
    sourceWords?: string[],
    userId?: string
  ): Promise<VocabularyGenerationResult> {
    const result: VocabularyGenerationResult = {
      success: false,
      wordsAdded: 0,
      wordsSkipped: 0,
      errors: []
    };

    try {
      // Get topic information
      const topic = await Topic.findById(topicId);
      if (!topic) {
        result.errors.push('Topic not found');
        return result;
      }

      console.log(`🔄 Generating vocabulary for topic: ${topic.name} (target: ${targetCount} words)`);

      // Get existing vocabulary count
      const existingCount = await Vocabulary.countDocuments({ 
        topicId: new mongoose.Types.ObjectId(topicId),
        isActive: true 
      });

      if (existingCount >= targetCount) {
        console.log(`ℹ️  Topic already has ${existingCount} words (target: ${targetCount}), skipping generation`);
        result.success = true;
        return result;
      }

      const wordsToGenerate = targetCount - existingCount;
      console.log(`📝 Need to generate ${wordsToGenerate} more words`);

      // Get words to process
      let wordsToProcess: string[] = [];
      
      if (sourceWords && sourceWords.length > 0) {
        wordsToProcess = sourceWords.slice(0, wordsToGenerate);
      } else {
        // Use Groq to suggest words for this topic
        const existingWords = await Vocabulary.find({ 
          topicId: new mongoose.Types.ObjectId(topicId),
          isActive: true 
        }).distinct('word');

        const expansion = await groqTopicCategorizerService.expandTopicVocabulary(
          topic.name,
          topic.description || topic.descriptionVi || '',
          existingWords,
          wordsToGenerate
        );

        if (expansion && expansion.suggestedWords.length > 0) {
          wordsToProcess = expansion.suggestedWords
            .sort((a, b) => b.priority - a.priority)
            .slice(0, wordsToGenerate)
            .map(item => item.word);
        }
      }

      if (wordsToProcess.length === 0) {
        result.errors.push('No words to process');
        return result;
      }

      console.log(`📚 Processing ${wordsToProcess.length} words: ${wordsToProcess.join(', ')}`);

      // Process each word
      for (const word of wordsToProcess) {
        try {
          const success = await this.processWordForTopic(word, topic, userId);
          if (success) {
            result.wordsAdded++;
          } else {
            result.wordsSkipped++;
          }
        } catch (error: any) {
          console.error(`❌ Error processing word "${word}":`, error.message);
          result.errors.push(`Failed to process word "${word}": ${error.message}`);
          result.wordsSkipped++;
        }
      }

      // Update topic vocabulary count
      await this.updateTopicVocabularyCount(topicId);

      result.success = result.wordsAdded > 0 || result.wordsSkipped === wordsToProcess.length;
      console.log(`✅ Vocabulary generation completed: ${result.wordsAdded} added, ${result.wordsSkipped} skipped`);

    } catch (error: any) {
      console.error('❌ Vocabulary generation error:', error);
      result.errors.push(`Generation failed: ${error.message}`);
    }

    return result;
  }

  private async processWordForTopic(word: string, topic: ITopic, userId?: string): Promise<boolean> {
    try {
      // Check if word already exists in this topic
      const existing = await Vocabulary.findOne({ 
        topicId: topic._id,
        word: word.toLowerCase(),
        isActive: true
      });

      if (existing) {
        console.log(`ℹ️  Word "${word}" already exists in topic "${topic.name}"`);
        return false;
      }

      // Get definition from Dictionary API
      const dictionaryData = await dictionaryApiService.getWordDefinition(word);
      if (!dictionaryData) {
        console.log(`❌ No dictionary data found for word: ${word}`);
        return false;
      }

      // Extract phonetic and audio
      const phoneticData = dictionaryApiService.getBestPhonetic(dictionaryData.phonetics);
      
      // Extract and limit meanings
      const rawMeanings = dictionaryApiService.extractBestMeanings(dictionaryData.meanings || [], 2);
      if (rawMeanings.length === 0) {
        console.log(`❌ No valid meanings found for word: ${word}`);
        return false;
      }

      // Translate definitions and examples
      const meanings: IMeaning[] = [];
      for (const meaning of rawMeanings) {
        let viDef: string | undefined = undefined;
        let viEx: string | undefined = undefined;

        // Use DeepL if configured, otherwise fallback to Groq/Gemini via translationController utilities
        if (deeplTranslationService.isConfigured()) {
          const t = await deeplTranslationService.translateDefinitionAndExample(
            meaning.definition,
            meaning.example
          );
          viDef = t.definition;
          viEx = t.example;
        } else {
          try {
            // Fallback: try Groq then Gemini for single definition
            const viaGroq = await import('../config/groq').then(m => m.translateWithGroq(meaning.definition, 'Vietnamese', 'English'));
            const viaGemini = !viaGroq ? await import('../config/gemini').then(m => m.translateWithGemini(meaning.definition, 'Vietnamese', 'English')) : null;
            viDef = (viaGroq || viaGemini || meaning.definition) as string;

            if (meaning.example) {
              const exGroq = await import('../config/groq').then(m => m.translateWithGroq(meaning.example as string, 'Vietnamese', 'English'));
              const exGemini = !exGroq ? await import('../config/gemini').then(m => m.translateWithGemini(meaning.example as string, 'Vietnamese', 'English')) : null;
              viEx = (exGroq || exGemini || meaning.example) as string;
            }
          } catch (_) {
            viDef = meaning.definition;
            viEx = meaning.example;
          }
        }

        meanings.push({
          partOfSpeech: meaning.partOfSpeech,
          definition: meaning.definition,
          example: meaning.example,
          vi: {
            definition: viDef || meaning.definition,
            example: viEx
          }
        });
      }

      // Use Groq to determine level and difficulty if needed
      let level = topic.level;
      let difficulty = topic.difficulty;

      if (groqTopicCategorizerService.isConfigured()) {
        const categorization = await groqTopicCategorizerService.categorizeWord(
          word,
          meanings[0].definition,
          [topic.name]
        );

        if (categorization) {
          level = categorization.level;
          difficulty = categorization.difficulty;
        }
      }

      // Create vocabulary entry
      const vocabulary = new Vocabulary({
        topicId: topic._id,
        word: word.toLowerCase(),
        phonetic: phoneticData.text || dictionaryData.phonetic,
        audioUrl: phoneticData.audio,
        meanings,
        synonyms: rawMeanings.flatMap(m => m.synonyms).slice(0, 5),
        antonyms: rawMeanings.flatMap(m => m.antonyms).slice(0, 5),
        level,
        difficulty,
        source: 'dictionaryapi',
        userId: userId ? new mongoose.Types.ObjectId(userId) : null,
        isActive: true
      });

      await vocabulary.save();
      console.log(`✅ Successfully added word "${word}" to topic "${topic.name}"`);
      return true;

    } catch (error: any) {
      console.error(`❌ Error processing word "${word}":`, error);
      return false;
    }
  }

  async updateTopicVocabularyCount(topicId: string | mongoose.Types.ObjectId): Promise<void> {
    try {
      const count = await Vocabulary.countDocuments({ 
        topicId: new mongoose.Types.ObjectId(topicId),
        isActive: true 
      });

      await Topic.findByIdAndUpdate(topicId, { vocabularyCount: count });
      console.log(`📊 Updated vocabulary count for topic: ${count}`);
    } catch (error: any) {
      console.error('❌ Error updating topic vocabulary count:', error);
    }
  }

  async generateVocabularyForAllTopics(wordsPerTopic: number = 5, userId?: string): Promise<{
    totalProcessed: number;
    totalWordsAdded: number;
    results: Array<{ topicId: string; topicName: string; result: VocabularyGenerationResult }>;
  }> {
    console.log(`🔄 Starting vocabulary generation for all active topics (${wordsPerTopic} words per topic)`);
    
    const topics = await Topic.find({ isActive: true }).sort({ sortOrder: 1, name: 1 });
    const results: Array<{ topicId: string; topicName: string; result: VocabularyGenerationResult }> = [];
    let totalWordsAdded = 0;

    for (const topic of topics) {
      console.log(`\n📚 Processing topic: ${topic.name} (${topic.nameVi})`);
      
      const result = await this.generateVocabularyForTopic(topic._id as string, topic.vocabularyCount + wordsPerTopic, undefined, userId);
      
      results.push({
        topicId: (topic._id as string).toString(),
        topicName: topic.name,
        result
      });

      totalWordsAdded += result.wordsAdded;

      // Add delay between topics to be respectful to external APIs
      await new Promise(resolve => setTimeout(resolve, 2000));
    }

    console.log(`\n✅ Vocabulary generation completed for all topics:`);
    console.log(`📊 Topics processed: ${topics.length}`);
    console.log(`📝 Total words added: ${totalWordsAdded}`);
    
    return {
      totalProcessed: topics.length,
      totalWordsAdded,
      results
    };
  }

  async checkServicesHealth(): Promise<{
    dictionaryApi: boolean;
    deepl: boolean;
    groq: boolean;
  }> {
    const [dictionaryHealth, deeplHealth, groqHealth] = await Promise.allSettled([
      dictionaryApiService.getWordDefinition('test'),
      deeplTranslationService.checkApiHealth(),
      groqTopicCategorizerService.checkApiHealth()
    ]);

    return {
      dictionaryApi: dictionaryHealth.status === 'fulfilled' && dictionaryHealth.value !== null,
      deepl: deeplHealth.status === 'fulfilled' && deeplHealth.value === true,
      groq: groqHealth.status === 'fulfilled' && groqHealth.value === true
    };
  }
}

export const vocabularyGenerationService = new VocabularyGenerationService();
