const { checkTelegram } = require('../server/order.cjs');

module.exports = async (req, res) => {
  res.setHeader('cache-control', 'no-store');
  res.status(200).json({ ok: true, ...(await checkTelegram()) });
};
