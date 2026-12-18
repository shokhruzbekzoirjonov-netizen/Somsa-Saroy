module.exports = (req, res) => res.status(200).json({
  ok: true,
  telegram: Boolean(process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_CHAT_ID),
});
