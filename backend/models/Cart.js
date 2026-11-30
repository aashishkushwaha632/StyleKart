import mongoose from 'mongoose';

/**
 * Cart Model
 * ----------
 * Each document represents ONE user's shopping cart.
 * A user can have only ONE cart (enforced by unique index on `user`).
 *
 * Products are stored by their numeric `productId` (1-8) which matches
 * the existing products.json file. Price is ALWAYS fetched from the
 * database/JSON — never trusted from the frontend.
 *
 * Schema relationships:
 *   Cart.user  ──► User._id  (one-to-one)
 *   Cart.items[].productId  ──► products.json[].id (numeric)
 */

const cartItemSchema = new mongoose.Schema(
  {
    // Numeric product ID matching the existing products.json data
    productId: {
      type: Number,
      required: [true, 'Product ID is required'],
      min: [1, 'Product ID must be a positive integer']
    },
    // Snapshot of product name at time of adding (for display even if data changes)
    name: {
      type: String,
      required: true
    },
    // Price fetched from server — NEVER from frontend
    price: {
      type: Number,
      required: true,
      min: [0, 'Price cannot be negative']
    },
    // Product image URL
    image: {
      type: String,
      required: true
    },
    // Product category
    category: {
      type: String,
      default: ''
    },
    // Quantity: must be at least 1
    quantity: {
      type: Number,
      required: true,
      min: [1, 'Quantity must be at least 1'],
      max: [50, 'Quantity cannot exceed 50 per product'],
      default: 1
    },
    // Optional: selected size and color (from frontend)
    selectedSize: {
      type: String,
      default: ''
    },
    selectedColor: {
      type: String,
      default: ''
    }
  },
  { _id: false } // No separate _id for sub-documents; we use productId as identifier
);

const cartSchema = new mongoose.Schema(
  {
    // Reference to the User who owns this cart
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true // One cart per user
    },
    // Array of cart items
    items: {
      type: [cartItemSchema],
      default: []
    }
  },
  {
    timestamps: true,
    // Virtual field: computed total (not stored in DB)
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
  }
);

/**
 * Virtual: totalItems
 * Total number of individual units across all items.
 */
cartSchema.virtual('totalItems').get(function () {
  return this.items.reduce((sum, item) => sum + item.quantity, 0);
});

/**
 * Virtual: subtotal
 * Sum of (price * quantity) for all items.
 */
cartSchema.virtual('subtotal').get(function () {
  return parseFloat(
    this.items.reduce((sum, item) => sum + item.price * item.quantity, 0).toFixed(2)
  );
});

const Cart = mongoose.model('Cart', cartSchema);

export default Cart;
