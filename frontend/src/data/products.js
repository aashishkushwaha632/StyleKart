// =========================================================
// SAMPLE PRODUCT DATA (src/data/products.js)
// Central data source for StyleKart fashion products.
// Each product includes identifiers, pricing, images,
// descriptions, available sizes, and color options.
// =========================================================

export const products = [
  {
    id: 1,
    name: "Classic Denim Jacket",
    category: "Men's Wear",
    price: 49.99,
    originalPrice: 79.99,
    rating: 4.8,
    reviews: 128,
    tag: "Best Seller",
    image: "https://images.unsplash.com/photo-1576995853123-5a10305d93c0?w=600&auto=format&fit=crop&q=80",
    description: "Crafted from durable 100% cotton washed denim with a timeless silhouette. Features dual chest flap pockets, adjustable waist tabs, and rugged metal button closures. An essential layering piece for all seasons.",
    sizes: ["S", "M", "L", "XL", "XXL"],
    colors: ["Classic Blue", "Vintage Wash", "Faded Black"]
  },
  {
    id: 2,
    name: "Floral Summer Wrap Dress",
    category: "Women's Wear",
    price: 39.99,
    originalPrice: 59.99,
    rating: 4.9,
    reviews: 95,
    tag: "Trending",
    image: "https://images.unsplash.com/photo-1572804013309-59a88b7e92f1?w=600&auto=format&fit=crop&q=80",
    description: "Lightweight and breathable chiffon wrap dress with an elegant botanical floral print. Designed with an adjustable waist tie, flattering V-neckline, and flowy ruffled hemline perfect for warm sunny days.",
    sizes: ["XS", "S", "M", "L", "XL"],
    colors: ["Floral Cream", "Rose Pink", "Sage Green"]
  },
  {
    id: 3,
    name: "Slim Fit Cotton Chinos",
    category: "Men's Wear",
    price: 34.99,
    originalPrice: 49.99,
    rating: 4.6,
    reviews: 74,
    tag: "Sale -30%",
    image: "https://images.unsplash.com/photo-1473966968600-fa801b869a1a?w=600&auto=format&fit=crop&q=80",
    description: "Versatile slim-fit trousers tailored from premium stretch cotton twill for all-day comfort. Designed with slant side pockets, rear welt pockets, and a clean flat-front look suited for casual and smart events.",
    sizes: ["30", "32", "34", "36", "38"],
    colors: ["Khaki Sand", "Navy Blue", "Olive Green"]
  },
  {
    id: 4,
    name: "Cozy Knit Cardigan",
    category: "Women's Wear",
    price: 44.99,
    originalPrice: 64.99,
    rating: 4.7,
    reviews: 112,
    tag: "New Arrival",
    image: "https://images.unsplash.com/photo-1434389677669-e08b4cac3105?w=600&auto=format&fit=crop&q=80",
    description: "Chunky cable-knit cardigan spun from an ultra-soft wool blend. Features slouchy drop shoulders, deep patch pockets, and tortoiseshell statement buttons for an effortlessly cozy, chic aesthetic.",
    sizes: ["S", "M", "L", "XL"],
    colors: ["Oatmeal Heather", "Ivory Cream", "Charcoal Gray"]
  },
  {
    id: 5,
    name: "Urban Streetwear Hoodie",
    category: "Men's Wear",
    price: 42.99,
    originalPrice: 59.99,
    rating: 4.8,
    reviews: 160,
    tag: "Popular",
    image: "https://images.unsplash.com/photo-1556905055-8f358a7a47b2?w=600&auto=format&fit=crop&q=80",
    description: "Heavyweight fleece hoodie engineered with brushed interior warmth and a relaxed streetwear drop. Built with a double-lined drawstring hood, kangaroo front pouch, and ribbed elastic cuffs.",
    sizes: ["S", "M", "L", "XL", "XXL"],
    colors: ["Jet Black", "Heather Grey", "Crimson Red"]
  },
  {
    id: 6,
    name: "Classic High-Rise Pleated Skirt",
    category: "Women's Wear",
    price: 29.99,
    originalPrice: 45.00,
    rating: 4.5,
    reviews: 84,
    tag: "Hot",
    image: "https://images.unsplash.com/photo-1583496661160-fb5886a0aaaa?w=600&auto=format&fit=crop&q=80",
    description: "Tailored high-waisted A-line skirt with sharp accordion knife pleating. Finished with a hidden side zipper closure and comfortable inner lining, offering a refined silhouette from desk to dinner.",
    sizes: ["XS", "S", "M", "L"],
    colors: ["Midnight Black", "Camel Brown", "Forest Green"]
  },
  {
    id: 7,
    name: "Minimalist Leather White Sneakers",
    category: "Footwear",
    price: 69.99,
    originalPrice: 99.99,
    rating: 4.9,
    reviews: 210,
    tag: "Best Seller",
    image: "https://images.unsplash.com/photo-1549298916-b41d501d3772?w=600&auto=format&fit=crop&q=80",
    description: "Handcrafted low-top sneakers in supple genuine white calfskin leather. Featuring cushioned memory foam insoles, vulcanized rubber traction outsoles, and clean tonal stitching for timeless minimalism.",
    sizes: ["7", "8", "9", "10", "11", "12"],
    colors: ["All White", "White / Navy", "White / Green"]
  },
  {
    id: 8,
    name: "Elegant Quilted Crossbody Bag",
    category: "Accessories",
    price: 35.99,
    originalPrice: 55.00,
    rating: 4.7,
    reviews: 93,
    tag: "Trending",
    image: "https://images.unsplash.com/photo-1548036328-c9fa89d128fa?w=600&auto=format&fit=crop&q=80",
    description: "Compact structured crossbody bag crafted from vegan pebbled leather with geometric chevron quilting. Fitted with an adjustable gold-tone curb chain shoulder strap and multi-compartment interior.",
    sizes: ["One Size"],
    colors: ["Obsidian Black", "Cognac Brown", "Pearl Blush"]
  }
];
