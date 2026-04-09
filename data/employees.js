const db = require('./db');
const bcrypt = require('bcrypt');
const logger = require('./logger');

const SALT_ROUNDS = 12;

const Employees = {
  async create(email, password, permissions) {
    const hash = await bcrypt.hash(password, SALT_ROUNDS);
    const result = await db.query(
      `INSERT INTO employees (email, password_hash, permissions) VALUES ($1, $2, $3) RETURNING id, email, permissions, created_at`,
      [email, hash, JSON.stringify(permissions)]
    );
    logger.admin(`تم إضافة موظف: ${email}`);
    return result.rows[0];
  },

  async login(email, password) {
    const result = await db.query(`SELECT * FROM employees WHERE email = $1`, [email]);
    if (result.rows.length === 0) return null;
    const emp = result.rows[0];
    const match = await bcrypt.compare(password, emp.password_hash);
    return match ? { id: emp.id, email: emp.email, permissions: emp.permissions } : null;
  },

  async getAll() {
    const result = await db.query(`SELECT id, email, permissions, created_at FROM employees ORDER BY created_at DESC`);
    return result.rows;
  },

  async updatePermissions(id, permissions) {
    const result = await db.query(
      `UPDATE employees SET permissions = $1 WHERE id = $2 RETURNING *`,
      [JSON.stringify(permissions), id]
    );
    logger.admin(`تم تحديث صلاحيات الموظف: ${id}`);
    return result.rows[0];
  },

  async delete(id) {
    await db.query(`DELETE FROM employees WHERE id = $1`, [id]);
    logger.admin(`تم حذف موظف: ${id}`);
  }
};

module.exports = Employees;