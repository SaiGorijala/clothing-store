const { getDb } = require('./db');

function listProducts({ category, filters = {} }) {
  const db = getDb();

  let sql = `
    SELECT p.id, p.slug, p.name, p.price, p.category_id as category,
           p.available, p.image_path, p.description
    FROM products p
    JOIN categories c ON c.id = p.category_id
    WHERE c.enabled = 1 AND p.available = 1
  `;
  const params = [];

  if (category) {
    sql += ' AND p.category_id = ?';
    params.push(category);
  }

  // Price filters
  if (filters.minPrice) {
    sql += ' AND p.price >= ?';
    params.push(Number(filters.minPrice));
  }
  if (filters.maxPrice) {
    sql += ' AND p.price <= ?';
    params.push(Number(filters.maxPrice));
  }

  const filterValueIds = (filters.filterValueIds || []).map((id) => Number(id)).filter((n) => !Number.isNaN(n));
  if (filterValueIds.length > 0) {
    const placeholders = filterValueIds.map(() => '?').join(',');
    sql += ` AND p.id IN (
      SELECT pf.product_id
      FROM product_filters pf
      WHERE pf.filter_value_id IN (${placeholders})
      GROUP BY pf.product_id
      HAVING COUNT(DISTINCT pf.filter_value_id) = ${filterValueIds.length}
    )`;
    params.push(...filterValueIds);
  }

  sql += ' ORDER BY p.id DESC';

  const rows = db.prepare(sql).all(...params);
  return rows.map((row) => ({
    id: row.id,
    slug: row.slug,
    name: row.name,
    price: row.price,
    category: row.category,
    available: !!row.available,
    imagePath: row.image_path,
    description: row.description,
  }));
}

function getProductBySlug(slug) {
  const db = getDb();
  const row = db
    .prepare(
      'SELECT id, slug, name, price, category_id as category, available, image_path, description FROM products WHERE slug = ?'
    )
    .get(slug);
  if (!row) return null;
  return mapRowToProduct(row);
}

function getProductById(id) {
  const db = getDb();
  const row = db
    .prepare(
      'SELECT id, slug, name, price, category_id as category, available, image_path, description FROM products WHERE id = ?',
    )
    .get(id);
  if (!row) return null;
  return mapRowToProduct(row);
}

function createProduct({ slug, name, price, categoryId, available, imagePath, description }) {
  const db = getDb();
  const stmt = db.prepare(
    'INSERT INTO products (slug, name, price, category_id, available, image_path, description) VALUES (?, ?, ?, ?, ?, ?, ?)',
  );
  const res = stmt.run(slug, name, price, categoryId, available ? 1 : 0, imagePath || null, description || null);
  return res.lastInsertRowid;
}

function updateProduct(id, { slug, name, price, categoryId, available, imagePath, description }) {
  const db = getDb();
  db.prepare(
    'UPDATE products SET slug = ?, name = ?, price = ?, category_id = ?, available = ?, image_path = ?, description = ? WHERE id = ?',
  ).run(slug, name, price, categoryId, available ? 1 : 0, imagePath || null, description || null, id);
}

function deleteProduct(id) {
  const db = getDb();
  const tx = db.transaction(() => {
    db.prepare('DELETE FROM product_filters WHERE product_id = ?').run(id);
    db.prepare('DELETE FROM cart_items WHERE product_id = ?').run(id);
    db.prepare('DELETE FROM wishlist_items WHERE product_id = ?').run(id);
    db.prepare('DELETE FROM products WHERE id = ?').run(id);
  });
  tx();
}

function setProductFilters(productId, filterValueIds) {
  const db = getDb();
  const ids = (filterValueIds || []).map((id) => Number(id)).filter((n) => !Number.isNaN(n));
  const tx = db.transaction(() => {
    db.prepare('DELETE FROM product_filters WHERE product_id = ?').run(productId);
    const insert = db.prepare('INSERT INTO product_filters (product_id, filter_value_id) VALUES (?, ?)');
    for (const fid of ids) {
      insert.run(productId, fid);
    }
  });
  tx();
}

function getProductFilterValueIds(productId) {
  const db = getDb();
  const rows = db.prepare('SELECT filter_value_id FROM product_filters WHERE product_id = ?').all(productId);
  return rows.map((r) => r.filter_value_id);
}

function mapRowToProduct(row) {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    price: row.price,
    category: row.category,
    available: !!row.available,
    imagePath: row.image_path,
    description: row.description,
  };
}

module.exports = {
  listProducts,
  getProductBySlug,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
  setProductFilters,
  getProductFilterValueIds,
};
