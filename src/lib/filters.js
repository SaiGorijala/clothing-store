const { getDb } = require('./db');

function listFiltersWithValues() {
  const db = getDb();
  const filters = db.prepare('SELECT id, name, label, enabled FROM filters ORDER BY id').all();
  const values = db
    .prepare('SELECT id, filter_id, value, label FROM filter_values ORDER BY filter_id, id')
    .all();

  const byFilter = new Map();
  for (const f of filters) {
    byFilter.set(f.id, { id: f.id, name: f.name, label: f.label, enabled: !!f.enabled, values: [] });
  }

  for (const v of values) {
    const f = byFilter.get(v.filter_id);
    if (f) {
      f.values.push({ id: v.id, value: v.value, label: v.label });
    }
  }

  return Array.from(byFilter.values());
}

function getEnabledFiltersWithValues() {
  const db = getDb();
  const filters = db.prepare('SELECT id, name, label FROM filters WHERE enabled = 1 ORDER BY id').all();
  const values = db
    .prepare(
      'SELECT id, filter_id, value, label FROM filter_values WHERE filter_id IN (SELECT id FROM filters WHERE enabled = 1) ORDER BY filter_id, id',
    )
    .all();

  const byFilter = new Map();
  for (const f of filters) {
    byFilter.set(f.id, { id: f.id, name: f.name, label: f.label, values: [] });
  }
  for (const v of values) {
    const f = byFilter.get(v.filter_id);
    if (f) {
      f.values.push({ id: v.id, value: v.value, label: v.label });
    }
  }
  return Array.from(byFilter.values());
}

function createFilter({ name, label }) {
  const db = getDb();
  const stmt = db.prepare('INSERT INTO filters (name, label, enabled) VALUES (?, ?, 1)');
  const res = stmt.run(name, label);
  return res.lastInsertRowid;
}

function addFilterValue(filterId, { value, label }) {
  const db = getDb();
  const stmt = db.prepare('INSERT INTO filter_values (filter_id, value, label) VALUES (?, ?, ?)');
  const res = stmt.run(filterId, value, label);
  return res.lastInsertRowid;
}

function setFilterEnabled(id, enabled) {
  const db = getDb();
  db.prepare('UPDATE filters SET enabled = ? WHERE id = ?').run(enabled ? 1 : 0, id);
}

function deleteFilter(filterId) {
  const db = getDb();
  const tx = db.transaction(() => {
    db.prepare(
      'DELETE FROM product_filters WHERE filter_value_id IN (SELECT id FROM filter_values WHERE filter_id = ?)',
    ).run(filterId);
    db.prepare('DELETE FROM filter_values WHERE filter_id = ?').run(filterId);
    db.prepare('DELETE FROM filters WHERE id = ?').run(filterId);
  });
  tx();
}

module.exports = {
  listFiltersWithValues,
  getEnabledFiltersWithValues,
  createFilter,
  addFilterValue,
  setFilterEnabled,
  deleteFilter,
};
