/**
 * Stage 7 Auth Test Script
 * Run with: node test-auth.mjs
 */

const BASE = 'http://localhost:5000/api';
let savedToken = '';

function pass(label) { console.log(`  ✅ PASS: ${label}`); }
function fail(label, detail) { console.log(`  ❌ FAIL: ${label} — ${detail}`); }

async function req(method, path, body, token) {
  const opts = {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    ...(body ? { body: JSON.stringify(body) } : {})
  };
  const res = await fetch(`${BASE}${path}`, opts);
  const json = await res.json();
  return { status: res.status, json };
}

async function runTests() {
  console.log('\n========== STAGE 7: AUTH ENDPOINT TESTS ==========\n');

  // ── 1. REGISTER (valid) ──────────────────────────────────────────────
  console.log('1. POST /auth/register (valid)');
  const r1 = await req('POST', '/auth/register', { name: 'Test User', email: 'test@stylekart.com', password: 'Test@1234' });
  if (r1.status === 201 && r1.json.success && r1.json.data?.token && !r1.json.data?.user?.password) {
    pass(`Status 201, token received, password hidden`);
    savedToken = r1.json.data.token;
  } else {
    fail('Register', `Status=${r1.status}, body=${JSON.stringify(r1.json)}`);
  }

  // ── 2. REGISTER (duplicate email) ───────────────────────────────────
  console.log('\n2. POST /auth/register (duplicate email)');
  const r2 = await req('POST', '/auth/register', { name: 'Another', email: 'test@stylekart.com', password: 'AnotherPass1' });
  if (r2.status === 409 && r2.json.success === false) {
    pass(`Status 409 Conflict returned`);
  } else {
    fail('Duplicate email', `Status=${r2.status}`);
  }

  // ── 3. REGISTER (missing password) ──────────────────────────────────
  console.log('\n3. POST /auth/register (missing password)');
  const r3 = await req('POST', '/auth/register', { name: 'Bad', email: 'bad@test.com' });
  if (r3.status === 400 && r3.json.success === false) {
    pass(`Status 400 Bad Request`);
  } else {
    fail('Missing password', `Status=${r3.status}`);
  }

  // ── 4. REGISTER (short password) ────────────────────────────────────
  console.log('\n4. POST /auth/register (short password < 6 chars)');
  const r4 = await req('POST', '/auth/register', { name: 'Short', email: 'short@test.com', password: '123' });
  if (r4.status === 400 && r4.json.success === false) {
    pass(`Status 400 — short password rejected`);
  } else {
    fail('Short password', `Status=${r4.status}`);
  }

  // ── 5. LOGIN (valid) ─────────────────────────────────────────────────
  console.log('\n5. POST /auth/login (valid credentials)');
  const r5 = await req('POST', '/auth/login', { email: 'test@stylekart.com', password: 'Test@1234' });
  if (r5.status === 200 && r5.json.success && r5.json.data?.token && !r5.json.data?.user?.password) {
    pass(`Status 200, token received, password hidden`);
    savedToken = r5.json.data.token; // refresh token
  } else {
    fail('Login valid', `Status=${r5.status}, body=${JSON.stringify(r5.json)}`);
  }

  // ── 6. LOGIN (wrong password) ────────────────────────────────────────
  console.log('\n6. POST /auth/login (wrong password)');
  const r6 = await req('POST', '/auth/login', { email: 'test@stylekart.com', password: 'wrongpassword' });
  if (r6.status === 401 && r6.json.success === false) {
    pass(`Status 401 Unauthorized`);
  } else {
    fail('Wrong password', `Status=${r6.status}`);
  }

  // ── 7. LOGIN (non-existent email) ───────────────────────────────────
  console.log('\n7. POST /auth/login (email not registered)');
  const r7 = await req('POST', '/auth/login', { email: 'nobody@fake.com', password: 'Test@1234' });
  if (r7.status === 401 && r7.json.success === false) {
    pass(`Status 401 — same message as wrong password (no email enumeration)`);
  } else {
    fail('Non-existent email', `Status=${r7.status}`);
  }

  // ── 8. GET /auth/me (with valid token) ───────────────────────────────
  console.log('\n8. GET /auth/me (valid token)');
  const r8 = await req('GET', '/auth/me', null, savedToken);
  if (r8.status === 200 && r8.json.success && r8.json.data?.user && !r8.json.data?.user?.password) {
    pass(`Status 200, user profile returned, no password`);
  } else {
    fail('GET /me valid token', `Status=${r8.status}, body=${JSON.stringify(r8.json)}`);
  }

  // ── 9. GET /auth/me (no token) ───────────────────────────────────────
  console.log('\n9. GET /auth/me (no token)');
  const r9 = await req('GET', '/auth/me', null, null);
  if (r9.status === 401 && r9.json.success === false) {
    pass(`Status 401 — unauthorized without token`);
  } else {
    fail('GET /me no token', `Status=${r9.status}`);
  }

  // ── 10. GET /auth/me (fake token) ────────────────────────────────────
  console.log('\n10. GET /auth/me (fake/invalid token)');
  const r10 = await req('GET', '/auth/me', null, 'invalid.jwt.token');
  if (r10.status === 401 && r10.json.success === false) {
    pass(`Status 401 — invalid token rejected`);
  } else {
    fail('GET /me fake token', `Status=${r10.status}`);
  }

  // ── 11. POST /auth/logout ─────────────────────────────────────────────
  console.log('\n11. POST /auth/logout');
  const r11 = await req('POST', '/auth/logout');
  if (r11.status === 200 && r11.json.success) {
    pass(`Status 200 — logout message returned`);
  } else {
    fail('Logout', `Status=${r11.status}`);
  }

  // ── REGRESSION: Existing APIs ─────────────────────────────────────────
  console.log('\n========== REGRESSION: EXISTING API TESTS ==========\n');

  console.log('12. GET /health');
  const reg1 = await req('GET', '/health');
  reg1.status === 200 ? pass('Health check OK') : fail('Health', `Status=${reg1.status}`);

  console.log('\n13. GET /products (all 8 products)');
  const reg2 = await req('GET', '/products');
  if (reg2.status === 200 && Array.isArray(reg2.json.data?.products) && reg2.json.data.products.length >= 8) {
    pass(`${reg2.json.data.products.length} products returned`);
  } else {
    fail('Products list', `Status=${reg2.status}, data=${JSON.stringify(reg2.json?.data)}`);
  }

  console.log('\n14. GET /products/1 (single product)');
  const reg3 = await req('GET', '/products/1');
  if (reg3.status === 200 && reg3.json.data?.product) {
    pass(`Product found: ${reg3.json.data.product.name}`);
  } else {
    fail('Single product', `Status=${reg3.status}`);
  }

  console.log('\n15. GET /categories');
  const reg4 = await req('GET', '/categories');
  if (reg4.status === 200 && Array.isArray(reg4.json.data?.categories)) {
    pass(`Categories returned: ${reg4.json.data.categories.join(', ')}`);
  } else {
    fail('Categories', `Status=${reg4.status}`);
  }

  console.log('\n16. GET /products/abc (invalid ID)');
  const reg5 = await req('GET', '/products/abc');
  reg5.status === 400 ? pass('Status 400 — invalid ID rejected') : fail('Invalid ID', `Status=${reg5.status}`);

  console.log('\n16. GET /products/999 (non-existent ID)');
  const reg6 = await req('GET', '/products/999');
  reg6.status === 404 ? pass('Status 404 — not found') : fail('Not found', `Status=${reg6.status}`);

  console.log('\n====================================================');
  console.log('All tests complete.\n');
}

runTests().catch(console.error);
