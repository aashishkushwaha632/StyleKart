import mongoose from 'mongoose';

/**
 * Product Model
 * -------------
 * Stores StyleKart catalog products in MongoDB.
 * Preserves numeric `id` (1..N) for backward compatibility with
 * Cart, Wishlist, Order, and ProductStock references.
 */
const productSchema = new mongoose.Schema(
  {
    id: {
      type: Number,
      required: [true, 'Product numeric id is required'],
      unique: true,
      min: [1, 'Product id must be a positive integer']
    },
    name: {
      type: String,
      required: [true, 'Product name is required'],
      trim: true
    },
    category: {
      type: String,
      required: [true, 'Product category is required'],
      trim: true,
      index: true
    },
    price: {
      type: Number,
      required: [true, 'Product price is required'],
      min: [0, 'Price cannot be negative']
    },
    originalPrice: {
      type: Number,
      default: 0,
      min: [0, 'Original price cannot be negative']
    },
    rating: {
      type: Number,
      default: 0,
      min: [0, 'Rating cannot be negative'],
      max: [5, 'Rating cannot exceed 5']
    },
    reviews: {
      type: Number,
      default: 0,
      min: [0, 'Reviews count cannot be negative']
    },
    tag: {
      type: String,
      default: '',
      trim: true
    },
    image: {
      type: String,
      required: [true, 'Product image URL is required'],
      trim: true
    },
    description: {
      type: String,
      default: '',
      trim: true
    },
    sizes: {
      type: [String],
      default: []
    },
    colors: {
      type: [String],
      default: []
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true
    }
  },
  {
    timestamps: true
  }
);

productSchema.set('toJSON', {
  transform: (doc, ret) => {
    delete ret.__v;
    return ret;
  }
});

const Product = mongoose.model('Product', productSchema);

export default Product;
