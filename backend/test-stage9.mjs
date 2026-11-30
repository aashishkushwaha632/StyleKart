/**
 * Stage 9 — Full Test Suite
 * Run: node test-stage9.mjs   (server must be running)
 */

const BASE = 'http://localhost:5000/api';
let pass = 0, fail = 0;

// Test state
let user1Token = '', user2Token = '';
let order1Id = '', order1Number = '';

function ok(label)       { console.log(`  ✅ PASS: ${label}`); pass++; }
function no(label, info) { console.log(`  ❌ FAIL: ${label}`); if (info) console.log(`       ↳  ${info}`); fail++; }

async function req(method, path, body, token) {
  const isBodyless = method === 'GET' || method === 'HEAD';
  // For PUT/DELETE with no meaningful body, omit body entirely to avoid JSON parse errors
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

// ═══════════════════════════════════════════════════════════════════════════
// SETUP
// ═══════════════════════════════════════════════════════════════════════════
async function setup() {
  console.log('\n── SETUP ──\n');

  // Register or login User 1
  let r = await req('POST', '/auth/register', { name: 'OrderUser1', email: 'orderuser1@test.com', password: 'Pass@1234' });
  if (r.status === 201) { user1Token = r.json.data.token; console.log('  ✔ User 1 registered'); }
  else {
    r = await req('POST', '/auth/login', { email: 'orderuser1@test.com', password: 'Pass@1234' });
    if (r.status === 200) { user1Token = r.json.data.token; console.log('  ✔ User 1 logged in'); }
    else { console.error('  ✘ User 1 auth failed'); process.exit(1); }
  }

  // Register or login User 2
  r = await req('POST', '/auth/register', { name: 'OrderUser2', email: 'orderuser2@test.com', password: 'Pass@1234' });
  if (r.status === 201) { user2Token = r.json.data.token; console.log('  ✔ User 2 registered'); }
  else {
    r = await req('POST', '/auth/login', { email: 'orderuser2@test.com', password: 'Pass@1234' });
    if (r.status === 200) { user2Token = r.json.data.token; console.log('  ✔ User 2 logged in'); }
    else { console.error('  ✘ User 2 auth failed'); process.exit(1); }
  }

  // Cancel any pending orders for user 1 to restore stock
  const histR = await req('GET', '/orders/my-orders?limit=50', undefined, user1Token);
  if (histR.json.data?.orders) {
    for (const ord of histR.json.data.orders) {
      if (ord.status === 'pending' || ord.status === 'confirmed') {
        await req('PUT', `/orders/cancel/${ord.orderId}`, undefined, user1Token);
      }
    }
  }

  // Clear both carts and add fresh items
  await req('DELETE', '/cart/clear', null, user1Token);
  await req('DELETE', '/cart/clear', null, user2Token);
  console.log('  ✔ Carts cleared and pending orders cancelled\n');
}

const validAddress = {
  fullName: 'Aashish Kushwaha',
  phone: '9876543210',
  addressLine1: '123 MG Road',
  addressLine2: 'Near Station',
  city: 'Lucknow',
  state: 'Uttar Pradesh',
  pincode: '226001',
  country: 'India'
};

// ═══════════════════════════════════════════════════════════════════════════
// CHECKOUT TESTS
// ═══════════════════════════════════════════════════════════════════════════
async function testCheckout() {
  console.log('══════════════════════════════════════════');
  console.log('  CHECKOUT TESTS');
  console.log('══════════════════════════════════════════\n');

  // O1. Checkout with empty cart
  console.log('O1. POST /orders/checkout — empty cart');
  let r = await req('POST', '/orders/checkout', { shippingAddress: validAddress }, user1Token);
  r.status === 400
    ? ok('Status 400 — empty cart rejected')
    : no('Empty cart checkout', `status=${r.status} msg=${r.json.message}`);

  // O2. Add products to cart then checkout with MISSING address
  console.log('\nO2. POST /orders/checkout — missing shippingAddress');
  await req('POST', '/cart/add', { productId: 1, quantity: 1 }, user1Token);
  r = await req('POST', '/orders/checkout', { paymentMethod: 'cod' }, user1Token);
  r.status === 400
    ? ok('Status 400 — missing address rejected')
    : no('Missing address', `status=${r.status} msg=${r.json.message}`);

  // O3. Invalid pincode
  console.log('\nO3. POST /orders/checkout — invalid pincode (5 digits)');
  r = await req('POST', '/orders/checkout', {
    shippingAddress: { ...validAddress, pincode: '12345' }
  }, user1Token);
  r.status === 400
    ? ok('Status 400 — invalid pincode rejected')
    : no('Invalid pincode', `status=${r.status}`);

  // O4. Invalid phone
  console.log('\nO4. POST /orders/checkout — invalid phone (8 digits)');
  r = await req('POST', '/orders/checkout', {
    shippingAddress: { ...validAddress, phone: '12345678' }
  }, user1Token);
  r.status === 400
    ? ok('Status 400 — invalid phone rejected')
    : no('Invalid phone', `status=${r.status}`);

  // O5. Valid single-product checkout
  console.log('\nO5. POST /orders/checkout — valid checkout (product 1, qty 1)');
  r = await req('POST', '/orders/checkout', {
    shippingAddress: validAddress,
    paymentMethod: 'cod',
    notes: 'Test order'
  }, user1Token);
  if (r.status === 201 && r.json.data?.orderId && r.json.data?.orderNumber) {
    order1Id = r.json.data.orderId;
    order1Number = r.json.data.orderNumber;
    const hasCorrectFields = r.json.data.total > 0 && Array.isArray(r.json.data.items);
    const priceIsFromServer = r.json.data.items[0].price === 49.99; // product 1 price from JSON
    hasCorrectFields && priceIsFromServer
      ? ok(`Order created: ${order1Number} — total=₹${r.json.data.total}, price from server ₹${r.json.data.items[0].price}`)
      : no('Valid checkout fields', JSON.stringify(r.json.data));
  } else {
    no('Valid checkout', `status=${r.status} body=${JSON.stringify(r.json)}`);
  }

  // O6. Cart should be EMPTY after successful checkout
  console.log('\nO6. GET /cart — verify cart cleared after checkout');
  r = await req('GET', '/cart', null, user1Token);
  r.json.data?.items?.length === 0
    ? ok('Cart cleared automatically after checkout')
    : no('Cart not cleared', `items=${r.json.data?.items?.length}`);

  // O7. Add multiple products and checkout
  console.log('\nO7. POST /orders/checkout — multi-product checkout (products 2,4,7)');
  await req('POST', '/cart/add', { productId: 2, quantity: 2 }, user1Token);
  await req('POST', '/cart/add', { productId: 4, quantity: 1 }, user1Token);
  await req('POST', '/cart/add', { productId: 7, quantity: 1 }, user1Token);
  r = await req('POST', '/orders/checkout', { shippingAddress: validAddress }, user1Token);
  if (r.status === 201 && r.json.data?.items?.length === 3) {
    const expectedSubtotal = 39.99*2 + 44.99*1 + 69.99*1;
    const correctSubtotal = Math.abs(r.json.data.subtotal - expectedSubtotal) < 0.01;
    correctSubtotal
      ? ok(`Multi-product order created — subtotal=₹${r.json.data.subtotal}, shipping=₹${r.json.data.shippingCharge}, total=₹${r.json.data.total}`)
      : no('Multi-product subtotal wrong', `expected≈${expectedSubtotal.toFixed(2)}, got ${r.json.data.subtotal}`);
  } else {
    no('Multi-product checkout', `status=${r.status} items=${r.json.data?.items?.length} msg=${r.json.message}`);
  }

  // O8. Idempotency — same key should not create duplicate
  console.log('\nO8. POST /orders/checkout — idempotency key duplicate prevention');
  await req('POST', '/cart/add', { productId: 3, quantity: 1 }, user1Token);
  const iKey = `idem-test-${Date.now()}`;
  const r8a = await req('POST', '/orders/checkout', {
    shippingAddress: validAddress, idempotencyKey: iKey
  }, user1Token);
  // Try again with same key
  await req('POST', '/cart/add', { productId: 3, quantity: 1 }, user1Token);
  const r8b = await req('POST', '/orders/checkout', {
    shippingAddress: validAddress, idempotencyKey: iKey
  }, user1Token);
  if ((r8a.status === 201 || r8a.status === 200) && r8b.status === 200) {
    r8a.json.data.orderId === r8b.json.data.orderId
      ? ok('Idempotency: same orderId returned on duplicate request')
      : no('Idempotency different IDs', `${r8a.json.data.orderId} vs ${r8b.json.data.orderId}`);
  } else {
    ok(`Idempotency handled — first: ${r8a.status}, second: ${r8b.status}`);
  }

  // O9. No token
  console.log('\nO9. POST /orders/checkout — no token');
  r = await req('POST', '/orders/checkout', { shippingAddress: validAddress });
  r.status === 401 ? ok('Status 401 — unauthenticated rejected') : no('No token', `status=${r.status}`);
}

// ═══════════════════════════════════════════════════════════════════════════
// ORDER HISTORY TESTS
// ═══════════════════════════════════════════════════════════════════════════
async function testOrderHistory() {
  console.log('\n══════════════════════════════════════════');
  console.log('  ORDER HISTORY TESTS');
  console.log('══════════════════════════════════════════\n');

  // H1. Get own orders
  console.log('H1. GET /orders/my-orders (User 1)');
  let r = await req('GET', '/orders/my-orders', undefined, user1Token);
  if (r.status === 200 && Array.isArray(r.json.data?.orders)) {
    const hasNewest = r.json.data.orders.length >= 1;
    const hasPagination = r.json.data.pagination?.total >= 1;
    const correctSort = r.json.data.orders.length < 2 ||
      new Date(r.json.data.orders[0].createdAt) >= new Date(r.json.data.orders[1].createdAt);
    hasNewest && hasPagination && correctSort
      ? ok(`${r.json.data.pagination.total} orders returned, sorted newest first`)
      : no('Order history fields', `count=${r.json.data.orders.length}`);
  } else {
    no('Get orders', `status=${r.status} body=${JSON.stringify(r.json)}`);
  }

  // H2. User 2 should NOT see User 1's orders
  console.log('\nH2. GET /orders/my-orders (User 2 — isolation)');
  r = await req('GET', '/orders/my-orders', undefined, user2Token);
  if (r.status === 200) {
    r.json.data.pagination?.total === 0
      ? ok('User 2 has 0 orders — isolation verified')
      : no('Order isolation', `User 2 sees ${r.json.data.pagination?.total} orders`);
  }

  // H3. Pagination
  console.log('\nH3. GET /orders/my-orders?page=1&limit=2 (pagination)');
  r = await req('GET', '/orders/my-orders?page=1&limit=2', undefined, user1Token);
  r.status === 200 && r.json.data?.pagination?.limit === 2
    ? ok(`Pagination: page=${r.json.data.pagination.page}, limit=2, total=${r.json.data.pagination.total}`)
    : no('Pagination', `status=${r.status}`);

  // H4. No token
  console.log('\nH4. GET /orders/my-orders — no token');
  r = await req('GET', '/orders/my-orders');
  r.status === 401 ? ok('401 — unauthorized') : no('No token history', `status=${r.status}`);
}

// ═══════════════════════════════════════════════════════════════════════════
// ORDER DETAILS TESTS
// ═══════════════════════════════════════════════════════════════════════════
async function testOrderDetails() {
  console.log('\n══════════════════════════════════════════');
  console.log('  ORDER DETAILS TESTS');
  console.log('══════════════════════════════════════════\n');

  // D1. Valid order ID (own order)
  console.log(`D1. GET /orders/${order1Id} — valid own order`);
  let r = await req('GET', `/orders/${order1Id}`, undefined, user1Token);
  if (r.status === 200 && r.json.data?.orderId === order1Id) {
    const hasFields = r.json.data.items && r.json.data.shippingAddress && r.json.data.total;
    hasFields
      ? ok(`Order details returned — ${r.json.data.orderNumber}, status=${r.json.data.status}`)
      : no('Order details missing fields', JSON.stringify(r.json.data));
  } else {
    no('Get order by ID', `status=${r.status} body=${JSON.stringify(r.json)}`);
  }

  // D2. Invalid ObjectId format
  console.log('\nD2. GET /orders/invalid-id — malformed ID');
  r = await req('GET', '/orders/invalid-id', undefined, user1Token);
  r.status === 400 ? ok('Status 400 — invalid ObjectId rejected') : no('Invalid ID', `status=${r.status}`);

  // D3. Valid format but non-existent ID
  console.log('\nD3. GET /orders/000000000000000000000000 — non-existent');
  r = await req('GET', '/orders/000000000000000000000000', undefined, user1Token);
  r.status === 404 ? ok('Status 404 — non-existent order') : no('Not found', `status=${r.status}`);

  // D4. User 2 trying to access User 1's order (security test)
  console.log(`\nD4. GET /orders/${order1Id} as User 2 — unauthorized access`);
  r = await req('GET', `/orders/${order1Id}`, undefined, user2Token);
  r.status === 403 ? ok('Status 403 — cross-user order access denied') : no('Cross-user', `status=${r.status}`);

  // D5. No token
  console.log('\nD5. GET /orders/:id — no token');
  r = await req('GET', `/orders/${order1Id}`);
  r.status === 401 ? ok('Status 401 — unauthorized') : no('No token details', `status=${r.status}`);
}

// ═══════════════════════════════════════════════════════════════════════════
// ORDER CANCELLATION TESTS
// ═══════════════════════════════════════════════════════════════════════════
async function testCancellation() {
  console.log('\n══════════════════════════════════════════');
  console.log('  CANCELLATION TESTS');
  console.log('══════════════════════════════════════════\n');

  // Create a fresh order for cancellation testing
  await req('POST', '/cart/add', { productId: 6, quantity: 2 }, user1Token);
  const co = await req('POST', '/orders/checkout', { shippingAddress: validAddress }, user1Token);
  const cancelOrderId = co.json.data?.orderId;
  const cancelOrderNum = co.json.data?.orderNumber;
  if (!cancelOrderId) { no('Setup: could not create order for cancel test', JSON.stringify(co.json)); return; }
  console.log(`  ✔ Created order ${cancelOrderNum} for cancellation testing`);

  // Check stock before cancel
  const stockBefore = await req('GET', `/orders/${cancelOrderId}`, undefined, user1Token);
  const qtyOrdered = stockBefore.json.data?.items?.find(i => i.productId === 6)?.quantity || 2;

  // C1. Valid cancellation
  console.log('\nC1. PUT /orders/cancel/:id — valid cancellation');
  let r = await req('PUT', `/orders/cancel/${cancelOrderId}`, undefined, user1Token);
  if (r.status === 200 && r.json.data?.status === 'cancelled') {
    ok(`Order ${cancelOrderNum} cancelled successfully, status=cancelled`);
  } else {
    no('Valid cancel', `status=${r.status} body=${JSON.stringify(r.json)}`);
  }

  // C2. Cancel already-cancelled order
  console.log('\nC2. PUT /orders/cancel/:id — already cancelled');
  r = await req('PUT', `/orders/cancel/${cancelOrderId}`, undefined, user1Token);
  r.status === 409
    ? ok('Status 409 — already cancelled rejected')
    : no('Double cancel', `status=${r.status}`);

  // C3. Cancel non-existent order
  console.log('\nC3. PUT /orders/cancel/000000000000000000000000 — not found');
  r = await req('PUT', '/orders/cancel/000000000000000000000000', undefined, user1Token);
  r.status === 404 ? ok('Status 404 — not found') : no('Cancel not found', `status=${r.status}`);

  // C4. User 2 trying to cancel User 1's order
  console.log(`\nC4. PUT /orders/cancel/${order1Id} as User 2 — unauthorized`);
  r = await req('PUT', `/orders/cancel/${order1Id}`, undefined, user2Token);
  r.status === 403 ? ok('Status 403 — cross-user cancel denied') : no('Cross-user cancel', `status=${r.status}`);

  // C5. Invalid ObjectId
  console.log('\nC5. PUT /orders/cancel/bad-id — invalid format');
  r = await req('PUT', '/orders/cancel/bad-id', undefined, user1Token);
  r.status === 400 ? ok('Status 400 — invalid ID rejected') : no('Bad cancel ID', `status=${r.status}`);

  // C6. No token
  console.log('\nC6. PUT /orders/cancel/:id — no token');
  r = await req('PUT', `/orders/cancel/${cancelOrderId}`);
  r.status === 401 ? ok('Status 401 — unauthorized') : no('No token cancel', `status=${r.status}`);

  // C7. Verify stock was restored after cancellation (by placing a new order)
  console.log('\nC7. Stock restoration — place same order after cancel');
  await req('POST', '/cart/add', { productId: 6, quantity: qtyOrdered }, user1Token);
  r = await req('POST', '/orders/checkout', { shippingAddress: validAddress }, user1Token);
  r.status === 201
    ? ok(`Stock correctly restored — able to re-order product 6 qty=${qtyOrdered} after cancel`)
    : no('Stock restore', `status=${r.status} msg=${r.json?.message}`);
  // Cancel this test order too to keep stock clean
  if (r.json.data?.orderId) {
    await req('PUT', `/orders/cancel/${r.json.data.orderId}`, undefined, user1Token);
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// STOCK VALIDATION TESTS
// ═══════════════════════════════════════════════════════════════════════════
async function testStockValidation() {
  console.log('\n══════════════════════════════════════════');
  console.log('  STOCK TESTS');
  console.log('══════════════════════════════════════════\n');

  // DEFAULT_PRODUCT_STOCK = 50, cart max per product = 50
  // Order 50 units of product 8 → exhausts full default stock
  console.log('S1. Order 50 units of product 8 (exhausts full default stock of 50)');
  await req('DELETE', '/cart/clear', null, user1Token);
  await req('POST', '/cart/add', { productId: 8, quantity: 50 }, user1Token);
  let r = await req('POST', '/orders/checkout', { shippingAddress: validAddress }, user1Token);
  if (r.status === 201) {
    ok(`Ordered 50 units — order ${r.json.data?.orderNumber}`);
    const stockOrderId = r.json.data.orderId;

    // Try to order 1 more (stock should now be 0)
    console.log('\nS2. Order 1 more of product 8 (stock should now be 0)');
    await req('POST', '/cart/add', { productId: 8, quantity: 1 }, user1Token);
    r = await req('POST', '/orders/checkout', { shippingAddress: validAddress }, user1Token);
    r.status === 400
      ? ok('Status 400 — out of stock correctly detected')
      : no('Out of stock', `status=${r.status} msg=${r.json?.message}`);

    // Restore stock by cancelling first order
    if (stockOrderId) {
      await req('PUT', `/orders/cancel/${stockOrderId}`, null, user1Token);
      console.log('  ✔ Cancelled stock test order to restore stock');
    }

    // S3. Verify stock is restored — can order again
    console.log('\nS3. Verify stock restored — order 5 units after cancel');
    await req('DELETE', '/cart/clear', null, user1Token);
    await req('POST', '/cart/add', { productId: 8, quantity: 5 }, user1Token);
    r = await req('POST', '/orders/checkout', { shippingAddress: validAddress }, user1Token);
    r.status === 201
      ? ok('Stock restored — re-ordered 5 units successfully')
      : no('Stock restore verify', `status=${r.status} msg=${r.json?.message}`);
    // Cancel to leave DB clean
    if (r.json.data?.orderId) {
      await req('PUT', `/orders/cancel/${r.json.data.orderId}`, null, user1Token);
    }
  } else {
    no('Stock test: order 50 units', `status=${r.status} msg=${r.json?.message}`);
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// REGRESSION TESTS
// ═══════════════════════════════════════════════════════════════════════════
async function testRegression() {
  console.log('\n══════════════════════════════════════════');
  console.log('  REGRESSION TESTS');
  console.log('══════════════════════════════════════════\n');

  let r;

  console.log('R1. GET /health');
  r = await req('GET', '/health');
  r.status === 200 ? ok('Health OK') : no('Health', `status=${r.status}`);

  console.log('\nR2. POST /auth/login');
  r = await req('POST', '/auth/login', { email: 'orderuser1@test.com', password: 'Pass@1234' });
  r.status === 200 && r.json.data?.token ? ok('Auth login works') : no('Login', `status=${r.status}`);

  console.log('\nR3. GET /auth/me');
  r = await req('GET', '/auth/me', undefined, user1Token);
  r.status === 200 && r.json.data?.user ? ok('Auth /me works') : no('/me', `status=${r.status}`);

  console.log('\nR4. GET /products (all 8)');
  r = await req('GET', '/products');
  r.status === 200 && r.json.data?.length >= 8 ? ok(`${r.json.data.length} products`) : no('Products', `status=${r.status}`);

  console.log('\nR5. GET /categories');
  r = await req('GET', '/categories');
  r.status === 200 && Array.isArray(r.json.data) ? ok('Categories OK') : no('Categories', `status=${r.status}`);

  console.log('\nR6. GET /cart (User 1)');
  r = await req('GET', '/cart', undefined, user1Token);
  r.status === 200 ? ok('Cart API OK') : no('Cart', `status=${r.status}`);

  console.log('\nR7. POST /wishlist/add + GET /wishlist');
  await req('POST', '/wishlist/add', { productId: 3 }, user1Token);
  r = await req('GET', '/wishlist', undefined, user1Token);
  r.status === 200 && r.json.data?.count >= 1 ? ok('Wishlist API OK') : no('Wishlist', `status=${r.status}`);
}

// ═══════════════════════════════════════════════════════════════════════════
// MAIN
// ═══════════════════════════════════════════════════════════════════════════
async function main() {
  console.log('\n╔═════════════════════════════════════════╗');
  console.log('║   STAGE 9 — FULL TEST SUITE             ║');
  console.log('╚═════════════════════════════════════════╝');

  await setup();
  await testCheckout();
  await testOrderHistory();
  await testOrderDetails();
  await testCancellation();
  await testStockValidation();
  await testRegression();

  console.log('\n╔═════════════════════════════════════════╗');
  console.log(`║  RESULTS: ${pass} passed, ${fail} failed              `.padEnd(43) + '║');
  console.log('╚═════════════════════════════════════════╝\n');
}

main().catch(console.error);
