/* Buyurtma logikasi - kompyuterdagi server (server/index.cjs) va Vercel (api/order.js) uchun umumiy. */
const TELEGRAM_API = () => process.env.TELEGRAM_API || 'https://api.telegram.org';

const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const clean = (t, max) => String(t ?? '').replace(/[\u0000-\u001f]+/g, ' ').trim().slice(0, max);
const money = (n) => `${Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} so'm`;

// ---- oddiy cheklov: bir IP dan daqiqada 5 ta buyurtma
const hits = new Map();
function limited(ip) {
  const now = Date.now();
  const list = (hits.get(ip) || []).filter((t) => now - t < 60_000);
  list.push(now);
  hits.set(ip, list);
  return list.length > 5;
}

function parseOrder(body) {
  if (clean(body.website, 50)) return { honeypot: true }; // botlar to'ldiradigan yashirin maydon
  const name = clean(body.name, 60);
  const phone = clean(body.phone, 25);
  const time = clean(body.time, 10);
  const comment = clean(body.comment, 300);
  if (!name) return { error: 'Ismingizni kiriting.' };
  if (phone.replace(/\D/g, '').length < 7) return { error: "Telefon raqamini to'g'ri kiriting." };
  if (!Array.isArray(body.items) || !body.items.length || body.items.length > 30) return { error: "Savatcha bo'sh." };
  const items = body.items.map((i) => Object(i)).map((i) => ({
    name: clean(i.name, 60),
    qty: Math.min(50, Math.max(1, parseInt(i.qty, 10) || 0)),
    price: Math.min(10_000_000, Math.max(0, Number(i.price) || 0)),
  }));
  if (items.some((i) => !i.name || !i.qty)) return { error: "Savatcha noto'g'ri." };
  return { name, phone, time, comment, items };
}

function orderMessage(o) {
  const total = o.items.reduce((s, i) => s + i.qty * i.price, 0);
  const when = new Date().toLocaleString('uz-UZ', { timeZone: 'Asia/Tashkent', hour12: false });
  return [
    '🛎 <b>Yangi buyurtma — Somsa Saroy</b>',
    '',
    ...o.items.map((i) => `• ${esc(i.name)} × ${i.qty} = ${money(i.qty * i.price)}`),
    '',
    `💰 <b>Jami: ${money(total)}</b>`,
    `👤 ${esc(o.name)}`,
    `📞 ${esc(o.phone)}`,
    `🕒 Olib ketish: ${esc(o.time || 'imkon qadar tez')}`,
    ...(o.comment ? [`💬 ${esc(o.comment)}`] : []),
    '',
    `<i>${esc(when)}</i>`,
  ].join('\n');
}

async function sendToTelegram(text) {
  const res = await fetch(`${TELEGRAM_API()}/bot${process.env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ chat_id: process.env.TELEGRAM_CHAT_ID, text, parse_mode: 'HTML', disable_web_page_preview: true }),
    signal: AbortSignal.timeout(10_000),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.ok) throw new Error(`Telegram: ${data.description || res.status}`); // tokenni logga yozmaymiz
}

/* Tayyor (o'qilgan) so'rov tanasini qabul qilib, { code, body } qaytaradi */
async function handleOrder(body, ip) {
  if (limited(ip)) return { code: 429, body: { ok: false, error: "Juda ko'p urinish. Bir daqiqadan keyin qayta urinib ko'ring." } };
  if (!body || typeof body !== 'object') return { code: 400, body: { ok: false, error: "Noto'g'ri so'rov." } };
  if (JSON.stringify(body).length > 10_000) return { code: 413, body: { ok: false, error: 'Buyurtma juda katta.' } };

  const order = parseOrder(body);
  if (order.honeypot) return { code: 200, body: { ok: true } }; // botga "muvaffaqiyat" deymiz, lekin yubormaymiz
  if (order.error) return { code: 400, body: { ok: false, error: order.error } };

  try {
    await sendToTelegram(orderMessage(order));
    return { code: 200, body: { ok: true } };
  } catch (err) {
    console.error(err.message);
    return { code: 502, body: { ok: false, error: "Buyurtma yuborilmadi. Iltimos, qo'ng'iroq qiling." } };
  }
}

module.exports = { handleOrder };
