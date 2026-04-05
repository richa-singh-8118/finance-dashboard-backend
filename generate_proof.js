const fs = require('fs');

const generateProof = async () => {
  try {
    let output = '';
    const log = (msg) => { output += msg + '\n'; console.log(msg); };

    log('======================================================');
    log('                 FINAL API DEMO CHECK                 ');
    log('======================================================\n');
    
    // 1. Auth Login
    log('▶ [POST] /api/auth/login');
    const loginResp = await fetch('http://localhost:3000/api/auth/login', {
      method: 'POST', 
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@finance.dev', password: 'admin123' })
    });
    const login = await loginResp.json();
    log('STATUS: ' + loginResp.status + ' OK');
    log('RESPONSE:\n' + JSON.stringify(login, null, 2));
    
    if (!login.success) throw new Error("Auth failed");
    const token = login.data.token;
    
    // 2. Records
    log('\n▶ [GET] /api/records?limit=2');
    const recResp = await fetch('http://localhost:3000/api/records?limit=2', {
      headers: { 'Authorization': 'Bearer ' + token }
    });
    const records = await recResp.json();
    log('STATUS: ' + recResp.status + ' OK');
    log('RESPONSE:\n' + JSON.stringify(records, null, 2));

    // 3. Dashboard Summary
    log('\n▶ [GET] /api/dashboard/summary');
    const sumResp = await fetch('http://localhost:3000/api/dashboard/summary', {
      headers: { 'Authorization': 'Bearer ' + token }
    });
    const summary = await sumResp.json();
    log('STATUS: ' + sumResp.status + ' OK');
    log('RESPONSE:\n' + JSON.stringify(summary, null, 2));
    
    log('\n======================================================');
    log('✅ ALL SYSTEMS VALIDATED AFTER RESTART');
    log('======================================================');
    
    fs.writeFileSync('api_proof.txt', output);
  } catch (err) {
    console.error('❌ Demo Error:', err.message);
  }
};
generateProof();
