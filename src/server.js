const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const express = require('express');
const expressLayouts = require('express-ejs-layouts');
const multer = require('multer');

const { init: initDb } = require('./lib/db');
const storefrontRoutes = require('./routes/storefront');
const adminRoutes = require('./routes/admin');

const app = express();
const PORT = process.env.PORT || 3000;

// Initialize local database
initDb();

// View engine setup
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(expressLayouts);
app.set('layout', 'layouts/base');

// Static & body parsing
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Multer for payment screenshot uploads
const paymentUploadsDir = path.join(__dirname, '..', 'store', 'payment-uploads');
if (!fs.existsSync(paymentUploadsDir)) {
  fs.mkdirSync(paymentUploadsDir, { recursive: true });
}

const paymentUpload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => {
      cb(null, paymentUploadsDir);
    },
    filename: (req, file, cb) => {
      const safeOrder = (req.params && req.params.orderNumber) || 'unknown';
      const ext = path.extname(file.originalname || '').slice(0, 10);
      cb(null, `${safeOrder}-${Date.now()}${ext}`);
    },
  }),
});

app.set('paymentUpload', paymentUpload);

// Simple request logging
app.use((req, _res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
  next();
});

// Very simple cookie-based session handling
function parseCookies(header) {
  const result = {};
  if (!header) return result;
  const pairs = header.split(';');
  for (const pair of pairs) {
    const [key, ...rest] = pair.trim().split('=');
    if (!key) continue;
    result[key] = decodeURIComponent(rest.join('=') || '');
  }
  return result;
}

app.use((req, res, next) => {
  const cookies = parseCookies(req.headers.cookie || '');
  let sessionId = cookies.sid;
  if (!sessionId) {
    sessionId = crypto.randomUUID();
    res.setHeader('Set-Cookie', `sid=${sessionId}; Path=/; HttpOnly; SameSite=Lax`);
  }
  req.sessionId = sessionId;
  next();
});

// Routes
app.use('/', storefrontRoutes);
app.use('/admin', adminRoutes);

// 404 handler
app.use((req, res) => {
  res.status(404).render('storefront/not-found', { title: 'Not found' });
});

// Error handler
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, _next) => {
  console.error('Unhandled error:', err);
  res.status(500).render('storefront/error', { title: 'Error', error: err });
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Women\'s clothing store app listening on http://localhost:${PORT}`);
  });
}

module.exports = app;