SOMSA SAROY — buyurtmalar Telegram kanaliga

1) @BotFather -> /mybots -> botingiz -> API Token -> Revoke current token (yangi token oling).
2) Botni yopiq kanalga ADMIN qiling (Post messages huquqi bilan).
3) Kanalga biror post yozing, brauzerda oching:
   https://api.telegram.org/bot<TOKEN>/getUpdates
   "channel_post" -> "chat" -> "id" (-100... bilan boshlanadi) — bu TELEGRAM_CHAT_ID.
4) Loyiha ildizida .env yarating (.env.example dan nusxa):
   TELEGRAM_BOT_TOKEN=yangi_token
   TELEGRAM_CHAT_ID=-100xxxxxxxxxx
   PORT=5050
5) Ishga tushirish (2 ta terminal):
   node server/index.cjs
   npm start        (package.json ga:  "proxy": "http://localhost:5050"  qo'shing)
6) Production: npm run build, so'ng  node server/index.cjs  — sayt ham, API ham 5050 portda.
7) Doim yoqiq turishi:  npm run autostart:on   (Windows'ga kirganda o'zi yoqiladi, to'xtasa qayta yoqiladi)
   O'chirish:           npm run autostart:off
   Loglar:              server\logs\server.log
   Saytni o'zgartirgandan keyin:  npm run build   (server yangi build'ni o'zi ko'rsatadi)
.env faylini hech qachon GitHub ga yuklamang.


VERCEL (kompyutersiz 24/7):
1) npx vercel login
2) npx vercel
3) Vercel -> Settings -> Environment Variables: TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID
4) npx vercel --prod
5) Vercel -> Settings -> Domains: domeningizni ulang.
