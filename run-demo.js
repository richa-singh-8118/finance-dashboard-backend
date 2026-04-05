const testAPI = async () => {
  try {
    console.log('--- 🚀 RUNNING FINANCE API DEMO ---');
    console.log('1. Authenticating as Admin...');
    const loginResp = await fetch('http://localhost:3000/api/auth/login', {
      method: 'POST', 
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@finance.dev', password: 'admin123' })
    });
    const login = await loginResp.json();
    
    if (!login.success) throw new Error('Login failed!');
    const token = login.data.token;
    console.log('✅ Admin Logged In!');
    
    console.log('\n2. Fetching Dashboard Summary...');
    const sumResp = await fetch('http://localhost:3000/api/dashboard/summary', {
      headers: { 'Authorization': 'Bearer ' + token }
    });
    const summary = await sumResp.json();
    console.log('✅ Dashboard Summary:', summary.data);

    console.log('\n3. Fetching Recent Transactions...');
    const recResp = await fetch('http://localhost:3000/api/dashboard/recent?limit=3', {
      headers: { 'Authorization': 'Bearer ' + token }
    });
    const recent = await recResp.json();
    console.log(`✅ Loaded ${recent.data.length} recent transaction(s).`);

    console.log('\n--- 🎉 DEMO COMPLETE ---');
  } catch (err) {
    console.error('❌ Demo Error:', err.message);
  }
};
testAPI();
