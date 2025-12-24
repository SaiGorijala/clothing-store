const { getDb } = require('./db');
const productsDomain = require('./products');

function getWishlist(sessionId) {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT p.id as product_id, p.slug, p.name, p.price, p.category_id as category
       FROM wishlist_items w
       JOIN products p ON p.id = w.product_id
       WHERE w.session_id = ?`
    )
    .all(sessionId);

  return rows.map((row) => ({
    id: row.product_id,
    slug: row.slug,
    name: row.name,
    price: row.price,
    category: row.category,
  }));
}

function getLikedProductIds(sessionId) {
  const db = getDb();
  const rows = db.prepare('SELECT product_id FROM wishlist_items WHERE session_id = ?').all(sessionId);
  return new Set(rows.map((row) => row.product_id));
}

function toggle(sessionId, slug) {
  const db = getDb();
  const product = productsDomain.getProductBySlug(slug);
  if (!product) {
    throw new Error('Product not found');
  }

  const existing = db
    .prepare('SELECT id FROM wishlist_items WHERE session_id = ? AND product_id = ?')
    .get(sessionId, product.id);

  if (existing) {
    db.prepare('DELETE FROM wishlist_items WHERE id = ?').run(existing.id);
  } else {
    db.prepare('INSERT INTO wishlist_items (session_id, product_id) VALUES (?, ?)').run(sessionId, product.id);
  }
}

module.exports = {
  getWishlist,
  getLikedProductIds,
  toggle,
};
