const http = require('http');

async function sendRequest() {
  return new Promise((resolve) => {
    http.get('http://localhost', (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        const match = data.match(/Instance: (\S+)/);
        resolve(match ? match[1] : 'unknown');
      });
    });
  });
}

async function runTest() {
  console.log('🚀 Starting load test...\n');
  
  const instances = new Map();
  
  for (let i = 1; i <= 20; i++) {
    const instance = await sendRequest();
    instances.set(instance, (instances.get(instance) || 0) + 1);
    
    console.log(`Request ${i}: ${instance}`);
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  
  console.log('\n📊 Load Distribution:');
  instances.forEach((count, instance) => {
    console.log(`${instance}: ${count} requests`);
  });
}

runTest();