import mongoose from 'mongoose';

/**
 * Wishlist Model
 * --------------
 * Each document represents ONE user's wishlist.
 * A user can have only ONE wishlist (enforced by unique index on `user`).
 *
 * Products are stored by their numeric `productId` matching products.json.
 *
 * Schema relationships:
 *   Wishlist.user  ──► User._id  (one-to-one)
 *   Wishlist.products[].productId  ──► products.json[].id (numeric)
 */

const wishlistProductSchema = new mongoose.Schema(
  {
    // Numeric product ID matching products.json
    productId: {
      type: Number,
      required: [true, 'Product ID is required'],
      min: [1, 'Product ID must be a positive integer']
    },
    // Snapshot fields for display without re-fetching
    name: { type: String, required: true },
    price: { type: Number, required: true },
    image: { type: String, required: true },
    category: { type: String, default: '' },
    originalPrice: { type: Number, default: 0 },
    rating: { type: Number, default: 0 },
    tag: { type: String, default: '' },
    addedAt: {
      type: Date,
      default: Date.now
    }
  },
  { _id: false } // Use productId as the unique identifier within the array
);

const wishlistSchema = new mongoose.Schema(
  {
    // Reference to the owner User
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true // One wishlist per user
    },
    // Array of wishlist products (no duplicates enforced at controller level)
    products: {
      type: [wishlistProductSchema],
      default: []
    }
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
  }
);

/**
 * Virtual: count
 * Total number of unique products in the wishlist.
 */
wishlistSchema.virtual('count').get(function () {
  return this.products.length;
});

const Wishlist = mongoose.model('Wishlist', wishlistSchema);

export default Wishlist;
