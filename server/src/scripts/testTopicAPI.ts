import axios from 'axios';

const API_BASE = process.env.API_BASE || 'http://localhost:3000/api';
const TEST_TOKEN = process.env.TEST_TOKEN || '';

interface TestResult {
  endpoint: string;
  method: string;
  success: boolean;
  status?: number;
  error?: string;
  data?: any;
}

class TopicAPITester {
  private token: string;
  private results: TestResult[] = [];

  constructor(token: string) {
    this.token = token;
  }

  private async makeRequest(method: 'GET' | 'POST', endpoint: string, data?: any): Promise<TestResult> {
    const result: TestResult = {
      endpoint,
      method,
      success: false
    };

    try {
      const config = {
        method: method.toLowerCase(),
        url: `${API_BASE}${endpoint}`,
        headers: {
          'Authorization': `Bearer ${this.token}`,
          'Content-Type': 'application/json'
        },
        ...(data && { data })
      };

      const response = await axios(config);
      result.success = true;
      result.status = response.status;
      result.data = response.data;
      
      console.log(`✅ ${method} ${endpoint} - Status: ${response.status}`);
      
    } catch (error: any) {
      result.success = false;
      result.status = error.response?.status;
      result.error = error.message;
      
      console.log(`❌ ${method} ${endpoint} - Error: ${error.message}`);
      if (error.response?.data) {
        console.log(`   Response:`, error.response.data);
      }
    }

    this.results.push(result);
    return result;
  }

  async testGetTopics() {
    console.log('\n📚 Testing GET /topics');
    return await this.makeRequest('GET', '/topics');
  }

  async testGetVocabularyByTopic(topicId: string) {
    console.log(`\n📖 Testing GET /topics/${topicId}/vocabulary`);
    return await this.makeRequest('GET', `/topics/${topicId}/vocabulary`);
  }

  async testGetTopicProgress(topicId: string) {
    console.log(`\n📊 Testing GET /topics/${topicId}/progress`);
    return await this.makeRequest('GET', `/topics/${topicId}/progress`);
  }

  async testUpdateProgress(topicId: string, word: string) {
    console.log(`\n✏️  Testing POST /topics/progress/update`);
    return await this.makeRequest('POST', '/topics/progress/update', {
      topicId,
      word,
      status: 'learning',
      isCorrect: true,
      studyTimeSeconds: 30
    });
  }

  async testCreateTopic() {
    console.log('\n🆕 Testing POST /topics (create topic)');
    return await this.makeRequest('POST', '/topics', {
      name: 'Test Topic',
      nameVi: 'Chủ đề Test',
      description: 'A test topic for API testing',
      descriptionVi: 'Một chủ đề test cho việc kiểm tra API',
      icon: '🧪',
      color: '#FF6B6B',
      level: 'A1',
      difficulty: 'beginner',
      tags: ['test'],
      sortOrder: 999
    });
  }

  async testGenerateVocabulary(topicId: string) {
    console.log(`\n🔧 Testing POST /topics/${topicId}/generate`);
    return await this.makeRequest('POST', `/topics/${topicId}/generate`, {
      targetCount: 5,
      sourceWords: ['test', 'example', 'sample', 'demo', 'trial']
    });
  }

  async runAllTests(): Promise<void> {
    console.log('🚀 Starting Topic API Tests...\n');
    console.log(`API Base: ${API_BASE}`);
    console.log(`Token: ${this.token ? 'Provided' : 'Missing'}\n`);

    if (!this.token) {
      console.error('❌ No test token provided. Set TEST_TOKEN environment variable.');
      return;
    }

    // Test 1: Get Topics
    const topicsResult = await this.testGetTopics();
    
    let testTopicId: string | null = null;
    if (topicsResult.success && topicsResult.data?.data?.topics?.length > 0) {
      testTopicId = topicsResult.data.data.topics[0]._id;
      console.log(`   Using topic ID for further tests: ${testTopicId}`);
    }

    // Test 2: Get Vocabulary by Topic (if we have a topic)
    if (testTopicId) {
      const vocabResult = await this.testGetVocabularyByTopic(testTopicId);
      
      // Test 3: Get Topic Progress
      await this.testGetTopicProgress(testTopicId);
      
      // Test 4: Update Progress (if we have vocabulary)
      if (vocabResult.success && vocabResult.data?.data?.vocabulary?.length > 0) {
        const firstWord = vocabResult.data.data.vocabulary[0].word;
        await this.testUpdateProgress(testTopicId, firstWord);
      }
      
      // Test 5: Generate Vocabulary
      await this.testGenerateVocabulary(testTopicId);
    }

    // Test 6: Create Topic
    const createResult = await this.testCreateTopic();
    if (createResult.success && createResult.data?.data?._id) {
      console.log(`   Created test topic with ID: ${createResult.data.data._id}`);
    }

    // Print Summary
    this.printSummary();
  }

  private printSummary(): void {
    console.log('\n📋 Test Summary:');
    console.log('================');
    
    const successful = this.results.filter(r => r.success).length;
    const total = this.results.length;
    
    console.log(`Total Tests: ${total}`);
    console.log(`Successful: ${successful}`);
    console.log(`Failed: ${total - successful}`);
    console.log(`Success Rate: ${((successful / total) * 100).toFixed(1)}%\n`);

    // Detail results
    this.results.forEach(result => {
      const status = result.success ? '✅' : '❌';
      const statusCode = result.status ? ` (${result.status})` : '';
      console.log(`${status} ${result.method} ${result.endpoint}${statusCode}`);
      if (!result.success && result.error) {
        console.log(`   Error: ${result.error}`);
      }
    });

    console.log('\n🎯 Test completed!');
  }
}

// Run tests if this file is executed directly
if (require.main === module) {
  const tester = new TopicAPITester(TEST_TOKEN);
  tester.runAllTests().catch(error => {
    console.error('❌ Test execution failed:', error);
    process.exit(1);
  });
}

export { TopicAPITester };