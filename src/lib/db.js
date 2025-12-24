const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');

const DATA_DIR = path.join(__dirname, '..', '..', 'data');
const DB_PATH = path.join(DATA_DIR, 'store.db');

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

let dbInstance;

function getDb() {
  if (!dbInstance) {
    ensureDataDir();
    dbInstance = new Database(DB_PATH);
  }
  return dbInstance;
}

function init() {
  const db = getDb();

  db.exec(`
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS categories (
      id TEXT PRIMARY KEY,
      enabled INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      price INTEGER NOT NULL,
      category_id TEXT NOT NULL,
      available INTEGER NOT NULL DEFAULT 1,
      image_path TEXT,
      description TEXT,
      FOREIGN KEY (category_id) REFERENCES categories(id)
    );

    CREATE TABLE IF NOT EXISTS filters (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      label TEXT NOT NULL,
      enabled INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS filter_values (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      filter_id INTEGER NOT NULL,
      value TEXT NOT NULL,
      label TEXT NOT NULL,
      FOREIGN KEY (filter_id) REFERENCES filters(id)
    );

    CREATE TABLE IF NOT EXISTS product_filters (
      product_id INTEGER NOT NULL,
      filter_value_id INTEGER NOT NULL,
      PRIMARY KEY (product_id, filter_value_id),
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
      FOREIGN KEY (filter_value_id) REFERENCES filter_values(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS wishlist_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      session_id TEXT NOT NULL,
      product_id INTEGER NOT NULL,
      UNIQUE (session_id, product_id),
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS cart_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      session_id TEXT NOT NULL,
      product_id INTEGER NOT NULL,
      quantity INTEGER NOT NULL,
      UNIQUE (session_id, product_id),
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_number TEXT UNIQUE NOT NULL,
      total_amount INTEGER NOT NULL,
      payment_method TEXT NOT NULL,
      payment_id_masked TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS order_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL,
      product_id INTEGER NOT NULL,
      quantity INTEGER NOT NULL,
      price_each INTEGER NOT NULL,
      FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
      FOREIGN KEY (product_id) REFERENCES products(id)
    );

    CREATE TABLE IF NOT EXISTS admin_config (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS payment_methods (
      id TEXT PRIMARY KEY,
      label TEXT NOT NULL,
      enabled INTEGER NOT NULL DEFAULT 1
    );
  `);

  seedDefaults(db);
}

function seedDefaults(db) {
  // Categories
  const existingCategories = db.prepare('SELECT COUNT(*) as c FROM categories').get().c;
  if (existingCategories === 0) {
    const stmt = db.prepare('INSERT INTO categories (id, enabled) VALUES (?, ?)');
    stmt.run('Women', 1);
    stmt.run('Men', 1);
    stmt.run('Kids', 0);
  }

  // Payment methods
  const existingPayments = db.prepare('SELECT COUNT(*) as c FROM payment_methods').get().c;
  if (existingPayments === 0) {
    const stmt = db.prepare('INSERT INTO payment_methods (id, label, enabled) VALUES (?, ?, 1)');
    stmt.run('PhonePe', 'PhonePe');
    stmt.run('GooglePay', 'Google Pay');
  }

  // Products (simple seed)
  const existingProducts = db.prepare('SELECT COUNT(*) as c FROM products').get().c;
  if (existingProducts === 0) {
    const stmt = db.prepare(`
      INSERT INTO products (slug, name, price, category_id, available, image_path, description)
      VALUES (@slug, @name, @price, @category_id, @available, @image_path, @description)
    `);

    stmt.run({
      slug: 'silk-saree',
      name: 'Classic Silk Saree',
      price: 2999,
      category_id: 'Women',
      available: 1,
      image_path: null,
      description: 'Red silk saree suitable for festivals.',
    });

    stmt.run({
      slug: 'cotton-kurta',
      name: 'Comfort Cotton Kurta',
      price: 1499,
      category_id: 'Men',
      available: 1,
      image_path: null,
      description: 'Blue cotton kurta for casual wear.',
    });
  }
}

module.exports = {
  getDb,
  init,
  DB_PATH,
};
