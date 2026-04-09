const db = require('./db');
const logger = require('./logger');

const Payments = {
  async create(methodName, price, link) {
    const result = await db.query(
      `INSERT INTO payments (method_name, price, link) VALUES ($1, $2, $3) RETURNING *`,
      [methodName, price, link]
    );
    logger.admin(`تم إضافة طريقة دفع: ${methodName}`);
    return result.rows[0];
  },

  async getAll() {
    const result = await db.query(`SELECT * FROM payments ORDER BY created_at DESC`);
    return result.rows;
  },

  async getActive() {
    const result = await db.query(`SELECT * FROM payments WHERE is_active = true ORDER BY price ASC`);
    return result.rows;
  },

  async update(id, data) {
    const result = await db.query(
      `UPDATE payments SET method_name = $1, price = $2, link = $3 WHERE id = $4 RETURNING *`,
      [data.methodName, data.price, data.link, id]
    );
    return result.rows[0];
  },

  async delete(id) {
    await db.query(`DELETE FROM payments WHERE id = $1`, [id]);
    logger.admin(`تم حذف طريقة دفع: ${id}`);
  },

  async toggleActive(id) {
    const result = await db.query(
      `UPDATE payments SET is_active = NOT is_active WHERE id = $1 RETURNING *`, [id]
    );
    return result.rows[0];
  }
};

module.exports = Payments;