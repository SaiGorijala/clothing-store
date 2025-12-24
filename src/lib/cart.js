const { getDb } = require('./db');
const productsDomain = require('./products');

function getCartWithDetails(sessionId) {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT ci.product_id, ci.quantity, p.slug, p.name, p.price
       FROM cart_items ci
       JOIN products p ON p.id = ci.product_id
       WHERE ci.session_id = ?`
    )
    .all(sessionId);

  const items = [];
  let total = 0;
  for (const row of rows) {
    const lineTotal = row.price * row.quantity;
    total += lineTotal;
    items.push({
      productId: row.product_id,
      slug: row.slug,
      quantity: row.quantity,
      product: {
        id: row.product_id,
        slug: row.slug,
        name: row.name,
        price: row.price,
      },
      lineTotal,
    });
  }
  return { items, total };
}

function addToCart(sessionId, slug, quantity) {
  const db = getDb();
  const product = productsDomain.getProductBySlug(slug);
  if (!product) {
    throw new Error('Product not found');
  }

  const existing = db
    .prepare('SELECT id, quantity FROM cart_items WHERE session_id = ? AND product_id = ?')
    .get(sessionId, product.id);

  if (existing) {
    db.prepare('UPDATE cart_items SET quantity = ? WHERE id = ?').run(existing.quantity + quantity, existing.id);
  } else {
    db.prepare('INSERT INTO cart_items (session_id, product_id, quantity) VALUES (?, ?, ?)').run(
      sessionId,
      product.id,
      quantity,
    );
  }
}

function updateCart(sessionId, itemsMap) {
  const db = getDb();
  const entries = Object.entries(itemsMap || {});

  const tx = db.transaction(() => {
    for (const [slug, qtyRaw] of entries) {
      const quantity = Number(qtyRaw) || 0;
      const product = productsDomain.getProductBySlug(slug);
      if (!product) continue;

      if (quantity <= 0) {
        db.prepare('DELETE FROM cart_items WHERE session_id = ? AND product_id = ?').run(sessionId, product.id);
      } else {
        const existing = db
          .prepare('SELECT id FROM cart_items WHERE session_id = ? AND product_id = ?')
          .get(sessionId, product.id);
        if (existing) {
          db.prepare('UPDATE cart_items SET quantity = ? WHERE id = ?').run(quantity, existing.id);
        } else {
          db.prepare('INSERT INTO cart_items (session_id, product_id, quantity) VALUES (?, ?, ?)').run(
            sessionId,
            product.id,
            quantity,
          );
        }
      }
    }
  });

  tx();
}

function clearCart(sessionId) {
  const db = getDb();
  db.prepare('DELETE FROM cart_items WHERE session_id = ?').run(sessionId);
}

function getCart(sessionId) {
  return getCartWithDetails(sessionId);
}

module.exports = {
  getCart,
  getCartWithDetails,
  addToCart,
  updateCart,
  clearCart,
};
