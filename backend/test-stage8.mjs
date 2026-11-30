/**
 * Stage 8 — Full Test Suite: Cart + Wishlist + Security + Regression
 * Run: node test-stage8.mjs
 *
 * Pre-condition: backend server running at http://localhost:5000
 */

const BASE = 'http://localhost:5000/api';

let pass = 0, fail = 0;
let user1Token = '', user2Token = '';

function ok(label) { console.log(`  ✅ PASS: ${label}`); pass++; }
function no(label, detail) { console.log(`  ❌ FAIL: ${label}`); if (detail) console.log(`       ↳  ${detail}`); fail++; }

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

// ═══════════════════════════════════════════════════════════════════════════
// SETUP: Register 2 test users (or login if already exist)
// ═══════════════════════════════════════════════════════════════════════════
async function setup() {
  console.log('\n── SETUP: Creating/logging in test users ──\n');

  // User 1
  let r = await req('POST', '/auth/register', { name: 'CartUser1', email: 'cartuser1@test.com', password: 'Pass@1234' });
  if (r.status === 201) { user1Token = r.json.data.token; console.log('  ✔ User 1 registered'); }
  else {
    r = await req('POST', '/auth/login', { email: 'cartuser1@test.com', password: 'Pass@1234' });
    if (r.status === 200) { user1Token = r.json.data.token; console.log('  ✔ User 1 logged in'); }
    else { console.log('  ✘ Could not get User 1 token — aborting'); process.exit(1); }
  }

  // User 2
  r = await req('POST', '/auth/register', { name: 'CartUser2', email: 'cartuser2@test.com', password: 'Pass@1234' });
  if (r.status === 201) { user2Token = r.json.data.token; console.log('  ✔ User 2 registered'); }
  else {
    r = await req('POST', '/auth/login', { email: 'cartuser2@test.com', password: 'Pass@1234' });
    if (r.status === 200) { user2Token = r.json.data.token; console.log('  ✔ User 2 logged in'); }
    else { console.log('  ✘ Could not get User 2 token — aborting'); process.exit(1); }
  }

  // Clear both carts to start fresh
  await req('DELETE', '/cart/clear', null, user1Token);
  await req('DELETE', '/cart/clear', null, user2Token);
  // Clear wishlists
  const wl1 = await req('GET', '/wishlist', null, user1Token);
  if (wl1.json.data?.products) {
    for (const p of wl1.json.data.products) {
      await req('DELETE', `/wishlist/remove/${p.productId}`, null, user1Token);
    }
  }
  const wl2 = await req('GET', '/wishlist', null, user2Token);
  if (wl2.json.data?.products) {
    for (const p of wl2.json.data.products) {
      await req('DELETE', `/wishlist/remove/${p.productId}`, null, user2Token);
    }
  }
  console.log('  ✔ Carts and wishlists cleared for both users\n');
}

// ═══════════════════════════════════════════════════════════════════════════
// CART TESTS
// ═══════════════════════════════════════════════════════════════════════════
async function testCart() {
  console.log('══════════════════════════════════════════');
  console.log('  CART TESTS');
  console.log('══════════════════════════════════════════\n');

  // 1. Get empty cart
  console.log('C1. GET /cart (empty)');
  let r = await req('GET', '/cart', null, user1Token);
  r.status === 200 && r.json.data?.items?.length === 0
    ? ok('Empty cart returns 200 with empty items array')
    : no('Empty cart', `status=${r.status} data=${JSON.stringify(r.json.data)}`);

  // 2. Add valid product (productId=1, qty=1)
  console.log('\nC2. POST /cart/add (product 1, qty 1)');
  r = await req('POST', '/cart/add', { productId: 1, quantity: 1 }, user1Token);
  r.status === 201 && r.json.data?.items?.length === 1 && r.json.data.items[0].productId === 1
    ? ok(`Product 1 added — price from server: $${r.json.data.items[0].price}`)
    : no('Add product 1', `status=${r.status} body=${JSON.stringify(r.json)}`);

  // 3. Add same product again (qty should become 2)
  console.log('\nC3. POST /cart/add (product 1 again — should increment qty)');
  r = await req('POST', '/cart/add', { productId: 1, quantity: 1 }, user1Token);
  r.status === 200 && r.json.data?.items[0]?.quantity === 2
    ? ok('Quantity incremented to 2 (no duplicate)')
    : no('Duplicate product', `status=${r.status} qty=${r.json.data?.items[0]?.quantity}`);

  // 4. Add second product (productId=5, qty=2)
  console.log('\nC4. POST /cart/add (product 5, qty 2)');
  r = await req('POST', '/cart/add', { productId: 5, quantity: 2 }, user1Token);
  r.status === 201 && r.json.data?.items?.length === 2
    ? ok(`2 unique products in cart, total=${r.json.data.total}`)
    : no('Add product 5', `status=${r.status} len=${r.json.data?.items?.length}`);

  // 5. Get populated cart
  console.log('\nC5. GET /cart (populated)');
  r = await req('GET', '/cart', null, user1Token);
  if (r.status === 200 && Array.isArray(r.json.data.items) && r.json.data.items.length === 2) {
    const hasSubtotals = r.json.data.items.every(i => typeof i.subtotal === 'number');
    const hasTotalItems = typeof r.json.data.totalItems === 'number';
    const hasTotal = typeof r.json.data.total === 'number';
    hasSubtotals && hasTotalItems && hasTotal
      ? ok(`Cart returned — totalItems=${r.json.data.totalItems}, total=$${r.json.data.total}`)
      : no('Cart missing fields', JSON.stringify(r.json.data));
  } else {
    no('Get cart', `status=${r.status} len=${r.json.data?.items?.length}`);
  }

  // 6. Update quantity to 5
  console.log('\nC6. PUT /cart/update (product 1, qty=5)');
  r = await req('PUT', '/cart/update', { productId: 1, quantity: 5 }, user1Token);
  r.status === 200 && r.json.data?.items.find(i => i.productId === 1)?.quantity === 5
    ? ok('Quantity updated to 5')
    : no('Update qty', `status=${r.status} body=${JSON.stringify(r.json)}`);

  // 7. Invalid quantity (0)
  console.log('\nC7. PUT /cart/update (invalid qty=0)');
  r = await req('PUT', '/cart/update', { productId: 1, quantity: 0 }, user1Token);
  r.status === 400
    ? ok('Status 400 — zero quantity rejected')
    : no('Zero quantity', `status=${r.status}`);

  // 8. Invalid quantity (negative)
  console.log('\nC8. PUT /cart/update (qty=-3)');
  r = await req('PUT', '/cart/update', { productId: 1, quantity: -3 }, user1Token);
  r.status === 400
    ? ok('Status 400 — negative quantity rejected')
    : no('Negative quantity', `status=${r.status}`);

  // 9. Exceed max quantity
  console.log('\nC9. POST /cart/add (qty=51 — exceeds max 50)');
  r = await req('POST', '/cart/add', { productId: 3, quantity: 51 }, user1Token);
  r.status === 400
    ? ok('Status 400 — quantity > 50 rejected')
    : no('Exceed max qty', `status=${r.status}`);

  // 10. Add non-existent product
  console.log('\nC10. POST /cart/add (productId=999 — does not exist)');
  r = await req('POST', '/cart/add', { productId: 999, quantity: 1 }, user1Token);
  r.status === 404
    ? ok('Status 404 — non-existent product rejected')
    : no('Non-existent product', `status=${r.status}`);

  // 11. Invalid productId format
  console.log('\nC11. POST /cart/add (productId=-5 — invalid)');
  r = await req('POST', '/cart/add', { productId: -5, quantity: 1 }, user1Token);
  r.status === 400
    ? ok('Status 400 — invalid productId rejected')
    : no('Invalid productId', `status=${r.status}`);

  // 12. Remove product 5 from cart
  console.log('\nC12. DELETE /cart/remove/5');
  r = await req('DELETE', '/cart/remove/5', null, user1Token);
  r.status === 200 && !r.json.data?.items?.find(i => i.productId === 5)
    ? ok('Product 5 removed from cart')
    : no('Remove product', `status=${r.status} body=${JSON.stringify(r.json)}`);

  // 13. Try removing same product again (should be 404)
  console.log('\nC13. DELETE /cart/remove/5 (already removed)');
  r = await req('DELETE', '/cart/remove/5', null, user1Token);
  r.status === 404
    ? ok('Status 404 — product not in cart anymore')
    : no('Remove again', `status=${r.status}`);

  // 14. User 2 adds product — verify isolation
  console.log('\nC14. User 2 adds product 7 — isolation test');
  await req('POST', '/cart/add', { productId: 7, quantity: 1 }, user2Token);
  r = await req('GET', '/cart', null, user1Token);
  const user1HasProduct7 = r.json.data?.items?.some(i => i.productId === 7);
  !user1HasProduct7
    ? ok("User 1's cart does NOT contain User 2's product 7 (isolation verified)")
    : no('Cart isolation', "User 1 can see User 2's cart items");

  // 15. Clear cart
  console.log('\nC15. DELETE /cart/clear');
  r = await req('DELETE', '/cart/clear', null, user1Token);
  r.status === 200 && r.json.data?.items?.length === 0
    ? ok('Cart cleared (0 items)')
    : no('Clear cart', `status=${r.status} body=${JSON.stringify(r.json)}`);

  // 16. Verify User 2's cart untouched after User 1 clears
  console.log('\nC16. Verify User 2\'s cart still has product 7');
  r = await req('GET', '/cart', null, user2Token);
  r.json.data?.items?.some(i => i.productId === 7)
    ? ok("User 2's cart untouched after User 1 clears")
    : no("User 2 cart isolation", `items=${JSON.stringify(r.json.data?.items)}`);
}

// ═══════════════════════════════════════════════════════════════════════════
// WISHLIST TESTS
// ═══════════════════════════════════════════════════════════════════════════
async function testWishlist() {
  console.log('\n══════════════════════════════════════════');
  console.log('  WISHLIST TESTS');
  console.log('══════════════════════════════════════════\n');

  // W1. Get empty wishlist
  console.log('W1. GET /wishlist (empty)');
  let r = await req('GET', '/wishlist', null, user1Token);
  r.status === 200 && r.json.data?.count === 0
    ? ok('Empty wishlist returns 200')
    : no('Empty wishlist', `status=${r.status}`);

  // W2. Add product to wishlist
  console.log('\nW2. POST /wishlist/add (product 2)');
  r = await req('POST', '/wishlist/add', { productId: 2 }, user1Token);
  r.status === 201 && r.json.data?.products?.some(p => p.productId === 2)
    ? ok(`Product 2 added — ${r.json.data.products[0].name}`)
    : no('Add to wishlist', `status=${r.status} body=${JSON.stringify(r.json)}`);

  // W3. Add same product again (409)
  console.log('\nW3. POST /wishlist/add (product 2 again — duplicate)');
  r = await req('POST', '/wishlist/add', { productId: 2 }, user1Token);
  r.status === 409
    ? ok('Status 409 — duplicate wishlist entry rejected')
    : no('Duplicate wishlist', `status=${r.status}`);

  // W4. Add second product
  console.log('\nW4. POST /wishlist/add (product 7)');
  r = await req('POST', '/wishlist/add', { productId: 7 }, user1Token);
  r.status === 201 && r.json.data?.count === 2
    ? ok('Product 7 added, wishlist count = 2')
    : no('Second wishlist add', `status=${r.status}`);

  // W5. Get wishlist
  console.log('\nW5. GET /wishlist (populated)');
  r = await req('GET', '/wishlist', null, user1Token);
  if (r.status === 200 && r.json.data?.products?.length === 2) {
    const hasPrice = r.json.data.products.every(p => typeof p.price === 'number');
    hasPrice
      ? ok(`Wishlist has 2 items with correct product details`)
      : no('Wishlist missing price', JSON.stringify(r.json.data.products));
  } else {
    no('Get wishlist', `status=${r.status} count=${r.json.data?.count}`);
  }

  // W6. Add wishlist product to cart (integration test)
  console.log('\nW6. Add wishlist product to cart (product 7)');
  r = await req('POST', '/cart/add', { productId: 7, quantity: 1 }, user1Token);
  if (r.status === 200 || r.status === 201) {
    // wishlist should still have product 7
    const wl = await req('GET', '/wishlist', null, user1Token);
    const stillInWishlist = wl.json.data?.products?.some(p => p.productId === 7);
    stillInWishlist
      ? ok('Product added to cart but stays in wishlist (no auto-remove)')
      : no('Wishlist-cart integration', 'Product was removed from wishlist when added to cart');
  } else {
    no('Wishlist-to-cart', `status=${r.status}`);
  }

  // W7. Non-existent product
  console.log('\nW7. POST /wishlist/add (productId=999)');
  r = await req('POST', '/wishlist/add', { productId: 999 }, user1Token);
  r.status === 404
    ? ok('Status 404 — non-existent product rejected')
    : no('Wishlist non-existent', `status=${r.status}`);

  // W8. User 2 wishlist isolation
  console.log('\nW8. Wishlist isolation — User 2 should not see User 1\'s items');
  const wl2 = await req('GET', '/wishlist', null, user2Token);
  const user2HasProduct2 = wl2.json.data?.products?.some(p => p.productId === 2);
  !user2HasProduct2
    ? ok("User 2's wishlist does NOT contain User 1's products")
    : no('Wishlist isolation', "User 2 can see User 1's wishlist items");

  // W9. Remove product from wishlist
  console.log('\nW9. DELETE /wishlist/remove/2');
  r = await req('DELETE', '/wishlist/remove/2', null, user1Token);
  r.status === 200 && !r.json.data?.products?.some(p => p.productId === 2)
    ? ok('Product 2 removed from wishlist')
    : no('Remove wishlist item', `status=${r.status}`);

  // W10. Remove non-existent product
  console.log('\nW10. DELETE /wishlist/remove/2 (already removed)');
  r = await req('DELETE', '/wishlist/remove/2', null, user1Token);
  r.status === 404
    ? ok('Status 404 — product not in wishlist')
    : no('Remove again', `status=${r.status}`);
}

// ═══════════════════════════════════════════════════════════════════════════
// SECURITY TESTS
// ═══════════════════════════════════════════════════════════════════════════
async function testSecurity() {
  console.log('\n══════════════════════════════════════════');
  console.log('  SECURITY TESTS');
  console.log('══════════════════════════════════════════\n');

  // S1. No token
  console.log('S1. GET /cart — no token');
  let r = await req('GET', '/cart');
  r.status === 401 ? ok('401 — no token rejected') : no('No token', `status=${r.status}`);

  // S2. Fake token
  console.log('\nS2. GET /cart — invalid JWT');
  r = await req('GET', '/cart', null, 'invalid.jwt.here');
  r.status === 401 ? ok('401 — invalid JWT rejected') : no('Fake token', `status=${r.status}`);

  // S3. No token on wishlist
  console.log('\nS3. GET /wishlist — no token');
  r = await req('GET', '/wishlist');
  r.status === 401 ? ok('401 — wishlist protected') : no('No token wishlist', `status=${r.status}`);

  // S4. Add with no token
  console.log('\nS4. POST /cart/add — no token');
  r = await req('POST', '/cart/add', { productId: 1, quantity: 1 });
  r.status === 401 ? ok('401 — add to cart protected') : no('No token add', `status=${r.status}`);

  // S5. Invalid productId string
  console.log('\nS5. POST /cart/add — productId="abc"');
  r = await req('POST', '/cart/add', { productId: 'abc', quantity: 1 }, user1Token);
  r.status === 400 ? ok('400 — string productId rejected') : no('String productId', `status=${r.status}`);

  // S6. Missing body
  console.log('\nS6. POST /cart/add — no body');
  r = await req('POST', '/cart/add', {}, user1Token);
  r.status === 400 ? ok('400 — missing productId rejected') : no('Empty body', `status=${r.status}`);

  // S7. User isolation for remove — User 2 tries to remove User 1's product
  console.log('\nS7. DELETE /cart/remove/7 as User 2 (User 1 has this, User 2 also added 7)');
  // Add product 7 to User 1's cart
  await req('DELETE', '/cart/clear', null, user1Token);
  await req('POST', '/cart/add', { productId: 7, quantity: 1 }, user1Token);
  // User 2 removes product 7 (from their own cart — this should work)
  r = await req('DELETE', '/cart/remove/7', null, user2Token);
  if (r.status === 200) {
    // Verify User 1 still has it
    const cart1 = await req('GET', '/cart', null, user1Token);
    cart1.json.data?.items?.some(i => i.productId === 7)
      ? ok("User 2 removed from their OWN cart — User 1's product unaffected")
      : no('Cart isolation remove', "User 1's product was affected");
  } else if (r.status === 404) {
    ok("User 2 had no product 7 in their cart (isolaton OK)");
  }

  // S8. Clear cart isolation
  console.log('\nS8. DELETE /cart/clear as User 2 — verify User 1 unaffected');
  await req('DELETE', '/cart/clear', null, user2Token);
  r = await req('GET', '/cart', null, user1Token);
  r.json.data?.items?.some(i => i.productId === 7)
    ? ok("User 1's cart unaffected by User 2 clear")
    : no('Clear isolation', "User 1's cart was affected");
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
  r.status === 200 ? ok('Health check OK') : no('Health', `status=${r.status}`);

  console.log('\nR2. POST /auth/login (existing user)');
  r = await req('POST', '/auth/login', { email: 'cartuser1@test.com', password: 'Pass@1234' });
  r.status === 200 && r.json.data?.token
    ? ok('Auth login still works')
    : no('Login regression', `status=${r.status}`);

  console.log('\nR3. GET /auth/me (with token)');
  r = await req('GET', '/auth/me', null, user1Token);
  r.status === 200 && r.json.data?.user
    ? ok('GET /auth/me works')
    : no('/auth/me', `status=${r.status}`);

  console.log('\nR4. GET /products (all 8)');
  r = await req('GET', '/products');
  r.status === 200 && Array.isArray(r.json.data) && r.json.data.length >= 8
    ? ok(`${r.json.data.length} products returned`)
    : no('Products list', `status=${r.status} len=${r.json.data?.length}`);

  console.log('\nR5. GET /products/3 (single product)');
  r = await req('GET', '/products/3');
  r.status === 200 && r.json.data?.id === 3
    ? ok(`Product found: ${r.json.data.name}`)
    : no('Single product', `status=${r.status}`);

  console.log('\nR6. GET /categories');
  r = await req('GET', '/categories');
  r.status === 200 && Array.isArray(r.json.data)
    ? ok(`Categories: ${r.json.data.join(', ')}`)
    : no('Categories', `status=${r.status}`);

  console.log('\nR7. GET /products/abc (invalid ID)');
  r = await req('GET', '/products/abc');
  r.status === 400 ? ok('400 on invalid product ID') : no('Invalid ID', `status=${r.status}`);

  console.log('\nR8. GET /products/999 (not found)');
  r = await req('GET', '/products/999');
  r.status === 404 ? ok('404 for non-existent product') : no('Not found', `status=${r.status}`);
}

// ═══════════════════════════════════════════════════════════════════════════
// MAIN
// ═══════════════════════════════════════════════════════════════════════════
async function main() {
  console.log('\n╔═════════════════════════════════════════╗');
  console.log('║   STAGE 8 — FULL TEST SUITE             ║');
  console.log('╚═════════════════════════════════════════╝');

  await setup();
  await testCart();
  await testWishlist();
  await testSecurity();
  await testRegression();

  console.log('\n╔═════════════════════════════════════════╗');
  console.log(`║  RESULTS: ${pass} passed, ${fail} failed              `.padEnd(43) + '║');
  console.log('╚═════════════════════════════════════════╝\n');
}

main().catch(console.error);
