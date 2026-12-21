/* Buyurtma logikasi - kompyuterdagi server (server/index.cjs) va Vercel (api/order.js) uchun umumiy. */
const TELEGRAM_API = () => process.env.TELEGRAM_API || 'https://api.telegram.org';

/* Sozlamalarni o'qish. Nusxalashda qo'shilib qolgan "NOMI=", qo'shtirnoq, bo'sh joylar tashlab yuboriladi,
   ikkala qiymat joyi almashib qolgan bo'lsa ham topiladi. */
function telegramConfig() {
  const a = String(process.env.TELEGRAM_BOT_TOKEN || "");
  const b = String(process.env.TELEGRAM_CHAT_ID || "");
  const tokenRe = /\d{6,}:[A-Za-z0-9_-]{30,}/;
  const token = (a.match(tokenRe) || b.match(tokenRe) || [""])[0];
  const chatIn = (t) => (t.replace(tokenRe, " ").replace(/[\u2010-\u2015\u2212]/g, "-").match(/-?\d{6,}|@[A-Za-z]\w{4,}/) || [""])[0];
  return { token, chatId: chatIn(b) || chatIn(a) };
}

async function telegramGet(method, query = "") {
  const res = await fetch(`${TELEGRAM_API()}/bot${telegramConfig().token}/${method}${query}`, { signal: AbortSignal.timeout(8_000) });
  return res.json().catch(() => ({}));
}

/* Xabar yubormasdan tekshirish: token va kanal to'g'rimi? (Qiymatlarning o'zi qaytarilmaydi.) */
async function checkTelegram() {
  const { token, chatId } = telegramConfig();
  if (!token) return { telegram: false, problem: "TELEGRAM_BOT_TOKEN kiritilmagan yoki to'liq emas" };
  if (!chatId) return { telegram: false, problem: "TELEGRAM_CHAT_ID kiritilmagan yoki noto'g'ri" };
  try {
    if (!(await telegramGet("getMe")).ok) return { telegram: false, problem: "TELEGRAM_BOT_TOKEN noto'g'ri (Telegram tanimadi)" };
    if (!(await telegramGet("getChat", `?chat_id=${encodeURIComponent(chatId)}`)).ok) return { telegram: false, problem: "TELEGRAM_CHAT_ID noto'g'ri yoki bot kanalda emas" };
    return { telegram: true };
  } catch {
    return { telegram: false, problem: "Telegram bilan aloqa yo'q" };
  }
}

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
  const comment = clean(body.comment, 300);
  const delivery = body.delivery === true;
  const address = delivery ? clean(body.address, 200) : '';
  if (!name) return { error: 'Ismingizni kiriting.' };
  if (phone.replace(/\D/g, '').length < 7) return { error: "Telefon raqamini to'g'ri kiriting." };
  if (delivery && address.length < 5) return { error: "Yetkazib berish manzilini to'liq yozing." };
  if (!Array.isArray(body.items) || !body.items.length || body.items.length > 30) return { error: "Savatcha bo'sh." };
  const items = body.items.map((i) => Object(i)).map((i) => ({
    name: clean(i.name, 60),
    qty: Math.min(50, Math.max(1, parseInt(i.qty, 10) || 0)),
    price: Math.min(10_000_000, Math.max(0, Number(i.price) || 0)),
  }));
  if (items.some((i) => !i.name || !i.qty)) return { error: "Savatcha noto'g'ri." };
  return { name, phone, comment, delivery, address, items };
}

// Har 1 kg shashlikka 1 ta 1.5 L Pepsi sovg'a
const pepsiGifts = (items) => items.filter((i) => /shashlik \(1 kg\)$/i.test(i.name)).reduce((s, i) => s + i.qty, 0);

function orderMessage(o) {
  const gifts = pepsiGifts(o.items);
  const total = o.items.reduce((s, i) => s + i.qty * i.price, 0);
  const when = new Date().toLocaleString('uz-UZ', { timeZone: 'Asia/Tashkent', hour12: false });
  return [
    '🛎 <b>Yangi buyurtma — Somsa Saroy</b>',
    '',
    ...o.items.map((i) => `• ${esc(i.name)} × ${i.qty} = ${money(i.qty * i.price)}`),
    ...(gifts ? [`🎁 Sovg'a: Pepsi 1.5 L × ${gifts}`] : []),
    '',
    `💰 <b>Jami: ${money(total)}</b>`,
    `👤 ${esc(o.name)}`,
    `📞 ${esc(o.phone)}`,
    o.delivery ? `🚚 <b>Yetkazib berish:</b> ${esc(o.address)}` : '🏃 Olib ketadi',
    ...(o.comment ? [`💬 ${esc(o.comment)}`] : []),
    '',
    `<i>${esc(when)}</i>`,
  ].join('\n');
}

async function sendToTelegram(text) {
  const { token, chatId } = telegramConfig();
  if (!token || !chatId) throw new Error('Telegram: token yoki chat ID sozlanmagan');
  const res = await fetch(`${TELEGRAM_API()}/bot${token}/sendMessage`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ chat_id: chatId, text, parse_mode: 'HTML', disable_web_page_preview: true }),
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

module.exports = { handleOrder, checkTelegram };
