const db = require('./db');

const Statistics = {
  async getDashboard() {
    const totalMembers = await db.query(`SELECT COUNT(*) FROM members WHERE is_admin = false`);
    const totalOrders = await db.query(`SELECT COUNT(*) FROM orders`);
    const totalRevenue = await db.query(`SELECT COALESCE(SUM(total), 0) FROM orders WHERE status != 'cancelled'`);
    const totalProducts = await db.query(`SELECT COUNT(*) FROM products`);
    const pendingOrders = await db.query(`SELECT COUNT(*) FROM orders WHERE status = 'pending'`);
    const completedOrders = await db.query(`SELECT COUNT(*) FROM orders WHERE status = 'completed'`);
    const recentOrders = await db.query(`SELECT * FROM orders ORDER BY created_at DESC LIMIT 5`);

    const monthlyRevenue = await db.query(`
      SELECT TO_CHAR(created_at, 'YYYY-MM') as month, SUM(total) as revenue, COUNT(*) as orders
      FROM orders WHERE status != 'cancelled'
      GROUP BY TO_CHAR(created_at, 'YYYY-MM') ORDER BY month DESC LIMIT 6
    `);

    const categorySales = await db.query(`
      SELECT 
        CASE WHEN items::jsonb->0->>'category' = 'maps' THEN 'مابات' ELSE 'سيارات' END as category,
        COUNT(*) as sales
      FROM orders GROUP BY category
    `);

    return {
      totalMembers: parseInt(totalMembers.rows[0].count),
      totalOrders: parseInt(totalOrders.rows[0].count),
      totalRevenue: parseFloat(totalRevenue.rows[0].sum),
      totalProducts: parseInt(totalProducts.rows[0].count),
      pendingOrders: parseInt(pendingOrders.rows[0].count),
      completedOrders: parseInt(completedOrders.rows[0].count),
      recentOrders: recentOrders.rows,
      monthlyRevenue: monthlyRevenue.rows,
      categorySales: categorySales.rows
    };
  }
};

module.exports = Statistics;