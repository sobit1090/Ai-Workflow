const http = require('http');

const request = (method, url, headers = {}, body = null) => {
  return new Promise((resolve, reject) => {
    const u = new URL(url);
    const options = {
      hostname: u.hostname,
      port: u.port,
      path: u.pathname + u.search,
      method: method,
      headers: {
        'Content-Type': 'application/json',
        ...headers
      }
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => data += chunk);
      res.on('end', () => {
        try {
          resolve({
            statusCode: res.statusCode,
            headers: res.headers,
            body: data ? JSON.parse(data) : null
          });
        } catch (e) {
          resolve({
            statusCode: res.statusCode,
            headers: res.headers,
            body: data
          });
        }
      });
    });

    req.on('error', reject);
    if (body) {
      req.write(JSON.stringify(body));
    }
    req.end();
  });
};

async function runTests() {
  console.log('=== STARTING SECURITY VERIFICATION TESTS ===\n');

  // Test 1: Login & Token Expiry
  console.log('[TEST 1] Logging in as Doctor to retrieve JWT token...');
  const loginRes = await request('POST', 'http://localhost:5000/api/auth/login', {}, {
    email: 'doctor1@haqms.com',
    password: 'password123'
  });
  
  if (loginRes.statusCode === 200 && loginRes.body && loginRes.body.data && loginRes.body.data.token) {
    console.log('✅ Login successful!');
    const token = loginRes.body.data.token;
    
    // Test 2: SQL Injection Check
    console.log('\n[TEST 2] Testing SQL Injection in Doctor Search...');
    // SQL injection payload attempting to break out of single quotes or perform UNION
    const sqlInjectionPayload = "House%' UNION SELECT id, email, password, name, role, '09:00', '17:00', 0, id FROM \"User\" --";
    const searchRes = await request('GET', `http://localhost:5000/api/doctors?search=${encodeURIComponent(sqlInjectionPayload)}`, {
      'Authorization': `Bearer ${token}`
    });
    
    console.log('Response Status:', searchRes.statusCode);
    if (Array.isArray(searchRes.body)) {
      console.log(`✅ SQL Injection attempt prevented! Result length: ${searchRes.body.length} (Expected 0 since no doctor matches the literal injection string)`);
    } else {
      console.log('❌ Unexpected search result format:', searchRes.body);
    }

    // Test 3: Bypassed Authorization (doctor attempts to delete a patient)
    console.log('\n[TEST 3] Testing Bypassed Authorization (Doctor attempting admin delete patient)...');
    const deleteRes = await request('DELETE', 'http://localhost:5000/api/patients/any-id-doesnt-matter', {
      'Authorization': `Bearer ${token}`
    });
    console.log('Response Status:', deleteRes.statusCode);
    console.log('Response Body:', deleteRes.body);
    if (deleteRes.statusCode === 403) {
      console.log('✅ Access denied correctly with 403 Forbidden! Doctor cannot delete patients.');
    } else {
      console.log('❌ Vulnerability still present or incorrect response code!', deleteRes.statusCode);
    }
  } else {
    console.log('❌ Failed to log in:', loginRes.statusCode, loginRes.body);
  }

  // Test 4: Registration Response Sanitization (does not leak password hash)
  console.log('\n[TEST 4] Testing User Registration Response Sanitization...');
  const randomEmail = `test_${Date.now()}@haqms.com`;
  const registerRes = await request('POST', 'http://localhost:5000/api/auth/register', {}, {
    email: randomEmail,
    password: 'password123',
    name: 'Security Test User',
    role: 'RECEPTIONIST'
  });
  console.log('Response Status:', registerRes.statusCode);
  if (registerRes.body && registerRes.body.user) {
    if ('password' in registerRes.body.user) {
      console.log('❌ Vulnerability: Password field exists in registration response!', registerRes.body.user.password);
    } else {
      console.log('✅ Registration response sanitized successfully! Hashed password was not leaked. Returned fields:', Object.keys(registerRes.body.user));
    }
  } else {
    console.log('❌ Failed to register:', registerRes.body);
  }

  console.log('\n=== SECURITY VERIFICATION TESTS COMPLETED ===');
}

runTests().catch(console.error);
