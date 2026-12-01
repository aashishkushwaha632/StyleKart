/**
 * Admin Phase 1 — Authentication & Security Test Suite
 * Run: node test-admin-auth.mjs (backend server must be running)
 *
 * Requires ADMIN_EMAIL and ADMIN_PASSWORD in backend/.env or environment
 * to verify admin login + 200 access on GET /api/admin/test.
 */

import dotenv from 'dotenv';
import jwt from 'jsonwebtoken';

dotenv.config();

const BASE = 'http://localhost:5000/api';
let pass = 0;
let fail = 0;

function ok(label) {
  console.log(`  ✅ PASS: ${label}`);
  pass++;
}

function no(label, info) {
  console.log(`  ❌ FAIL: ${label}`);
  if (info) console.log(`       ↳  ${info}`);
  fail++;
}

async function req(method, path, body, token) {
  const opts = {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    },
    ...(body ? { body: JSON.stringify(body) } : {})
  };
  const res = await fetch(`${BASE}${path}`, opts);
  const json = await res.json().catch(() => ({}));
  return { status: res.status, json };
}

async function runTests() {
  console.log('\n╔══════════════════════════════════════════╗');
  console.log('║   ADMIN PHASE 1 — AUTH & SECURITY TESTS  ║');
  console.log('╚══════════════════════════════════════════╝\n');

  // 1. Unauthorized (no token)
  {
    const r = await req('GET', '/admin/test');
    r.status === 401
      ? ok('GET /admin/test (no token) → 401 Unauthorized')
      : no('GET /admin/test (no token) should be 401', `status=${r.status}`);
  }

  // 2. Invalid / malformed token
  {
    const r = await req('GET', '/admin/test', null, 'invalid.jwt.token');
    r.status === 401
      ? ok('GET /admin/test (invalid token) → 401 Unauthorized')
      : no('GET /admin/test (invalid token) should be 401', `status=${r.status}`);
  }

  // 3. Forged JWT claiming role: 'admin' signed with wrong secret
  {
    const forgedToken = jwt.sign(
      { id: '000000000000000000000001', role: 'admin' },
      'wrong-secret-key',
      { expiresIn: '1h' }
    );
    const r = await req('GET', '/admin/test', null, forgedToken);
    r.status === 401
      ? ok('GET /admin/test (forged admin JWT) → 401 Unauthorized')
      : no('GET /admin/test (forged admin JWT) should be 401', `status=${r.status}`);
  }

  // 4. Register normal user & verify role cannot be self-promoted via register
  let normalToken = '';
  const normalEmail = `nonadmin_${Date.now()}@test.com`;
  {
    const r = await req('POST', '/auth/register', {
      name: 'Normal User',
      email: normalEmail,
      password: 'User@1234',
      role: 'admin' // Attempted privilege escalation
    });
    if (r.status === 201 && r.json.data?.token && r.json.data?.user?.role === 'user') {
      normalToken = r.json.data.token;
      ok('POST /auth/register ignores role="admin" → created with role="user"');
    } else {
      no('Normal user registration / role check failed', `status=${r.status}, role=${r.json.data?.user?.role}`);
    }
  }

  // 5. Normal user access denied (403)
  {
    const r = await req('GET', '/admin/test', null, normalToken);
    r.status === 403
      ? ok('GET /admin/test (normal user token) → 403 Forbidden')
      : no('GET /admin/test (normal user token) should be 403', `status=${r.status}`);
  }

  // 6. Admin login & authorized access (200)
  const adminEmail = process.env.ADMIN_EMAIL;
  const adminPassword = process.env.ADMIN_PASSWORD;

  if (!adminEmail || !adminPassword) {
    no(
      'Admin login & GET /admin/test (admin token)',
      'ADMIN_EMAIL and ADMIN_PASSWORD environment variables are not set'
    );
  } else {
    const loginRes = await req('POST', '/auth/login', {
      email: adminEmail,
      password: adminPassword
    });

    if (loginRes.status === 200 && loginRes.json.data?.token && loginRes.json.data?.user?.role === 'admin') {
      ok('POST /auth/login (admin credentials) → 200 OK, role="admin"');
      const adminToken = loginRes.json.data.token;

      const testRes = await req('GET', '/admin/test', null, adminToken);
      if (testRes.status === 200 && testRes.json.data?.role === 'admin') {
        ok('GET /admin/test (valid admin token) → 200 OK, MongoDB role verified');
      } else {
        no('GET /admin/test (valid admin token)', `status=${testRes.status}, msg=${testRes.json.message}`);
      }
    } else {
      no('POST /auth/login (admin credentials)', `status=${loginRes.status}, msg=${loginRes.json.message}`);
    }
  }

  console.log('\n╔══════════════════════════════════════════╗');
  console.log(`║  RESULTS: ${pass} passed, ${fail} failed               ║`);
  console.log('╚══════════════════════════════════════════╝\n');

  if (fail > 0) {
    process.exit(1);
  }
}

runTests().catch((err) => {
  console.error('\n💥 Test runner crashed:', err.message);
  process.exit(1);
});
