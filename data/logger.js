const logger = {
  info: (msg) => console.log(`\x1b[36m[INFO]\x1b[0m ${new Date().toISOString()} | ${msg}`),
  success: (msg) => console.log(`\x1b[32m[SUCCESS]\x1b[0m ${new Date().toISOString()} | ${msg}`),
  warn: (msg) => console.log(`\x1b[33m[WARN]\x1b[0m ${new Date().toISOString()} | ${msg}`),
  error: (msg) => console.log(`\x1b[31m[ERROR]\x1b[0m ${new Date().toISOString()} | ${msg}`),
  order: (orderNum) => console.log(`\x1b[35m[ORDER]\x1b[0m ${new Date().toISOString()} | طلب جديد برقم #${orderNum} تم تسجيله`),
  auth: (email, action) => console.log(`\x1b[34m[AUTH]\x1b[0m ${new Date().toISOString()} | ${action} - ${email}`),
  admin: (action) => console.log(`\x1b[31m[ADMIN]\x1b[0m ${new Date().toISOString()} | ${action}`),
};

module.exports = logger;