export const HTTP_STATUS = {
  OK: 200,
  CREATED: 201,
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  INTERNAL_SERVER_ERROR: 500
};

export const SORT_OPTIONS = {
  DEFAULT: 'default',
  LOW_TO_HIGH: 'low-to-high',
  HIGH_TO_LOW: 'high-to-low'
};

/** Order lifecycle statuses */
export const ORDER_STATUS = {
  PENDING: 'pending',
  CONFIRMED: 'confirmed',
  PROCESSING: 'processing',
  SHIPPED: 'shipped',
  DELIVERED: 'delivered',
  CANCELLED: 'cancelled'
};

/** Payment statuses (gateway integration in Stage 10) */
export const PAYMENT_STATUS = {
  UNPAID: 'unpaid',
  PAID: 'paid',
  REFUNDED: 'refunded',
  FAILED: 'failed'
};

/** Statuses from which an order can be cancelled */
export const CANCELLABLE_STATUSES = [
  ORDER_STATUS.PENDING,
  ORDER_STATUS.CONFIRMED
];

/** Default stock assigned to each product (tracked in MongoDB) */
export const DEFAULT_PRODUCT_STOCK = 50;

/** Shipping constants (matches frontend) */
export const SHIPPING_THRESHOLD = 999;   // Free shipping above this (in ₹)
export const SHIPPING_CHARGE = 49;        // Standard shipping charge (in ₹)
