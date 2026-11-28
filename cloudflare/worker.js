// Cloudflare Worker: player accounts API for Tắm Heo Nông Trại (game hosted on GitHub Pages).
// Paste this whole file into a Worker and bind a KV namespace under the variable name GAME_KV.
//   POST   /api/login    {name, password, remember} -> {token, name, data, created}
//   GET    /api/data     (Bearer token)             -> {name, data}
//   PUT    /api/data     (Bearer token) {data}      -> {ok}
//   DELETE /api/session  (Bearer token)             -> {ok}
//   GET    /api/health                              -> {ok: <storage configured>}
const enc = new TextEncoder();
const ALLOWED = ['https://luong-hoang-phuc.github.io'];
let CORS = {};
const json = (o, status = 200) => new Response(JSON.stringify(o), {
  status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...CORS },
});
const hex = (buf) => [...new Uint8Array(buf)].map((x) => x.toString(16).padStart(2, '0')).join('');
const randomHex = (bytes) => hex(crypto.getRandomValues(new Uint8Array(bytes)));

async function hashPassword(password, salt) {
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(salt), iterations: 100000 }, key, 256);
  return hex(bits);
}
function sameString(a, b) {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}
async function authenticate(request, kv) {
  const m = (request.headers.get('authorization') || '').match(/^Bearer ([a-f0-9]{64})$/);
  if (!m) return null;
  const key = await kv.get('tok:' + m[1]);
  return key ? { key, token: m[1] } : null;
}

async function handle(request, env, route) {
  const kv = env.GAME_KV;
  const method = request.method;

  if (route === 'health') return json({ ok: !!kv });
  if (!kv) return json({ error: 'storage-not-configured' }, 503);

  if (route === 'login' && method === 'POST') {
    let body;
    try { body = await request.json(); } catch { return json({ error: 'bad-json' }, 400); }
    const name = String(body.name || '').trim().replace(/\s+/g, ' ').slice(0, 24);
    const password = String(body.password || '');
    if (!name || !password || password.length > 64) return json({ error: 'invalid' }, 400);
    const userKey = 'user:' + name.toLowerCase();
    let user = await kv.get(userKey, 'json');
    let created = false;
    if (user) {
      if (!sameString(await hashPassword(password, user.salt), user.hash)) return json({ error: 'wrong-password' }, 401);
    } else {
      const salt = randomHex(16);
      user = { name, salt, hash: await hashPassword(password, salt), data: null, created: Date.now() };
      await kv.put(userKey, JSON.stringify(user));
      created = true;
    }
    const token = randomHex(32);
    await kv.put('tok:' + token, name.toLowerCase(), { expirationTtl: body.remember ? 60 * 60 * 24 * 180 : 60 * 60 * 24 * 2 });
    return json({ token, name: user.name, data: user.data, created });
  }

  if (route === 'data') {
    const auth = await authenticate(request, kv);
    if (!auth) return json({ error: 'unauthorized' }, 401);
    const userKey = 'user:' + auth.key;
    const user = await kv.get(userKey, 'json');
    if (!user) return json({ error: 'unauthorized' }, 401);
    if (method === 'GET') return json({ name: user.name, data: user.data });
    if (method === 'PUT') {
      const text = await request.text();
      if (text.length > 16000) return json({ error: 'too-large' }, 413);
      let body;
      try { body = JSON.parse(text); } catch { return json({ error: 'bad-json' }, 400); }
      if (!body || typeof body.data !== 'object' || body.data === null) return json({ error: 'invalid' }, 400);
      user.data = body.data;
      user.updated = Date.now();
      await kv.put(userKey, JSON.stringify(user));
      return json({ ok: true });
    }
  }

  if (route === 'session' && method === 'DELETE') {
    const auth = await authenticate(request, kv);
    if (auth) await kv.delete('tok:' + auth.token);
    return json({ ok: true });
  }

  return json({ error: 'not-found' }, 404);
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get('origin') || '';
    CORS = ALLOWED.includes(origin) || origin.startsWith('http://localhost')
      ? { 'access-control-allow-origin': origin, 'access-control-allow-methods': 'GET,POST,PUT,DELETE,OPTIONS',
          'access-control-allow-headers': 'content-type,authorization', 'access-control-max-age': '86400', vary: 'origin' }
      : {};
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
    const path = new URL(request.url).pathname.replace(/^\/+/, '');
    if (!path.startsWith('api/')) return json({ error: 'not-found' }, 404);
    return handle(request, env, path.slice(4));
  },
};
