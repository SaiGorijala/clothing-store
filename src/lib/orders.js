const { getDb } = require('./db');

const PAYMENT_REGEX = /^[0-9]{10}@[A-Z]{6}$/;

function validatePaymentId(paymentId) {
  if (!PAYMENT_REGEX.test(paymentId || '')) {
    return 'Payment ID must match format 1234567890@ABCDEF (10 digits, @, 6 uppercase letters).';
  }
  return null;
}

function maskPaymentId(paymentId) {
  if (!paymentId) return '';
  const [local, domain] = paymentId.split('@');
  const maskedLocal = (local || '').replace(/./g, '*');
  const maskedDomain = (domain || '').replace(/./g, '*');
  return `${maskedLocal}@${maskedDomain}`;
}

function createOrder({ cart, paymentMethod, paymentId }) {
  const db = getDb();
  const now = new Date().toISOString();
  const orderNumber = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const paymentIdMasked = maskPaymentId(paymentId);

  const tx = db.transaction(() => {
    const insertOrder = db.prepare(
      'INSERT INTO orders (order_number, total_amount, payment_method, payment_id_masked, created_at) VALUES (?, ?, ?, ?, ?)',
    );
    const result = insertOrder.run(orderNumber, cart.total, paymentMethod, paymentIdMasked, now);
    const orderId = result.lastInsertRowid;

    const insertItem = db.prepare(
      'INSERT INTO order_items (order_id, product_id, quantity, price_each) VALUES (?, ?, ?, ?)',
    );
    for (const item of cart.items) {
      insertItem.run(orderId, item.productId, item.quantity, item.product.price);
    }

    return {
      id: orderId,
      orderNumber,
      totalAmount: cart.total,
      paymentMethod,
      paymentIdMasked,
      createdAt: now,
    };
  });

  return tx();
}

function listOrders() {
  const db = getDb();
  const rows = db
    .prepare(
      'SELECT id, order_number, total_amount, payment_method, payment_id_masked, created_at FROM orders ORDER BY created_at DESC',
    )
    .all();

  return rows.map((row) => ({
    id: row.id,
    orderNumber: row.order_number,
    totalAmount: row.total_amount,
    paymentMethod: row.payment_method,
    paymentIdMasked: row.payment_id_masked,
    createdAt: row.created_at,
  }));
}

function getOrderByNumber(orderNumber) {
  const db = getDb();
  const row = db
    .prepare(
      'SELECT id, order_number, total_amount, payment_method, payment_id_masked, created_at FROM orders WHERE order_number = ?',
    )
    .get(orderNumber);
  if (!row) return null;
  return {
    id: row.id,
    orderNumber: row.order_number,
    totalAmount: row.total_amount,
    paymentMethod: row.payment_method,
    paymentIdMasked: row.payment_id_masked,
    createdAt: row.created_at,
  };
}

module.exports = {
  validatePaymentId,
  createOrder,
  listOrders,
  getOrderByNumber,
};
