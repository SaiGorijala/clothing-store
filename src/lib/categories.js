const { getDb } = require('./db');

function listCategories() {
  const db = getDb();
  const rows = db.prepare('SELECT id, enabled FROM categories ORDER BY id').all();
  return rows.map((row) => ({ id: row.id, enabled: !!row.enabled }));
}

function setCategoryEnabled(id, enabled) {
  const db = getDb();
  db.prepare('UPDATE categories SET enabled = ? WHERE id = ?').run(enabled ? 1 : 0, id);
}

module.exports = {
  listCategories,
  setCategoryEnabled,
};
