/* Bir martalik sozlash:  node server/setup.cjs
   Tokenni siz o'zingiz kiritasiz, u faqat .env fayliga yoziladi. */
const readline = require('readline');
const fs = require('fs');
const path = require('path');
const API = process.env.TELEGRAM_API || 'https://api.telegram.org';
const root = path.join(__dirname, '..');
const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
const ask = (q) => new Promise((r) => rl.question(q, (a) => r(a.trim())));

(async () => {
  console.log("\n1) @BotFather da tokenni yangilang (Revoke), yangi tokenni shu yerga qo'ying.");
  const token = await ask('Bot token: ');
  const me = await fetch(`${API}/bot${token}/getMe`).then((r) => r.json()).catch(() => ({}));
  if (!me.ok) { console.log("\nToken noto'g'ri yoki internet yo'q."); process.exit(1); }
  console.log(`Bot topildi: @${me.result.username}`);

  console.log("\n2) Botni kanal/guruhga admin qiling va u yerga bitta xabar yozing. Tayyor bo'lsa Enter bosing.");
  await ask('');
  const upd = await fetch(`${API}/bot${token}/getUpdates`).then((r) => r.json()).catch(() => ({}));
  const chats = new Map();
  for (const u of upd.result || []) {
    const c = (u.channel_post || u.message || u.my_chat_member || {}).chat;
    if (c) chats.set(c.id, c.title || c.username || c.first_name || String(c.id));
  }
  let chatId;
  if (!chats.size) {
    chatId = await ask("\nHech narsa topilmadi. Kanalga xabar yozdingizmi? Bo'lmasa chat_id ni qo'lda kiriting: ");
  } else {
    const list = [...chats];
    list.forEach(([id, t], i) => console.log(`  ${i + 1}) ${t}  (${id})`));
    const n = list.length === 1 ? 1 : parseInt(await ask('Qaysi biri? Raqam: '), 10);
    chatId = String(list[n - 1]?.[0] ?? '');
  }
  if (!chatId) { console.log('chat_id yo\'q.'); process.exit(1); }

  fs.writeFileSync(path.join(root, '.env'), `TELEGRAM_BOT_TOKEN=${token}\nTELEGRAM_CHAT_ID=${chatId}\nPORT=5050\n`);
  console.log('\n.env yozildi.');

  const pj = path.join(root, 'package.json');
  if (fs.existsSync(pj)) {
    const j = JSON.parse(fs.readFileSync(pj, 'utf8'));
    if (!j.proxy) { j.proxy = 'http://localhost:5050'; fs.writeFileSync(pj, JSON.stringify(j, null, 2) + '\n'); console.log('package.json ga proxy qo\'shildi.'); }
  }
  const gi = path.join(root, '.gitignore');
  const cur = fs.existsSync(gi) ? fs.readFileSync(gi, 'utf8') : '';
  if (!/^\.env$/m.test(cur)) fs.appendFileSync(gi, '\n.env\n');

  console.log("\nTayyor. Endi 2 ta terminal oching:\n  node server/index.cjs\n  npm start   (server o'zgargani uchun avval to'xtatib qayta ishga tushiring)\n");
  rl.close();
})();
