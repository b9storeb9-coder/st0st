const db = require('./db');
const logger = require('./logger');

const Coupons = {
  async create(code, discountPercent) {
    const result = await db.query(
      `INSERT INTO coupons (code, discount_percent) VALUES ($1, $2) RETURNING *`,
      [code.toUpperCase(), discountPercent]
    );
    logger.admin(`تم إضافة كود خصم: ${code}`);
    return result.rows[0];
  },

  async validate(code) {
    const result = await db.query(
      `SELECT * FROM coupons WHERE code = $1 AND is_active = true`, [code.toUpperCase()]
    );
    if (result.rows.length === 0) return null;
    logger.info(`تم استخدام كود خصم: ${code}`);
    return result.rows[0];
  },

  async getAll() {
    const result = await db.query(`SELECT * FROM coupons ORDER BY created_at DESC`);
    return result.rows;
  },

  async update(id, data) {
    const result = await db.query(
      `UPDATE coupons SET code = $1, discount_percent = $2 WHERE id = $3 RETURNING *`,
      [data.code.toUpperCase(), data.discount_percent, id]
    );
    return result.rows[0];
  },

  async delete(id) {
    await db.query(`DELETE FROM coupons WHERE id = $1`, [id]);
    logger.admin(`تم حذف كود خصم: ${id}`);
  },

  async toggleActive(id) {
    const result = await db.query(
      `UPDATE coupons SET is_active = NOT is_active WHERE id = $1 RETURNING *`, [id]
    );
    return result.rows[0];
  }
};

module.exports = Coupons;