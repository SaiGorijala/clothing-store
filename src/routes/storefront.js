const express = require('express');
const productsDomain = require('../lib/products');
const cartDomain = require('../lib/cart');
const themesDomain = require('../lib/themes');
const ordersDomain = require('../lib/orders');
const wishlistDomain = require('../lib/wishlist');
const paymentConfig = require('../lib/paymentConfig');

const router = express.Router();

router.get('/', async (req, res, next) => {
  try {
    const theme = await themesDomain.getActiveTheme();
    const products = await productsDomain.listProducts({ category: 'Women' });
    res.render('storefront/home', { title: 'Home', theme, products });
  } catch (err) {
    next(err);
  }
});

router.get('/products', async (req, res, next) => {
  try {
    const { category, minPrice, maxPrice } = req.query;
    const rawFv = req.query.fv;
    const filterValueIds = Array.isArray(rawFv) ? rawFv : rawFv ? [rawFv] : [];

    const theme = await themesDomain.getActiveTheme();
    const filters = await require('../lib/filters').getEnabledFiltersWithValues();
    const products = await productsDomain.listProducts({
      category,
      filters: { minPrice, maxPrice, filterValueIds },
    });
    res.render('storefront/products', {
      title: 'Products',
      theme,
      products,
      category,
      minPrice,
      maxPrice,
      filters,
      selectedFilterValueIds: filterValueIds.map((id) => Number(id)),
    });
  } catch (err) {
    next(err);
  }
});

router.get('/wishlist', async (req, res, next) => {
  try {
    const theme = await themesDomain.getActiveTheme();
    const items = await wishlistDomain.getWishlist(req.sessionId);
    res.render('storefront/wishlist', { title: 'Wishlist', theme, items });
  } catch (err) {
    next(err);
  }
});

router.post('/wishlist/toggle', async (req, res, next) => {
  try {
    const { slug } = req.body;
    await wishlistDomain.toggle(req.sessionId, slug);
    const ref = req.get('Referrer') || '/';
    res.redirect(ref);
  } catch (err) {
    next(err);
  }
});

router.get('/products/:slug', async (req, res, next) => {
  try {
    const theme = await themesDomain.getActiveTheme();
    const product = await productsDomain.getProductBySlug(req.params.slug);
    if (!product) {
      return res.status(404).render('storefront/not-found', { title: 'Product not found' });
    }
    res.render('storefront/product-detail', { title: product.name, theme, product });
  } catch (err) {
    next(err);
  }
});

router.get('/cart', async (req, res, next) => {
  try {
    const theme = await themesDomain.getActiveTheme();
    const cart = await cartDomain.getCartWithDetails(req.sessionId);
    res.render('storefront/cart', { title: 'Cart', theme, cart });
  } catch (err) {
    next(err);
  }
});

router.post('/cart/add', async (req, res, next) => {
  try {
    const { slug, quantity } = req.body;
    await cartDomain.addToCart(req.sessionId, slug, Number(quantity) || 1);
    res.redirect('/cart');
  } catch (err) {
    next(err);
  }
});

router.post('/cart/update', async (req, res, next) => {
  try {
    const { items } = req.body; // expected shape: { [slug]: quantity }
    await cartDomain.updateCart(req.sessionId, items || {});
    res.redirect('/cart');
  } catch (err) {
    next(err);
  }
});

router.get('/checkout', async (req, res, next) => {
  try {
    const theme = await themesDomain.getActiveTheme();
    const cart = await cartDomain.getCartWithDetails(req.sessionId);
    const methods = paymentConfig.listPaymentMethods().filter((m) => m.enabled);
    res.render('storefront/checkout', { title: 'Checkout', theme, cart, methods, error: null });
  } catch (err) {
    next(err);
  }
});

router.post('/checkout', async (req, res, next) => {
  try {
    const { name, email, phone, paymentMethod } = req.body;
    const cart = await cartDomain.getCartWithDetails(req.sessionId);

    if (!cart.items || cart.items.length === 0) {
      const theme = await themesDomain.getActiveTheme();
      return res.status(400).render('storefront/checkout', {
        title: 'Checkout',
        theme,
        cart,
        error: 'Your cart is empty.',
      });
    }

    const paymentDetails = paymentConfig.getPaymentDetails(paymentMethod);
    if (!paymentDetails) {
      const theme = await themesDomain.getActiveTheme();
      return res.status(400).render('storefront/checkout', {
        title: 'Checkout',
        theme,
        cart,
        error: 'Selected payment method is not configured.',
      });
    }

    // Validate the admin-configured UPI ID for safety
    const validationError = ordersDomain.validatePaymentId(paymentDetails.upiId);
    if (validationError) {
      const theme = await themesDomain.getActiveTheme();
      return res.status(500).render('storefront/checkout', {
        title: 'Checkout',
        theme,
        cart,
        error: 'Payment configuration error. Please contact the store admin.',
      });
    }

    const order = await ordersDomain.createOrder({
      cart,
      paymentMethod,
      paymentId: paymentDetails.upiId,
    });

    // We keep the cart contents until payment is complete screen
    // so the user can still see totals.

    res.redirect(`/payment/${order.orderNumber}`);
  } catch (err) {
    next(err);
  }
});

router.get('/payment/:orderNumber', async (req, res, next) => {
  try {
    const order = await ordersDomain.getOrderByNumber(req.params.orderNumber);
    if (!order) {
      const theme = await themesDomain.getActiveTheme();
      return res.status(404).render('storefront/not-found', { title: 'Payment not found', theme });
    }
    const paymentDetails = paymentConfig.getPaymentDetails(order.paymentMethod);
    const theme = await themesDomain.getActiveTheme();
    res.render('storefront/payment', {
      title: 'Complete payment',
      theme,
      order,
      paymentDetails,
      completed: false,
    });
  } catch (err) {
    next(err);
  }
});

router.post('/payment/:orderNumber', (req, res, next) => {
  const upload = req.app.get('paymentUpload');
  const handler = upload.single('screenshot');
  handler(req, res, async (err) => {
    if (err) return next(err);
    try {
      const order = await ordersDomain.getOrderByNumber(req.params.orderNumber);
      if (!order) {
        const theme = await themesDomain.getActiveTheme();
        return res.status(404).render('storefront/not-found', { title: 'Payment not found', theme });
      }
      const paymentDetails = paymentConfig.getPaymentDetails(order.paymentMethod);
      const theme = await themesDomain.getActiveTheme();
      res.render('storefront/payment', {
        title: 'Payment complete',
        theme,
        order,
        paymentDetails,
        completed: true,
      });
    } catch (e) {
      next(e);
    }
  });
});

module.exports = router;
