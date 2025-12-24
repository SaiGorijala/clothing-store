// Payment configuration is stored in two places:
// 1) payment_methods table (id, label, enabled)
// 2) admin_config key-value pairs for UPI ID and phone per method
//    keys: payment.<id>.upiId , payment.<id>.phone

const { getDb } = require('./db');

const DEFAULTS = {
  PhonePe: {
    label: 'PhonePe',
    upiId: '1234567890@ABCDEF',
    phone: '+91-9876543210',
  },
  GooglePay: {
    label: 'Google Pay',
    upiId: '1234567890@GGLPAY',
    phone: '+91-9876543210',
  },
};

function listPaymentMethods() {
  const db = getDb();
  const rows = db.prepare('SELECT id, label, enabled FROM payment_methods ORDER BY id').all();
  return rows.map((row) => {
    const cfg = readConfigFor(row.id, db);
    return {
      id: row.id,
      label: row.label,
      enabled: !!row.enabled,
      upiId: cfg.upiId,
      phone: cfg.phone,
    };
  });
}

function getPaymentDetails(id) {
  const db = getDb();
  const row = db.prepare('SELECT id, label, enabled FROM payment_methods WHERE id = ?').get(id);
  if (!row || !row.enabled) return null;
  const cfg = readConfigFor(row.id, db);
  return {
    id: row.id,
    label: row.label,
    enabled: !!row.enabled,
    upiId: cfg.upiId,
    phone: cfg.phone,
  };
}

function updatePaymentMethod(id, { enabled, upiId, phone }) {
  const db = getDb();
  const tx = db.transaction(() => {
    db.prepare('UPDATE payment_methods SET enabled = ? WHERE id = ?').run(enabled ? 1 : 0, id);
    setConfigKey(db, `payment.${id}.upiId`, upiId);
    setConfigKey(db, `payment.${id}.phone`, phone);
  });
  tx();
}

function readConfigFor(id, db = getDb()) {
  const defaults = DEFAULTS[id] || { label: id, upiId: '', phone: '' };
  const upiId = getConfigKey(db, `payment.${id}.upiId`) || defaults.upiId;
  const phone = getConfigKey(db, `payment.${id}.phone`) || defaults.phone;
  return { upiId, phone };
}

function getConfigKey(db, key) {
  const row = db.prepare('SELECT value FROM admin_config WHERE key = ?').get(key);
  return row ? row.value : null;
}

function setConfigKey(db, key, value) {
  db.prepare(
    'INSERT INTO admin_config (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
  ).run(key, value);
}

module.exports = {
  listPaymentMethods,
  getPaymentDetails,
  updatePaymentMethod,
};
