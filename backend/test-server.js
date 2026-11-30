import app from './server.js';

// Automated Test Runner for Stage 5 Backend APIs
async function runTests() {
  console.log('\n=============================================');
  console.log('🧪 RUNNING STAGE 5 BACKEND REST API TESTS');
  console.log('=============================================\n');

  const BASE_URL = 'http://localhost:5000';
  let passedCount = 0;
  let totalTests = 0;

  const assert = (condition, testName, details = '') => {
    totalTests++;
    if (condition) {
      console.log(`✅ [PASS] ${testName}`);
      passedCount++;
    } else {
      console.error(`❌ [FAIL] ${testName} - ${details}`);
    }
  };

  try {
    // 1. Test Welcome / Root Endpoint
    const resRoot = await fetch(`${BASE_URL}/`);
    const dataRoot = await resRoot.json();
    assert(resRoot.status === 200 && dataRoot.message, 'GET / (Root Welcome Endpoint)', JSON.stringify(dataRoot));

    // 2. Test GET /api/health
    const resHealth = await fetch(`${BASE_URL}/api/health`);
    const dataHealth = await resHealth.json();
    assert(
      resHealth.status === 200 && dataHealth.success === true && dataHealth.data.status === 'healthy',
      'GET /api/health (Health check endpoint)',
      JSON.stringify(dataHealth)
    );

    // 3. Test GET /api/products (All products)
    const resProducts = await fetch(`${BASE_URL}/api/products`);
    const dataProducts = await resProducts.json();
    assert(
      resProducts.status === 200 &&
        dataProducts.success === true &&
        Array.isArray(dataProducts.data) &&
        dataProducts.data.length === 8,
      'GET /api/products (All 8 sample products retrieved)',
      `Length: ${dataProducts.data?.length}`
    );

    // 4. Test GET /api/products with search query
    const resSearch = await fetch(`${BASE_URL}/api/products?search=denim`);
    const dataSearch = await resSearch.json();
    assert(
      resSearch.status === 200 &&
        dataSearch.data.length === 1 &&
        dataSearch.data[0].name === 'Classic Denim Jacket',
      'GET /api/products?search=denim (Search filter)',
      `Returned: ${dataSearch.data?.map((p) => p.name)}`
    );

    // 5. Test GET /api/products with category filter
    const resCatFilter = await fetch(`${BASE_URL}/api/products?category=Women`);
    const dataCatFilter = await resCatFilter.json();
    assert(
      resCatFilter.status === 200 && dataCatFilter.data.length === 3,
      'GET /api/products?category=Women (Category filter)',
      `Returned count: ${dataCatFilter.data?.length}`
    );

    // 6. Test GET /api/products with price range
    const resPriceFilter = await fetch(`${BASE_URL}/api/products?minPrice=30&maxPrice=45`);
    const dataPriceFilter = await resPriceFilter.json();
    assert(
      resPriceFilter.status === 200 && dataPriceFilter.data.length === 5,
      'GET /api/products?minPrice=30&maxPrice=45 (Price range filter)',
      `Count: ${dataPriceFilter.data?.length}`
    );

    // 7. Test GET /api/products with sorting
    const resSort = await fetch(`${BASE_URL}/api/products?sort=low-to-high`);
    const dataSort = await resSort.json();
    const prices = dataSort.data.map((p) => p.price);
    const isSorted = prices.every((val, i, arr) => !i || arr[i - 1] <= val);
    assert(
      resSort.status === 200 && isSorted && prices[0] === 29.99,
      'GET /api/products?sort=low-to-high (Price sorting ascending)',
      `Prices: ${prices}`
    );

    // 8. Test GET /api/products/:id (Valid ID: 1)
    const resProduct1 = await fetch(`${BASE_URL}/api/products/1`);
    const dataProduct1 = await resProduct1.json();
    assert(
      resProduct1.status === 200 &&
        dataProduct1.success === true &&
        dataProduct1.data.id === 1 &&
        dataProduct1.data.name === 'Classic Denim Jacket',
      'GET /api/products/1 (Existing product by ID)',
      JSON.stringify(dataProduct1)
    );

    // 9. Test GET /api/products/:id (Invalid ID: 999 - Not Found)
    const resProduct999 = await fetch(`${BASE_URL}/api/products/999`);
    const dataProduct999 = await resProduct999.json();
    assert(
      resProduct999.status === 404 && dataProduct999.success === false,
      'GET /api/products/999 (Non-existent product returns 404 Not Found)',
      `Status: ${resProduct999.status}`
    );

    // 10. Test GET /api/products/:id (Malformed ID: "abc" - Bad Request)
    const resProductAbc = await fetch(`${BASE_URL}/api/products/abc`);
    const dataProductAbc = await resProductAbc.json();
    assert(
      resProductAbc.status === 400 && dataProductAbc.success === false,
      'GET /api/products/abc (Non-numeric ID returns 400 Bad Request)',
      `Status: ${resProductAbc.status}`
    );

    // 11. Test GET /api/products with invalid price range (min > max - Bad Request)
    const resInvalidPrice = await fetch(`${BASE_URL}/api/products?minPrice=100&maxPrice=10`);
    const dataInvalidPrice = await resInvalidPrice.json();
    assert(
      resInvalidPrice.status === 400 && dataInvalidPrice.success === false,
      'GET /api/products?minPrice=100&maxPrice=10 (Invalid price logic returns 400)',
      `Status: ${resInvalidPrice.status}`
    );

    // 12. Test GET /api/categories
    const resCategories = await fetch(`${BASE_URL}/api/categories`);
    const dataCategories = await resCategories.json();
    assert(
      resCategories.status === 200 &&
        dataCategories.success === true &&
        Array.isArray(dataCategories.data) &&
        dataCategories.data.length === 4,
      'GET /api/categories (All 4 categories retrieved)',
      `Count: ${dataCategories.data?.length}`
    );

    // 13. Test Unhandled Route (404 Not Found)
    const resNotFound = await fetch(`${BASE_URL}/api/nonexistent-route`);
    const dataNotFound = await resNotFound.json();
    assert(
      resNotFound.status === 404 && dataNotFound.success === false,
      'GET /api/nonexistent-route (Undefined route returns 404)',
      `Status: ${resNotFound.status}`
    );

    console.log('\n=============================================');
    console.log(`🏁 TEST RESULTS: ${passedCount} / ${totalTests} TESTS PASSED`);
    console.log('=============================================\n');

    process.exit(passedCount === totalTests ? 0 : 1);
  } catch (error) {
    console.error('Fatal test execution error:', error);
    process.exit(1);
  }
}

// Give server 500ms to listen then execute tests
setTimeout(runTests, 600);
