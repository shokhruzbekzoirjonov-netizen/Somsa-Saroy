// Vercel funksiyasi: POST /api/order -> Telegram
// TELEGRAM_BOT_TOKEN va TELEGRAM_CHAT_ID Vercel -> Settings -> Environment Variables da kiritiladi.
const { handleOrder } = require('../server/order.cjs');

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ ok: false });
  if (!process.env.TELEGRAM_BOT_TOKEN || !process.env.TELEGRAM_CHAT_ID) {
    console.error('XATO: TELEGRAM_BOT_TOKEN / TELEGRAM_CHAT_ID sozlanmagan.');
    return res.status(502).json({ ok: false, error: "Buyurtma yuborilmadi. Iltimos, qo'ng'iroq qiling." });
  }
  const ip = req.headers['x-forwarded-for']?.split(',')[0].trim() || req.socket?.remoteAddress;
  let body = null;
  try { body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body; } catch { /* 400 */ }
  const result = await handleOrder(body, ip);
  return res.status(result.code).json(result.body);
};
