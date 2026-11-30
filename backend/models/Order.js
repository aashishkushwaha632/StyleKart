import mongoose from 'mongoose';
import { ORDER_STATUS, PAYMENT_STATUS } from '../utils/constants.js';

/**
 * Order Model
 * -----------
 * Represents a completed purchase. ALL product data is SNAPSHOTTED
 * at the time of purchase — later product price/name/image changes
 * do NOT affect existing order records.
 *
 * Schema relationships:
 *   Order.user ──► User._id
 *   Order.items[].productId ──► products.json[].id (numeric, snapshot only)
 */

// ── Order Item Sub-Schema ────────────────────────────────────────────────────
const orderItemSchema = new mongoose.Schema(
  {
    // Numeric product ID (snapshot reference — not a live FK)
    productId: {
      type: Number,
      required: [true, 'Product ID is required']
    },
    // Snapshots at time of purchase (immutable after order creation)
    name: {
      type: String,
      required: [true, 'Product name snapshot is required'],
      trim: true
    },
    image: {
      type: String,
      required: true
    },
    category: {
      type: String,
      default: ''
    },
    price: {
      type: Number,
      required: [true, 'Price snapshot is required'],
      min: [0, 'Price cannot be negative']
    },
    originalPrice: {
      type: Number,
      default: 0
    },
    quantity: {
      type: Number,
      required: [true, 'Quantity is required'],
      min: [1, 'Quantity must be at least 1']
    },
    subtotal: {
      type: Number,
      required: true,
      min: [0, 'Subtotal cannot be negative']
    },
    // Optional variant selections
    selectedSize: { type: String, default: '' },
    selectedColor: { type: String, default: '' }
  },
  { _id: true } // Each order item gets its own _id for future reference
);

// ── Shipping Address Sub-Schema ──────────────────────────────────────────────
const shippingAddressSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true
    },
    phone: {
      type: String,
      required: [true, 'Phone number is required'],
      trim: true
    },
    addressLine1: {
      type: String,
      required: [true, 'Address line 1 is required'],
      trim: true
    },
    addressLine2: {
      type: String,
      default: '',
      trim: true
    },
    city: {
      type: String,
      required: [true, 'City is required'],
      trim: true
    },
    state: {
      type: String,
      required: [true, 'State is required'],
      trim: true
    },
    pincode: {
      type: String,
      required: [true, 'Pincode is required'],
      trim: true,
      match: [/^\d{6}$/, 'Pincode must be a 6-digit number']
    },
    country: {
      type: String,
      default: 'India',
      trim: true
    }
  },
  { _id: false }
);

// ── Main Order Schema ────────────────────────────────────────────────────────
const orderSchema = new mongoose.Schema(
  {
    // Reference to the user who placed the order
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User reference is required'],
      index: true
    },

    // Order items (snapshots — price/name/image never change)
    items: {
      type: [orderItemSchema],
      required: true,
      validate: {
        validator: (v) => Array.isArray(v) && v.length > 0,
        message: 'Order must contain at least one item'
      }
    },

    // Shipping destination
    shippingAddress: {
      type: shippingAddressSchema,
      required: [true, 'Shipping address is required']
    },

    // ── Pricing (all computed on the backend — never trusted from frontend) ──
    subtotal: {
      type: Number,
      required: true,
      min: [0, 'Subtotal cannot be negative']
    },
    shippingCharge: {
      type: Number,
      required: true,
      min: [0, 'Shipping charge cannot be negative'],
      default: 0
    },
    discount: {
      type: Number,
      default: 0,
      min: [0, 'Discount cannot be negative']
    },
    total: {
      type: Number,
      required: true,
      min: [0, 'Total cannot be negative']
    },

    // ── Order Lifecycle ──────────────────────────────────────────────────────
    status: {
      type: String,
      enum: Object.values(ORDER_STATUS),
      default: ORDER_STATUS.PENDING,
      index: true
    },

    // ── Payment (gateway integrated in Stage 10) ─────────────────────────────
    paymentStatus: {
      type: String,
      enum: Object.values(PAYMENT_STATUS),
      default: PAYMENT_STATUS.UNPAID
    },
    paymentMethod: {
      type: String,
      default: 'cod',  // Cash on Delivery placeholder until Stage 10
      trim: true
    },
    // Reserved for Stage 10 — gateway transaction reference
    paymentReference: {
      type: String,
      default: null
    },

    // Idempotency: prevent duplicate orders from repeated identical requests
    idempotencyKey: {
      type: String,
      default: null,
      index: true,
      sparse: true
    },

    // Human-readable order number (auto-generated)
    orderNumber: {
      type: String,
      unique: true,
      sparse: true
    },

    // Optional notes from customer
    notes: {
      type: String,
      default: '',
      maxlength: [500, 'Notes cannot exceed 500 characters']
    }
  },
  {
    timestamps: true  // createdAt, updatedAt
  }
);

// ── Pre-save: Generate a human-readable order number ────────────────────────
orderSchema.pre('save', async function () {
  if (this.isNew && !this.orderNumber) {
    const count = await mongoose.model('Order').countDocuments();
    const timestamp = Date.now().toString().slice(-6);
    this.orderNumber = `SK-${timestamp}-${String(count + 1).padStart(4, '0')}`;
  }
});

// ── toJSON: Clean up internal fields ────────────────────────────────────────
orderSchema.set('toJSON', {
  transform: (doc, ret) => {
    delete ret.__v;
    delete ret.idempotencyKey; // internal detail
    return ret;
  }
});

const Order = mongoose.model('Order', orderSchema);

export default Order;
