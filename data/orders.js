const db = require('./db');
const logger = require('./logger');
const crypto = require('crypto');

const Orders = {
  async create(data) {
    const { memberId, fullName, discordName, phone, items, subtotal, discountCode, discountAmount, total } = data;
    const purchaseCode = 'TS-' + crypto.randomBytes(4).toString('hex').toUpperCase();

    const result = await db.query(
      `INSERT INTO orders (member_id, full_name, discord_name, phone, items, subtotal, discount_code, discount_amount, total, purchase_code)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) RETURNING *`,
      [memberId, fullName, discordName, phone, JSON.stringify(items), subtotal, discountCode, discountAmount, total, purchaseCode]
    );
    logger.order(result.rows[0].order_number);
    return result.rows[0];
  },

  async getAll() {
    const result = await db.query(`SELECT * FROM orders ORDER BY created_at DESC`);
    return result.rows;
  },

  async getById(id) {
    const result = await db.query(`SELECT * FROM orders WHERE id = $1`, [id]);
    return result.rows[0] || null;
  },

  async getByMember(memberId) {
    const result = await db.query(`SELECT * FROM orders WHERE member_id = $1 ORDER BY created_at DESC`, [memberId]);
    return result.rows;
  },

  async updateStatus(id, status) {
    const result = await db.query(`UPDATE orders SET status = $1 WHERE id = $2 RETURNING *`, [status, id]);
    logger.admin(`تم تحديث حالة الطلب ${id} إلى ${status}`);
    return result.rows[0];
  }
};

module.exports = Orders;