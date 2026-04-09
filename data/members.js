const db = require('./db');
const bcrypt = require('bcrypt');
const logger = require('./logger');

const SALT_ROUNDS = 12;

const Members = {
  async register(fullName, email, password) {
    const hash = await bcrypt.hash(password, SALT_ROUNDS);
    const result = await db.query(
      `INSERT INTO members (full_name, email, password_hash) VALUES ($1, $2, $3) RETURNING id, full_name, email, is_admin, created_at`,
      [fullName, email, hash]
    );
    logger.auth(email, 'تسجيل حساب جديد');
    return result.rows[0];
  },

  async login(email, password) {
    const result = await db.query(`SELECT * FROM members WHERE email = $1`, [email]);
    if (result.rows.length === 0) return null;
    const user = result.rows[0];
    const match = await bcrypt.compare(password, user.password_hash);
    if (!match) return null;
    logger.auth(email, 'تسجيل دخول ناجح');
    return { id: user.id, fullName: user.full_name, email: user.email, isAdmin: user.is_admin };
  },

  async getById(id) {
    const result = await db.query(
      `SELECT id, full_name, email, is_admin, created_at FROM members WHERE id = $1`, [id]
    );
    return result.rows[0] || null;
  },

  async getAll() {
    const result = await db.query(
      `SELECT id, full_name, email, is_admin, created_at FROM members ORDER BY created_at DESC`
    );
    return result.rows;
  },

  async getOrders(id) {
    const result = await db.query(
      `SELECT * FROM orders WHERE member_id = $1 ORDER BY created_at DESC`, [id]
    );
    return result.rows;
  }
};

module.exports = Members;