/* Somsa Saroy — buyurtmalarni Telegram kanaliga yetkazuvchi kichik server.
   Hech qanday paket kerak emas (Node 18+). Token faqat shu serverda, .env faylida turadi.

   Ishga tushirish:   node server/index.cjs
   Sozlama (.env):    TELEGRAM_BOT_TOKEN=...   TELEGRAM_CHAT_ID=-100...   PORT=5050 */
const http = require('http');
const fs = require('fs');
const path = require('path');
const { handleOrder } = require('./order.cjs');

// ---- .env ni o'qish (dotenv shart emas)
try {
  for (const line of fs.readFileSync(path.join(__dirname, '..', '.env'), 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (m && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^['"]|['"]$/g, '');
  }
} catch { /* .env yo'q bo'lsa, muhit o'zgaruvchilaridan foydalanamiz */ }

const { TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID, ALLOWED_ORIGIN } = process.env;
const PORT = Number(process.env.PORT) || 5050;
const BUILD_DIR = path.join(__dirname, '..', 'build');

if (!TELEGRAM_BOT_TOKEN || !TELEGRAM_CHAT_ID) {
  console.error('XATO: .env faylida TELEGRAM_BOT_TOKEN va TELEGRAM_CHAT_ID bo\'lishi kerak.');
  process.exit(1);
}

const json = (res, code, obj) => {
  res.writeHead(code, { 'content-type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(obj));
};

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.txt': 'text/plain', '.map': 'application/json' };
function serveStatic(req, res) {
  if (!fs.existsSync(BUILD_DIR)) return json(res, 404, { ok: false, error: 'Topilmadi' });
  const url = decodeURIComponent(req.url.split('?')[0]);
  let file = path.join(BUILD_DIR, path.normalize(url).replace(/^(\.\.[\/\\])+/, ''));
  if (!file.startsWith(BUILD_DIR) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(BUILD_DIR, 'index.html');
  res.writeHead(200, { 'content-type': MIME[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
}

http.createServer(async (req, res) => {
  if (ALLOWED_ORIGIN) {
    res.setHeader('access-control-allow-origin', ALLOWED_ORIGIN);
    res.setHeader('access-control-allow-headers', 'content-type');
  }
  if (req.method === 'OPTIONS') { res.writeHead(204); return res.end(); }
  if (req.url === '/api/health') return json(res, 200, { ok: true });

  if (req.url === '/api/order' && req.method === 'POST') {
    const ip = req.headers['x-forwarded-for']?.split(',')[0].trim() || req.socket.remoteAddress;
    let raw = '';
    for await (const chunk of req) {
      raw += chunk;
      if (raw.length > 10_000) return json(res, 413, { ok: false, error: 'Buyurtma juda katta.' });
    }
    let body = null;
    try { body = JSON.parse(raw); } catch { /* handleOrder 400 qaytaradi */ }
    const result = await handleOrder(body, ip);
    return json(res, result.code, result.body);
  }

  if (req.method === 'GET') return serveStatic(req, res);
  json(res, 404, { ok: false });
}).listen(PORT, () => console.log(`Server ishga tushdi: http://localhost:${PORT}`));
