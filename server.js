const express = require('express');
const cors = require('cors');
const path = require('path');
const bcrypt = require('bcrypt');
require('dotenv').config();

const logger = require('./data/logger');
const db = require('./data/db');
const Members = require('./data/members');
const Products = require('./data/products');
const Orders = require('./data/orders');
const Employees = require('./data/employees');
const Coupons = require('./data/coupons');
const Payments = require('./data/payments');
const Statistics = require('./data/statistics');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.static(path.join(__dirname, 'public')));

// ========== إنشاء حساب الأدمن تلقائياً عند بدء التشغيل ==========
async function initializeAdmin() {
  try {
    const result = await db.query(`SELECT id FROM members WHERE email = $1`, ['ts@gmail.com']);
    if (result.rows.length === 0) {
      const hash = await bcrypt.hash('ts', 12);
      await db.query(
        `INSERT INTO members (full_name, email, password_hash, is_admin) VALUES ($1, $2, $3, $4)`,
        ['TS Admin', 'ts@gmail.com', hash, true]
      );
      logger.success('تم إنشاء حساب الأدمن: ts@gmail.com / ts');
    } else {
      // تحديث كلمة المرور دائماً لضمان التوافق
      const hash = await bcrypt.hash('ts', 12);
      await db.query(`UPDATE members SET password_hash = $1 WHERE email = $2`, [hash, 'ts@gmail.com']);
      logger.success('تم التأكد من حساب الأدمن');
    }
  } catch (err) {
    logger.error('خطأ في تهيئة الأدمن: ' + err.message);
  }
}

// ========== API Routes ==========

// --- Members ---
app.post('/api/auth/register', async (req, res) => {
  try {
    const { fullName, email, password } = req.body;
    if (!fullName || !email || !password) return res.status(400).json({ error: 'جميع الحقول مطلوبة' });
    if (password.length < 6) return res.status(400).json({ error: 'كلمة المرور يجب أن تكون 6 أحرف على الأقل' });
    const user = await Members.register(fullName, email, password);
    res.json({ success: true, user });
  } catch (err) {
    if (err.code === '23505') return res.status(400).json({ error: 'البريد الإلكتروني مسجل مسبقاً' });
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'البريد وكلمة المرور مطلوبان' });
    const user = await Members.login(email, password);
    if (!user) return res.status(401).json({ error: 'بيانات الدخول غير صحيحة' });
    res.json({ success: true, user });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/members/:id', async (req, res) => {
  try {
    const user = await Members.getById(req.params.id);
    user ? res.json(user) : res.status(404).json({ error: 'غير موجود' });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.get('/api/members/:id/orders', async (req, res) => {
  try { res.json(await Members.getOrders(req.params.id)); }
  catch (err) { res.status(500).json({ error: err.message }); }
});

app.get('/api/members', async (req, res) => {
  try { res.json(await Members.getAll()); }
  catch (err) { res.status(500).json({ error: err.message }); }
});

// --- Products ---
app.get('/api/products', async (req, res) => {
  try {
    const { category, search } = req.query;
    let products;
    if (search) products = await Products.search(search);
    else if (category) products = await Products.getByCategory(category);
    else products = await Products.getAll();
    res.json(products);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.get('/api/products/discounted', async (req, res) => {
  try { res.json(await Products.getDiscounted()); }
  catch (err) { res.status(500).json({ error: err.message }); }
});

app.post('/api/products', async (req, res) => {
  try {
    const product = await Products.create(req.body);
    res.json({ success: true, product });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.put('/api/products/:id', async (req, res) => {
  try { res.json(await Products.update(req.params.id, req.body)); }
  catch (err) { res.status(500).json({ error: err.message }); }
});

app.delete('/api/products/:id', async (req, res) => {
  try { await Products.delete(req.params.id); res.json({ success: true }); }
  catch (err) { res.status(500).json({ error: err.message }); }
});

// --- Orders ---
app.post('/api/orders', async (req, res) => {
  try {
    const order = await Orders.create(req.body);
    res.json({ success: true, order });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.get('/api/orders', async (req, res) => {
  try { res.json(await Orders.getAll()); }
  catch (err) { res.status(500).json({ error: err.message }); }
});

app.get('/api/orders/:id', async (req, res) => {
  try { res.json(await Orders.getById(req.params.id)); }
  catch (err) { res.status(500).json({ error: err.message }); }
});

app.put('/api/orders/:id/status', async (req, res) => {
  try { res.json(await Orders.updateStatus(req.params.id, req.body.status)); }
  catch (err) { res.status(500).json({ error: err.message }); }
});

// --- Coupons ---
app.post('/api/coupons/validate', async (req, res) => {
  try {
    const coupon = await Coupons.validate(req.body.code);
    coupon ? res.json({ valid: true, coupon }) : res.json({ valid: false });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.get('/api/coupons', async (req, res) => {
  try { res.json(await Coupons.getAll()); }
  catch (err) { res.status(500).json({ error: err.message }); }
});

app.post('/api/coupons', async (req, res) => {
  try { res.json({ success: true, coupon: await Coupons.create(req.body.code, req.body.discountPercent) }); }
  catch (err) { res.status(500).json({ error: err.message }); }
});

app.put('/api/coupons/:id', async (req, res) => {
  try { res.json(await Coupons.update(req.params.id, req.body)); }
  catch (err) { res.status(500).json({ error: err.message }); }
});

app.delete('/api/coupons/:id', async (req, res) => {
  try { await Coupons.delete(req.params.id); res.json({ success: true }); }
  catch (err) { res.status(500).json({ error: err.message }); }
});

// --- Payments ---
app.get('/api/payments', async (req, res) => {
  try { res.json(await Payments.getActive()); }
  catch (err) { res.status(500).json({ error: err.message }); }
});

app.get('/api/payments/all', async (req, res) => {
  try { res.json(await Payments.getAll()); }
  catch (err) { res.status(500).json({ error: err.message }); }
});

app.post('/api/payments', async (req, res) => {
  try { res.json({ success: true, payment: await Payments.create(req.body.methodName, req.body.price, req.body.link) }); }
  catch (err) { res.status(500).json({ error: err.message }); }
});

app.put('/api/payments/:id', async (req, res) => {
  try { res.json(await Payments.update(req.params.id, req.body)); }
  catch (err) { res.status(500).json({ error: err.message }); }
});

app.delete('/api/payments/:id', async (req, res) => {
  try { await Payments.delete(req.params.id); res.json({ success: true }); }
  catch (err) { res.status(500).json({ error: err.message }); }
});

// --- Employees ---
app.post('/api/employees/login', async (req, res) => {
  try {
    const emp = await Employees.login(req.body.email, req.body.password);
    emp ? res.json({ success: true, employee: emp }) : res.status(401).json({ error: 'بيانات غير صحيحة' });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.get('/api/employees', async (req, res) => {
  try { res.json(await Employees.getAll()); }
  catch (err) { res.status(500).json({ error: err.message }); }
});

app.post('/api/employees', async (req, res) => {
  try {
    const emp = await Employees.create(req.body.email, req.body.password, req.body.permissions);
    res.json({ success: true, employee: emp });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.put('/api/employees/:id', async (req, res) => {
  try { res.json(await Employees.updatePermissions(req.params.id, req.body.permissions)); }
  catch (err) { res.status(500).json({ error: err.message }); }
});

app.delete('/api/employees/:id', async (req, res) => {
  try { await Employees.delete(req.params.id); res.json({ success: true }); }
  catch (err) { res.status(500).json({ error: err.message }); }
});

// --- Statistics ---
app.get('/api/statistics', async (req, res) => {
  try { res.json(await Statistics.getDashboard()); }
  catch (err) { res.status(500).json({ error: err.message }); }
});

// --- Reviews ---
app.get('/api/reviews', async (req, res) => {
  try {
    const result = await db.query(`SELECT * FROM reviews ORDER BY created_at DESC`);
    res.json(result.rows);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.post('/api/reviews', async (req, res) => {
  try {
    const { memberName, rating, comment } = req.body;
    const result = await db.query(
      `INSERT INTO reviews (member_name, rating, comment) VALUES ($1, $2, $3) RETURNING *`,
      [memberName, rating, comment]
    );
    res.json({ success: true, review: result.rows[0] });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// SPA Fallback
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Start Server
app.listen(PORT, async () => {
  logger.success(`TS Store يعمل على المنفذ ${PORT}`);
  logger.info(`http://localhost:${PORT}`);
  await initializeAdmin();
});
