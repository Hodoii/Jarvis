const axios = require('axios');

class SageMemoryClient {
    constructor(baseURL = 'http://localhost:5000') {
        this.baseURL = baseURL;
    }

    // Search conversations semantically
    async search(query, nResults = 5) {
        const response = await axios.post(`${this.baseURL}/search`, {
            query,
            n_results: nResults
        });
        return response.data;
    }

    // Get context for current situation
    async getContext(situation, themes = [], nResults = 5) {
        const response = await axios.post(`${this.baseURL}/context`, {
            situation,
            themes,
            n_results: nResults
        });
        return response.data;
    }

    // Check if server is healthy
    async health() {
        const response = await axios.get(`${this.baseURL}/health`);
        return response.data;
    }
}

// Example usage
async function test() {
    const sage = new SageMemoryClient();
    
    console.log('Testing Sage Memory...\n');
    
    // Health check
    const health = await sage.health();
    console.log('Health:', health);
    
    // Search
    const results = await sage.search('JARVIS system development', 3);
    console.log('\nSearch Results:');
    results.results.forEach((r, i) => {
        console.log(`${i+1}. ${r.title} (${r.date})`);
    });
}

// Run test if called directly
if (require.main === module) {
    test().catch(console.error);
}

module.exports = SageMemoryClient;