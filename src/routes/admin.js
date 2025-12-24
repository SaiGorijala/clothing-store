const express = require('express');
const productsDomain = require('../lib/products');
const themesDomain = require('../lib/themes');
const ordersDomain = require('../lib/orders');
const categoriesDomain = require('../lib/categories');
const filtersDomain = require('../lib/filters');
const paymentConfig = require('../lib/paymentConfig');

const router = express.Router();

router.get('/', async (req, res, next) => {
  try {
    const [products, orders, activeTheme, themes] = await Promise.all([
      productsDomain.listProducts({}),
      ordersDomain.listOrders(),
      themesDomain.getActiveTheme(),
      themesDomain.listThemes(),
    ]);

    res.render('admin/dashboard', {
      title: 'Admin dashboard',
      theme: activeTheme,
      productsCount: products.length,
      ordersCount: orders.length,
      activeTheme,
      themes,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/products', async (req, res, next) => {
  try {
    const [products, activeTheme] = await Promise.all([
      productsDomain.listProducts({}),
      themesDomain.getActiveTheme(),
    ]);
    res.render('admin/products', { title: 'Products', theme: activeTheme, products });
  } catch (err) {
    next(err);
  }
});

router.get('/products/new', async (req, res, next) => {
  try {
    const [categories, filters] = await Promise.all([
      categoriesDomain.listCategories(),
      filtersDomain.listFiltersWithValues(),
    ]);
    res.render('admin/product-form', {
      title: 'New product',
      theme: await themesDomain.getActiveTheme(),
      product: null,
      categories,
      filters,
      selectedFilterValueIds: [],
      action: '/admin/products/new',
    });
  } catch (err) {
    next(err);
  }
});

router.post('/products/new', async (req, res, next) => {
  try {
    const { slug, name, price, categoryId, available, description, imagePath } = req.body;
    const filterValueIds = Array.isArray(req.body.filterValues)
      ? req.body.filterValues
      : req.body.filterValues
      ? [req.body.filterValues]
      : [];

    const id = productsDomain.createProduct({
      slug,
      name,
      price: Number(price) || 0,
      categoryId,
      available: Boolean(available),
      imagePath,
      description,
    });
    productsDomain.setProductFilters(id, filterValueIds);
    res.redirect('/admin/products');
  } catch (err) {
    next(err);
  }
});

router.get('/products/:id/edit', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const product = productsDomain.getProductById(id);
    if (!product) {
      return res.redirect('/admin/products');
    }
    const [categories, filters, selectedFilterValueIds, activeTheme] = await Promise.all([
      categoriesDomain.listCategories(),
      filtersDomain.listFiltersWithValues(),
      Promise.resolve(productsDomain.getProductFilterValueIds(id)),
      themesDomain.getActiveTheme(),
    ]);

    res.render('admin/product-form', {
      title: 'Edit product',
      theme: activeTheme,
      product,
      categories,
      filters,
      selectedFilterValueIds,
      action: `/admin/products/${id}/edit`,
    });
  } catch (err) {
    next(err);
  }
});

router.post('/products/:id/edit', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const { slug, name, price, categoryId, available, description, imagePath } = req.body;
    const filterValueIds = Array.isArray(req.body.filterValues)
      ? req.body.filterValues
      : req.body.filterValues
      ? [req.body.filterValues]
      : [];

    productsDomain.updateProduct(id, {
      slug,
      name,
      price: Number(price) || 0,
      categoryId,
      available: Boolean(available),
      imagePath,
      description,
    });
    productsDomain.setProductFilters(id, filterValueIds);

    res.redirect('/admin/products');
  } catch (err) {
    next(err);
  }
});

router.post('/products/:id/delete', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    productsDomain.deleteProduct(id);
    res.redirect('/admin/products');
  } catch (err) {
    next(err);
  }
});

router.get('/themes', async (req, res, next) => {
  try {
    const [activeTheme, themes] = await Promise.all([
      themesDomain.getActiveTheme(),
      themesDomain.listThemes(),
    ]);
    res.render('admin/themes', { title: 'Themes', theme: activeTheme, activeTheme, themes });
  } catch (err) {
    next(err);
  }
});

router.post('/themes/switch', async (req, res, next) => {
  try {
    const { themeId } = req.body;
    await themesDomain.setActiveTheme(themeId);
    res.redirect('/admin/themes');
  } catch (err) {
    next(err);
  }
});

router.get('/categories', async (req, res, next) => {
  try {
    const [categories, activeTheme] = await Promise.all([
      categoriesDomain.listCategories(),
      themesDomain.getActiveTheme(),
    ]);
    res.render('admin/categories', { title: 'Categories', theme: activeTheme, categories });
  } catch (err) {
    next(err);
  }
});

router.post('/categories/:id/toggle', async (req, res, next) => {
  try {
    const { id } = req.params;
    const enabled = req.body.enabled === 'on';
    categoriesDomain.setCategoryEnabled(id, enabled);
    res.redirect('/admin/categories');
  } catch (err) {
    next(err);
  }
});

router.get('/filters', async (req, res, next) => {
  try {
    const [filters, activeTheme] = await Promise.all([
      filtersDomain.listFiltersWithValues(),
      themesDomain.getActiveTheme(),
    ]);
    res.render('admin/filters', { title: 'Filters', theme: activeTheme, filters });
  } catch (err) {
    next(err);
  }
});

router.post('/filters/new', async (req, res, next) => {
  try {
    const { name, label } = req.body;
    if (name && label) {
      filtersDomain.createFilter({ name, label });
    }
    res.redirect('/admin/filters');
  } catch (err) {
    next(err);
  }
});

router.post('/filters/:id/values/new', async (req, res, next) => {
  try {
    const filterId = Number(req.params.id);
    const { value, label } = req.body;
    if (value && label) {
      filtersDomain.addFilterValue(filterId, { value, label });
    }
    res.redirect('/admin/filters');
  } catch (err) {
    next(err);
  }
});

router.post('/filters/:id/toggle', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const enabled = req.body.enabled === 'on';
    filtersDomain.setFilterEnabled(id, enabled);
    res.redirect('/admin/filters');
  } catch (err) {
    next(err);
  }
});

router.post('/filters/:id/delete', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    filtersDomain.deleteFilter(id);
    res.redirect('/admin/filters');
  } catch (err) {
    next(err);
  }
});

router.get('/payments', async (req, res, next) => {
  try {
    const [methods, activeTheme] = await Promise.all([
      paymentConfig.listPaymentMethods(),
      themesDomain.getActiveTheme(),
    ]);
    res.render('admin/payments', { title: 'Payment methods', theme: activeTheme, methods });
  } catch (err) {
    next(err);
  }
});

router.post('/payments/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const enabled = req.body.enabled === 'on';
    const upiId = req.body.upiId || '';
    const phone = req.body.phone || '';
    paymentConfig.updatePaymentMethod(id, { enabled, upiId, phone });
    res.redirect('/admin/payments');
  } catch (err) {
    next(err);
  }
});

module.exports = router;
