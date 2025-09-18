import axios from 'axios';

async function testPronunciationAPI() {
    console.log('🧪 Testing Pronunciation API...\n');
    
    try {
        // Test server health
        const healthResponse = await axios.get('http://localhost:3000/health');
        console.log('✅ Server health:', healthResponse.data.status);
        
        // Test pronunciation stats endpoint (sẽ fail vì cần auth)
        try {
            const statsResponse = await axios.get('http://localhost:3000/api/pronunciation/stats', {
                headers: {
                    'Authorization': 'Bearer fake-token'
                }
            });
            console.log('✅ Pronunciation stats API working');
        } catch (error: any) {
            if (error.response?.status === 401) {
                console.log('⚠️ Pronunciation stats API requires authentication (expected)');
            } else {
                console.log('❌ Pronunciation stats API error:', error.message);
            }
        }
        
        console.log('\n💡 Make sure:');
        console.log('1. User is logged in when testing');
        console.log('2. JWT token is valid');
        console.log('3. MongoDB connection is working');
        console.log('4. PronunciationScore collection exists');
        
    } catch (error: any) {
        console.error('❌ Test failed:', error.message);
    }
}

testPronunciationAPI();
