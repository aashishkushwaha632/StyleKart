/**
 * Admin Phase 3 — Comprehensive Backend API Test Suite
 * Run: node test-admin-phase3.mjs (requires ADMIN_EMAIL & ADMIN_PASSWORD in env)
 */

import dotenv from 'dotenv';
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
  const isBodyless = method === 'GET' || method === 'HEAD';
  const hasBody = body !== undefined && body !== null && !isBodyless;
  const opts = {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    },
    ...(hasBody ? { body: JSON.stringify(body) } : {})
  };
  const res = await fetch(`${BASE}${path}`, opts);
  const json = await res.json().catch(() => ({}));
  return { status: res.status, json };
}

async function runTests() {
  console.log('\n╔══════════════════════════════════════════╗');
  console.log('║   ADMIN PHASE 3 — FULL API TEST SUITE    ║');
  console.log('╚══════════════════════════════════════════╝\n');

  const adminEmail = process.env.ADMIN_EMAIL;
  const adminPassword = process.env.ADMIN_PASSWORD;
  if (!adminEmail || !adminPassword) {
    console.error('❌ ADMIN_EMAIL and ADMIN_PASSWORD must be set in environment');
    process.exit(1);
  }

  // Login Admin
  const adminLogin = await req('POST', '/auth/login', {
    email: adminEmail,
    password: adminPassword
  });
  if (adminLogin.status !== 200 || !adminLogin.json.data?.token) {
    console.error('❌ Admin login failed:', adminLogin.json.message);
    process.exit(1);
  }
  const adminToken = adminLogin.json.data.token;
  ok('Admin logged in');

  // Register/login normal customer
  const custEmail = `phase3cust_${Date.now()}@test.com`;
  const custReg = await req('POST', '/auth/register', {
    name: 'Phase3 Customer',
    email: custEmail,
    password: 'User@1234'
  });
  const custToken = custReg.json.data?.token;
  const custId = custReg.json.data?.user?._id;

  // ── 1. SECURITY ──────────────────────────────────────────────────────────
  console.log('\n══ 1. Security Checks ══');
  for (const ep of [
    ['GET', '/admin/dashboard/stats'],
    ['GET', '/admin/products'],
    ['GET', '/admin/categories'],
    ['GET', '/admin/orders'],
    ['GET', '/admin/customers']
  ]) {
    const rNoTok = await req(ep[0], ep[1]);
    rNoTok.status === 401
      ? ok(`${ep[0]} ${ep[1]} (no token) → 401`)
      : no(`${ep[0]} ${ep[1]} (no token)`, `status=${rNoTok.status}`);

    const rBadTok = await req(ep[0], ep[1], null, 'bad.jwt.token');
    rBadTok.status === 401
      ? ok(`${ep[0]} ${ep[1]} (invalid token) → 401`)
      : no(`${ep[0]} ${ep[1]} (invalid token)`, `status=${rBadTok.status}`);

    const rCust = await req(ep[0], ep[1], null, custToken);
    rCust.status === 403
      ? ok(`${ep[0]} ${ep[1]} (customer token) → 403`)
      : no(`${ep[0]} ${ep[1]} (customer token)`, `status=${rCust.status}`);
  }

  // ── 2. DASHBOARD ANALYTICS ───────────────────────────────────────────────
  console.log('\n══ 2. Dashboard Analytics ══');
  {
    const r = await req('GET', '/admin/dashboard/stats', null, adminToken);
    const d = r.json.data;
    r.status === 200 &&
    typeof d?.totalRevenue === 'number' &&
    typeof d?.totalOrders === 'number' &&
    d?.ordersByStatus &&
    typeof d?.totalCustomers === 'number' &&
    typeof d?.activeProducts === 'number' &&
    typeof d?.totalCategories === 'number' &&
    Array.isArray(d?.lowStockProducts)
      ? ok('GET /admin/dashboard/stats → 200 with all required metrics')
      : no('GET /admin/dashboard/stats', JSON.stringify(r.json));
  }
  {
    const r = await req('GET', '/admin/dashboard/recent-orders?limit=5', null, adminToken);
    r.status === 200 && Array.isArray(r.json.data?.orders)
      ? ok(`GET /admin/dashboard/recent-orders?limit=5 → ${r.json.data.orders.length} orders`)
      : no('GET /admin/dashboard/recent-orders', `status=${r.status}`);
  }
  {
    const r7 = await req('GET', '/admin/dashboard/sales?days=7', null, adminToken);
    const r30 = await req('GET', '/admin/dashboard/sales?days=30', null, adminToken);
    r7.status === 200 && r7.json.data?.sales?.length === 7 && r30.status === 200 && r30.json.data?.sales?.length === 30
      ? ok('GET /admin/dashboard/sales?days=7 & days=30 → daily series returned')
      : no('GET /admin/dashboard/sales', `7d=${r7.status}/${r7.json.data?.sales?.length}, 30d=${r30.status}`);
  }

  // ── 3. CATEGORY MANAGEMENT ───────────────────────────────────────────────
  console.log('\n══ 3. Category Management ══');
  const catName = `Phase3 Cat ${Date.now()}`;
  const renamedCatName = `Phase3 Renamed ${Date.now()}`;
  let catId = '';
  let catSlug = '';

  {
    const r = await req('GET', '/admin/categories', null, adminToken);
    r.status === 200 && Array.isArray(r.json.data?.categories)
      ? ok(`GET /admin/categories → ${r.json.data.categories.length} categories`)
      : no('GET /admin/categories', `status=${r.status}`);
  }
  {
    const r = await req('POST', '/admin/categories', { name: catName, description: 'Temp test cat' }, adminToken);
    if (r.status === 201 && r.json.data?._id && r.json.data?.slug) {
      catId = r.json.data._id;
      catSlug = r.json.data.slug;
      ok(`POST /admin/categories → created "${catName}" (slug=${catSlug})`);
    } else {
      no('POST /admin/categories', `status=${r.status}, msg=${r.json.message}`);
    }
  }
  {
    const r = await req('POST', '/admin/categories', { name: catName }, adminToken);
    r.status === 409
      ? ok('POST /admin/categories (duplicate) → 409 Conflict')
      : no('Duplicate category should be 409', `status=${r.status}`);
  }

  // ── 4. PRODUCT MANAGEMENT ────────────────────────────────────────────────
  console.log('\n══ 4. Product Management ══');
  let createdProdId = 0;

  {
    const r = await req('GET', '/admin/products?page=1&limit=10', null, adminToken);
    r.status === 200 && Array.isArray(r.json.data?.products) && r.json.data.products.length >= 8
      ? ok(`GET /admin/products → ${r.json.data.products.length} products with live stock`)
      : no('GET /admin/products', `status=${r.status}`);
  }
  {
    const rNeg = await req(
      'POST',
      '/admin/products',
      { name: 'Bad Price', category: catName, price: -10, image: 'https://example.com/img.jpg' },
      adminToken
    );
    rNeg.status === 400
      ? ok('POST /admin/products (negative price) → 400')
      : no('Negative price should be 400', `status=${rNeg.status}`);

    const rNegStock = await req(
      'POST',
      '/admin/products',
      { name: 'Bad Stock', category: catName, price: 20, stock: -5, image: 'https://example.com/img.jpg' },
      adminToken
    );
    rNegStock.status === 400
      ? ok('POST /admin/products (negative stock) → 400')
      : no('Negative stock should be 400', `status=${rNegStock.status}`);
  }
  {
    const r = await req(
      'POST',
      '/admin/products',
      {
        name: 'Phase3 Test Product',
        category: catName,
        price: 55.5,
        originalPrice: 75,
        image: 'https://images.unsplash.com/photo-1523381210434-271e8be1f52b?w=400',
        description: 'Test product',
        stock: 25
      },
      adminToken
    );
    if (r.status === 201 && Number.isInteger(r.json.data?.id) && r.json.data.id > 8 && r.json.data.stock === 25) {
      createdProdId = r.json.data.id;
      ok(`POST /admin/products → created numeric id=${createdProdId}, stock=25`);
    } else {
      no('POST /admin/products', `status=${r.status}, msg=${r.json.message}`);
    }
  }
  {
    const r = await req('PUT', `/admin/products/${createdProdId}`, { price: 60, stock: 30 }, adminToken);
    r.status === 200 && r.json.data?.price === 60 && r.json.data?.stock === 30
      ? ok(`PUT /admin/products/${createdProdId} → updated price=60, stock=30`)
      : no('PUT /admin/products/:id', `status=${r.status}, msg=${r.json.message}`);
  }
  {
    const rBad = await req('PUT', '/admin/products/abc', { price: 10 }, adminToken);
    rBad.status === 400
      ? ok('PUT /admin/products/abc (invalid numeric ID) → 400')
      : no('Invalid product ID should be 400', `status=${rBad.status}`);
  }

  // Category rename synchronization test
  {
    const rRen = await req('PUT', `/admin/categories/${catId}`, { name: renamedCatName }, adminToken);
    if (rRen.status === 200 && rRen.json.data?.name === renamedCatName) {
      const rProd = await req('GET', `/products/${createdProdId}`);
      rProd.status === 200 && rProd.json.data?.category === renamedCatName
        ? ok('PUT /admin/categories/:id rename synced Product.category in MongoDB')
        : no('Category rename did not sync Product.category', JSON.stringify(rProd.json));
    } else {
      no('PUT /admin/categories/:id rename', `status=${rRen.status}, msg=${rRen.json.message}`);
    }
  }

  // ── 5. ORDER MANAGEMENT & STOCK RESTORE ──────────────────────────────────
  console.log('\n══ 5. Order Management ══');
  // Place an order as Phase3 Customer using createdProdId (qty 3, stock 30 -> 27)
  await req('POST', '/cart/add', { productId: createdProdId, quantity: 3 }, custToken);
  const chk = await req(
    'POST',
    '/orders/checkout',
    {
      shippingAddress: {
        fullName: 'Phase3 Customer',
        phone: '9876543210',
        addressLine1: '10 Test Lane',
        city: 'Lucknow',
        state: 'UP',
        pincode: '226001'
      },
      paymentMethod: 'cod'
    },
    custToken
  );
  const testOrderId = chk.json.data?.orderId;
  if (chk.status === 201 && testOrderId) {
    ok(`Customer placed test order #${chk.json.data.orderNumber} (qty=3)`);
  } else {
    no('Customer test checkout failed', `status=${chk.status}, msg=${chk.json.message}`);
  }

  {
    const r = await req('GET', `/admin/orders?search=${chk.json.data?.orderNumber}`, null, adminToken);
    r.status === 200 && r.json.data?.orders?.length >= 1
      ? ok('GET /admin/orders (search by orderNumber) → found order')
      : no('GET /admin/orders search', `status=${r.status}`);
  }
  {
    const r = await req('GET', `/admin/orders/${testOrderId}`, null, adminToken);
    r.status === 200 && r.json.data?.user?.email === custEmail && !r.json.data?.idempotencyKey
      ? ok('GET /admin/orders/:id → populated customer info, idempotencyKey hidden')
      : no('GET /admin/orders/:id', `status=${r.status}`);
  }
  {
    const rConf = await req('PATCH', `/admin/orders/${testOrderId}/status`, { status: 'confirmed' }, adminToken);
    rConf.status === 200 && rConf.json.data?.status === 'confirmed'
      ? ok('PATCH /admin/orders/:id/status → pending → confirmed')
      : no('Order status pending → confirmed', `status=${rConf.status}`);
  }
  {
    const rCancel = await req('PATCH', `/admin/orders/${testOrderId}/status`, { status: 'cancelled' }, adminToken);
    rCancel.status === 200 && rCancel.json.data?.status === 'cancelled'
      ? ok('PATCH /admin/orders/:id/status → confirmed → cancelled')
      : no('Order status confirmed → cancelled', `status=${rCancel.status}`);
  }
  {
    // Verify stock restored back to 30
    const rProd = await req('GET', `/admin/products?search=${encodeURIComponent('Phase3 Test Product')}`, null, adminToken);
    const matched = rProd.json.data?.products?.find((p) => p.id === createdProdId);
    matched?.stock === 30
      ? ok('Stock restored from 27 back to 30 after admin cancellation')
      : no('Stock restoration check', `expected 30, got ${matched?.stock}`);
  }
  {
    // Invalid transition: cancelled -> pending (409) + no double stock restore
    const rInvalid = await req('PATCH', `/admin/orders/${testOrderId}/status`, { status: 'pending' }, adminToken);
    rInvalid.status === 409
      ? ok('PATCH /admin/orders/:id/status (cancelled → pending) → 409 rejected')
      : no('Cancelled → pending should be 409', `status=${rInvalid.status}`);

    const rDouble = await req('PATCH', `/admin/orders/${testOrderId}/status`, { status: 'cancelled' }, adminToken);
    const rProdAfter = await req('GET', `/admin/products?search=${encodeURIComponent('Phase3 Test Product')}`, null, adminToken);
    const matchedAfter = rProdAfter.json.data?.products?.find((p) => p.id === createdProdId);
    matchedAfter?.stock === 30
      ? ok(`No double stock restoration on repeat cancel (status=${rDouble.status}, stock=30)`)
      : no('Double stock restoration occurred!', `stock=${matchedAfter?.stock}`);
  }

  // Soft delete product & category + toggle status
  {
    const rStat = await req('PATCH', `/admin/products/${createdProdId}/status`, { isActive: false }, adminToken);
    const rPub = await req('GET', `/products/${createdProdId}`);
    rStat.status === 200 && rPub.status === 404
      ? ok('PATCH /admin/products/:id/status (isActive: false) hides product from public API')
      : no('Product status deactivation check', `stat=${rStat.status}, pub=${rPub.status}`);

    const rReactivate = await req('PATCH', `/admin/products/${createdProdId}/status`, { isActive: true }, adminToken);
    const rDel = await req('DELETE', `/admin/products/${createdProdId}`, null, adminToken);
    rReactivate.status === 200 && rDel.status === 200 && rDel.json.data?.isActive === false
      ? ok('DELETE /admin/products/:id → safe soft delete (isActive=false)')
      : no('DELETE /admin/products/:id', `status=${rDel.status}`);
  }
  {
    const rDelCat = await req('DELETE', `/admin/categories/${catId}`, null, adminToken);
    rDelCat.status === 200 && rDelCat.json.data?.isActive === false
      ? ok('DELETE /admin/categories/:id → safe deactivation (isActive=false)')
      : no('DELETE /admin/categories/:id', `status=${rDelCat.status}`);
  }

  // ── 6. CUSTOMER MANAGEMENT ───────────────────────────────────────────────
  console.log('\n══ 6. Customer Management ══');
  {
    const r = await req('GET', `/admin/customers?search=${encodeURIComponent(custEmail)}`, null, adminToken);
    const cust = r.json.data?.customers?.[0];
    r.status === 200 && cust && cust.email === custEmail && cust.orderCount >= 1 && !cust.password
      ? ok('GET /admin/customers → found customer with orderCount, no password exposed')
      : no('GET /admin/customers', JSON.stringify(r.json));
  }
  {
    const r = await req('GET', `/admin/customers/${custId}`, null, adminToken);
    r.status === 200 &&
    r.json.data?.customer?.email === custEmail &&
    !r.json.data?.customer?.password &&
    r.json.data?.totalOrders >= 1 &&
    Array.isArray(r.json.data?.recentOrders)
      ? ok('GET /admin/customers/:id → profile, totalOrders, recentOrders, password hidden')
      : no('GET /admin/customers/:id', JSON.stringify(r.json));
  }

  console.log('\n╔══════════════════════════════════════════╗');
  console.log(`║  RESULTS: ${pass} passed, ${fail} failed              ║`);
  console.log('╚══════════════════════════════════════════╝\n');

  if (fail > 0) process.exit(1);
}

runTests().catch((err) => {
  console.error('\n💥 Test runner crashed:', err.message);
  process.exit(1);
});
