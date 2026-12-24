require('dotenv').config();
const express = require('express');
const session = require('express-session');
const crypto = require('crypto');

const app = express();
const PORT = process.env.PORT || 3000;
const required = ['DISCORD_CLIENT_ID', 'DISCORD_CLIENT_SECRET', 'REDIRECT_URI', 'SESSION_SECRET'];
const missing = required.filter((key) => !process.env[key]);
if (missing.length) {
  console.error('Missing environment variables:', missing.join(', '));
  process.exit(1);
}

app.set('trust proxy', 1);
app.use(session({
  name: 'pounds.verify.sid',
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', maxAge: 10 * 60 * 1000 }
}));

app.get('/', (_req, res) => {
  res.type('html').send(`<!doctype html><html lang="th"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>POUNDS SHOP Verify</title><body style="margin:0;background:#03070d;color:white;font-family:system-ui;display:grid;place-items:center;min-height:100vh"><main style="text-align:center;padding:32px;max-width:420px"><h1>POUNDS SHOP</h1><p>ยืนยันตัวตนด้วยบัญชี Discord</p><a href="/auth/discord" style="display:inline-block;background:#087bd5;color:white;padding:14px 24px;border-radius:8px;text-decoration:none">Verify with Discord</a></main></body></html>`);
});

app.get('/auth/discord', (req, res) => {
  const state = crypto.randomBytes(24).toString('hex');
  req.session.oauthState = state;
  const params = new URLSearchParams({
    client_id: process.env.DISCORD_CLIENT_ID,
    response_type: 'code',
    redirect_uri: process.env.REDIRECT_URI,
    scope: 'identify',
    state
  });
  res.redirect(`https://discord.com/oauth2/authorize?${params.toString()}`);
});

app.get('/auth/callback', async (req, res) => {
  try {
    const { code, state, error } = req.query;
    if (error) return res.status(400).send('คุณยกเลิกการอนุญาต Discord แล้ว สามารถกลับไปลองใหม่ได้');
    if (!code || !state || !req.session.oauthState || state !== req.session.oauthState) {
      return res.status(400).send('OAuth state ไม่ถูกต้อง กรุณาเริ่ม Verify ใหม่');
    }
    delete req.session.oauthState;

    const tokenResponse = await fetch('https://discord.com/api/oauth2/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: process.env.DISCORD_CLIENT_ID,
        client_secret: process.env.DISCORD_CLIENT_SECRET,
        grant_type: 'authorization_code',
        code: String(code),
        redirect_uri: process.env.REDIRECT_URI
      })
    });
    const token = await tokenResponse.json();
    if (!tokenResponse.ok || !token.access_token) return res.status(400).send('ไม่สามารถยืนยันกับ Discord ได้ กรุณาลองใหม่');

    const userResponse = await fetch('https://discord.com/api/users/@me', {
      headers: { Authorization: `Bearer ${token.access_token}` }
    });
    const user = await userResponse.json();
    if (!userResponse.ok) return res.status(400).send('อ่านข้อมูลบัญชี Discord ไม่สำเร็จ');

    const safeName = String(user.global_name || user.username || 'Discord User').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    res.type('html').send(`<!doctype html><html lang="th"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Verify Success</title><body style="margin:0;background:#03070d;color:white;font-family:system-ui;display:grid;place-items:center;min-height:100vh"><main style="text-align:center;padding:32px"><h1>Verify Success</h1><p>ยืนยันบัญชี Discord สำเร็จ</p><h2>${safeName}</h2><p>POUNDS SHOP</p><a href="https://discord.com/app" style="color:#61bfff">กลับสู่ Discord</a></main></body></html>`);
  } catch (err) {
    console.error('OAuth callback failed:', err.message);
    res.status(500).send('เกิดข้อผิดพลาดระหว่าง Verify กรุณาลองใหม่ภายหลัง');
  }
});

app.listen(PORT, () => console.log(`POUNDS SHOP Verify running on port ${PORT}`));
