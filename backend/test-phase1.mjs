/**
 * Phase 1 Integration Test
 * Tests all backend API endpoints that Phase 1 connects to
 * Run: node test-phase1.mjs  (server must be running)
 */

const BASE = 'http://localhost:5000/api';
let pass = 0, fail = 0;

function ok(label)       { console.log(`  ✅ PASS: ${label}`); pass++; }
function no(label, info) { console.log(`  ❌ FAIL: ${label}`); if (info) console.log(`       ↳  ${info}`); fail++; }

async function req(method, path, body, token) {
  const opts = {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  };
  const res  = await fetch(`${BASE}${path}`, opts);
  const json = await res.json().catch(() => ({}));
  return { status: res.status, json };
}

// ════════════════════════════════════════════════
// TEST SUITE
// ════════════════════════════════════════════════
let testToken = '';
let testUser  = {};

async function runTests() {
  console.log('\n╔══════════════════════════════════════════╗');
  console.log('║   PHASE 1 INTEGRATION TESTS              ║');
  console.log('╚══════════════════════════════════════════╝\n');

  // ── 1. Health ──────────────────────────────────────────────────────────
  console.log('══ 1. Backend Health ══');
  {
    const r = await req('GET', '/health');
    r.status === 200 && r.json.success
      ? ok('GET /health → 200 OK')
      : no('GET /health', `status=${r.status}`);
  }

  // ── 2. Products ────────────────────────────────────────────────────────
  console.log('\n══ 2. Products API ══');
  {
    const r = await req('GET', '/products');
    if (r.status === 200 && Array.isArray(r.json.data)) {
      ok(`GET /products → 200, ${r.json.data.length} products returned`);
      // Verify product shape
      const p = r.json.data[0];
      p && p.id && p.name && p.price
        ? ok('Product shape: id, name, price present')
        : no('Product shape check failed', JSON.stringify(p));
    } else {
      no('GET /products', `status=${r.status}`);
    }
  }
  {
    // Search filter
    const r = await req('GET', '/products?search=jacket');
    r.status === 200 && Array.isArray(r.json.data)
      ? ok(`GET /products?search=jacket → ${r.json.data.length} results`)
      : no('GET /products?search=jacket', `status=${r.status}`);
  }
  {
    // Category filter
    const r = await req('GET', '/products?category=Men');
    r.status === 200 && Array.isArray(r.json.data)
      ? ok(`GET /products?category=Men → ${r.json.data.length} results`)
      : no('GET /products?category=Men', `status=${r.status}`);
  }
  {
    // Sort
    const r = await req('GET', '/products?sort=low-to-high');
    if (r.status === 200 && Array.isArray(r.json.data) && r.json.data.length >= 2) {
      const prices = r.json.data.map(p => p.price);
      const sorted = [...prices].sort((a,b) => a - b);
      JSON.stringify(prices) === JSON.stringify(sorted)
        ? ok('GET /products?sort=low-to-high → prices in ascending order')
        : no('Sort order incorrect', prices.join(', '));
    } else {
      no('GET /products?sort=low-to-high failed');
    }
  }

  // ── 3. Single Product ──────────────────────────────────────────────────
  console.log('\n══ 3. Product Detail API ══');
  {
    const r = await req('GET', '/products/1');
    r.status === 200 && r.json.data?.id === 1
      ? ok('GET /products/1 → 200, correct product returned')
      : no('GET /products/1', `status=${r.status}, id=${r.json.data?.id}`);
  }
  {
    const r = await req('GET', '/products/999');
    r.status === 404
      ? ok('GET /products/999 → 404 (product not found)')
      : no('GET /products/999 should be 404', `status=${r.status}`);
  }
  {
    const r = await req('GET', '/products/abc');
    r.status === 400
      ? ok('GET /products/abc → 400 (invalid ID format)')
      : no('GET /products/abc should be 400', `status=${r.status}`);
  }

  // ── 4. Categories ──────────────────────────────────────────────────────
  console.log('\n══ 4. Categories API ══');
  {
    const r = await req('GET', '/categories');
    if (r.status === 200 && Array.isArray(r.json.data)) {
      ok(`GET /categories → 200, ${r.json.data.length} categories`);
      const cat = r.json.data[0];
      cat && cat.name && cat.slug
        ? ok('Category shape: name, slug present')
        : no('Category shape check failed', JSON.stringify(cat));
    } else {
      no('GET /categories', `status=${r.status}`);
    }
  }

  // ── 5. Auth: Register ─────────────────────────────────────────────────
  console.log('\n══ 5. Auth: Register ══');
  const testEmail = `phase1test_${Date.now()}@test.com`;
  {
    const r = await req('POST', '/auth/register', {
      name: 'Phase1 Tester',
      email: testEmail,
      password: 'Test@1234',
    });
    if (r.status === 201 && r.json.data?.token && r.json.data?.user) {
      testToken = r.json.data.token;
      testUser  = r.json.data.user;
      ok('POST /auth/register → 201, token received');
      ok(`User created: id=${testUser._id}, name=${testUser.name}`);
      !r.json.data.user.password
        ? ok('Password NOT exposed in response ✓')
        : no('Password IS exposed in response — security issue!');
    } else {
      no('POST /auth/register', `status=${r.status}, msg=${r.json.message}`);
    }
  }
  {
    // Duplicate email
    const r = await req('POST', '/auth/register', {
      name: 'Duplicate',
      email: testEmail,
      password: 'Test@1234',
    });
    r.status === 409
      ? ok('POST /auth/register (duplicate) → 409 Conflict')
      : no('Duplicate email should return 409', `status=${r.status}`);
  }
  {
    // Missing fields
    const r = await req('POST', '/auth/register', { email: testEmail });
    r.status === 400
      ? ok('POST /auth/register (missing fields) → 400')
      : no('Missing fields should return 400', `status=${r.status}`);
  }
  {
    // Short password
    const r = await req('POST', '/auth/register', {
      name: 'Test', email: 'short@test.com', password: '123'
    });
    r.status === 400
      ? ok('POST /auth/register (short password) → 400')
      : no('Short password should return 400', `status=${r.status}`);
  }

  // ── 6. Auth: Login ────────────────────────────────────────────────────
  console.log('\n══ 6. Auth: Login ══');
  {
    const r = await req('POST', '/auth/login', {
      email: testEmail,
      password: 'Test@1234',
    });
    if (r.status === 200 && r.json.data?.token) {
      testToken = r.json.data.token; // refresh token
      ok('POST /auth/login → 200, token received');
    } else {
      no('POST /auth/login', `status=${r.status}`);
    }
  }
  {
    // Wrong password
    const r = await req('POST', '/auth/login', {
      email: testEmail,
      password: 'wrongpassword',
    });
    r.status === 401
      ? ok('POST /auth/login (wrong password) → 401 Unauthorized')
      : no('Wrong password should return 401', `status=${r.status}`);
  }
  {
    // Non-existent email
    const r = await req('POST', '/auth/login', {
      email: 'nobody@test.com',
      password: 'Test@1234',
    });
    r.status === 401
      ? ok('POST /auth/login (unknown email) → 401 Unauthorized')
      : no('Unknown email should return 401', `status=${r.status}`);
  }

  // ── 7. Auth: JWT Protected Route ─────────────────────────────────────
  console.log('\n══ 7. JWT: Protected Route ══');
  {
    // With valid token
    const r = await req('GET', '/auth/me', undefined, testToken);
    if (r.status === 200 && r.json.data?.user) {
      ok('GET /auth/me (with token) → 200, user returned');
      ok(`Profile: name=${r.json.data.user.name}, email=${r.json.data.user.email}`);
    } else {
      no('GET /auth/me with valid token', `status=${r.status}`);
    }
  }
  {
    // Without token
    const r = await req('GET', '/auth/me');
    r.status === 401
      ? ok('GET /auth/me (no token) → 401 Unauthorized')
      : no('No token should return 401', `status=${r.status}`);
  }
  {
    // Invalid token
    const r = await req('GET', '/auth/me', undefined, 'invalid.token.here');
    r.status === 401
      ? ok('GET /auth/me (invalid token) → 401 Unauthorized')
      : no('Invalid token should return 401', `status=${r.status}`);
  }

  // ── 8. Auth: Logout ───────────────────────────────────────────────────
  console.log('\n══ 8. Auth: Logout ══');
  {
    const r = await req('POST', '/auth/logout');
    r.status === 200
      ? ok('POST /auth/logout → 200 OK (stateless)')
      : no('POST /auth/logout', `status=${r.status}`);
  }

  // ── Summary ───────────────────────────────────────────────────────────
  console.log('\n╔══════════════════════════════════════════╗');
  console.log(`║  RESULTS: ${pass} passed, ${fail} failed              ║`.padEnd(45) + '║');
  console.log('╚══════════════════════════════════════════╝\n');

  if (fail === 0) {
    console.log('🎉 All Phase 1 integration tests passed!\n');
  } else {
    console.log(`⚠️  ${fail} test(s) failed — review the output above.\n`);
    process.exit(1);
  }
}

runTests().catch((err) => {
  console.error('\n💥 Test runner crashed:', err.message);
  console.error('Make sure the backend is running on http://localhost:5000\n');
  process.exit(1);
});
