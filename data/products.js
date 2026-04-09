const db = require('./db');
const logger = require('./logger');

const Products = {
  async create(data) {
    const { name, description, features, price, imageUrl, category, isDiscount, discountPercent, discountDays } = data;
    let discountStart = null;
    if (isDiscount) discountStart = new Date();

    const result = await db.query(
      `INSERT INTO products (name, description, features, price, image_url, category, is_discount, discount_percent, discount_days, discount_start)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) RETURNING *`,
      [name, description, features || [], price, imageUrl, category, isDiscount || false, discountPercent || 0, discountDays || 0, discountStart]
    );
    logger.admin(`تم إضافة منتج: ${name}`);
    return result.rows[0];
  },

  async update(id, data) {
    const fields = [];
    const values = [];
    let i = 1;
    for (const [key, val] of Object.entries(data)) {
      const col = key.replace(/([A-Z])/g, '_$1').toLowerCase();
      fields.push(`${col} = $${i}`);
      values.push(val);
      i++;
    }
    values.push(id);
    const result = await db.query(
      `UPDATE products SET ${fields.join(', ')} WHERE id = $${i} RETURNING *`, values
    );
    logger.admin(`تم تحديث منتج: ${id}`);
    return result.rows[0];
  },

  async delete(id) {
    await db.query(`DELETE FROM products WHERE id = $1`, [id]);
    logger.admin(`تم حذف منتج: ${id}`);
  },

  async getAll() {
    const result = await db.query(`SELECT * FROM products ORDER BY created_at DESC`);
    return result.rows.map(p => {
      let finalPrice = parseFloat(p.price);
      if (p.is_discount && p.discount_start) {
        const now = new Date();
        const end = new Date(p.discount_start);
        end.setDate(end.getDate() + (p.discount_days || 0));
        if (now <= end) {
          finalPrice = finalPrice - (finalPrice * (p.discount_percent / 100));
        }
      }
      return { ...p, finalPrice: finalPrice.toFixed(2) };
    });
  },

  async getByCategory(category) {
    const result = await db.query(`SELECT * FROM products WHERE category = $1 ORDER BY created_at DESC`, [category]);
    return result.rows.map(p => {
      let finalPrice = parseFloat(p.price);
      if (p.is_discount && p.discount_start) {
        const now = new Date();
        const end = new Date(p.discount_start);
        end.setDate(end.getDate() + (p.discount_days || 0));
        if (now <= end) {
          finalPrice = finalPrice - (finalPrice * (p.discount_percent / 100));
        }
      }
      return { ...p, finalPrice: finalPrice.toFixed(2) };
    });
  },

  async getDiscounted() {
    const result = await db.query(`SELECT * FROM products WHERE is_discount = true ORDER BY created_at DESC`);
    return result.rows.filter(p => {
      if (!p.discount_start) return false;
      const now = new Date();
      const end = new Date(p.discount_start);
      end.setDate(end.getDate() + (p.discount_days || 0));
      return now <= end;
    }).map(p => {
      let finalPrice = parseFloat(p.price) - (parseFloat(p.price) * (p.discount_percent / 100));
      return { ...p, finalPrice: finalPrice.toFixed(2) };
    });
  },

  async search(query) {
    const result = await db.query(
      `SELECT * FROM products WHERE name ILIKE $1 OR description ILIKE $1 ORDER BY created_at DESC`,
      [`%${query}%`]
    );
    return result.rows;
  }
};

module.exports = Products;