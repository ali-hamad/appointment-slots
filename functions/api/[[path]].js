// Optional backend for Cloudflare Pages ("admin mode"). GitHub Pages ignores this folder.
//
// Bindings (Cloudflare dashboard -> your Pages project -> Settings):
//   SLOTS_KV        a KV namespace         (stores the config and the booked slots)
//   ADMIN_PASSWORD  a secret / env variable (the Provider's password)
//
// Routes (all under /api):
//   GET  /config   public   { backend: true, config: <object|null> }
//   PUT  /config   admin    replaces the saved config
//   GET  /booked   public   { backend: true, booked: ["YYYY-MM-DDTHH:MM", ...] }   (slot times only, no personal data)
//   POST /booked   admin    { slot, booked: true|false }
//   POST /login    admin    { ok: true } when the password is right

const HEADERS = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' };
const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: HEADERS });
const SLOT_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;
const MAX_CONFIG_CHARS = 700_000; // a logo data URL is the bulk of it

function safeEqual(a, b) {
  const x = String(a);
  const y = String(b);
  let diff = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) diff |= (x.charCodeAt(i) || 0) ^ (y.charCodeAt(i) || 0);
  return diff === 0;
}

async function isAdmin(request, env) {
  const given = (request.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  if (given && safeEqual(given, env.ADMIN_PASSWORD)) return true;
  await new Promise((r) => setTimeout(r, 400)); // slow down password guessing
  return false;
}

async function readBooked(env) {
  const list = await env.SLOTS_KV.get('booked', 'json');
  return Array.isArray(list) ? list.filter((s) => SLOT_RE.test(s)) : [];
}

export async function onRequest({ request, env }) {
  if (!env.SLOTS_KV) return json({ error: 'The SLOTS_KV binding is missing. See docs/deploy.md.' }, 500);
  const route = new URL(request.url).pathname.replace(/^\/api\/?/, '').replace(/\/+$/, '');
  const method = request.method;

  if (route === 'config' && method === 'GET') {
    return json({ backend: true, config: (await env.SLOTS_KV.get('config', 'json')) ?? null });
  }
  if (route === 'booked' && method === 'GET') {
    return json({ backend: true, booked: await readBooked(env) });
  }

  const known = ['config', 'booked', 'login'].includes(route);
  if (!known) return json({ error: 'Not found' }, 404);
  if (!((route === 'config' && method === 'PUT') || (route === 'booked' && method === 'POST') || (route === 'login' && method === 'POST'))) {
    return json({ error: 'Method not allowed' }, 405);
  }
  if (!env.ADMIN_PASSWORD) return json({ error: 'The ADMIN_PASSWORD variable is not set. See docs/deploy.md.' }, 500);
  if (!(await isAdmin(request, env))) return json({ error: 'Wrong password' }, 401);

  if (route === 'login') return json({ ok: true });

  let body;
  try {
    const text = await request.text();
    if (text.length > MAX_CONFIG_CHARS) return json({ error: 'Too large' }, 413);
    body = JSON.parse(text);
  } catch {
    return json({ error: 'Invalid JSON' }, 400);
  }

  if (route === 'config') {
    if (!body || typeof body !== 'object' || Array.isArray(body) || typeof body.provider !== 'object' || typeof body.schedule !== 'object') {
      return json({ error: 'That does not look like a config' }, 400);
    }
    await env.SLOTS_KV.put('config', JSON.stringify(body));
    return json({ ok: true });
  }

  // route === 'booked'
  if (!body || !SLOT_RE.test(body.slot) || typeof body.booked !== 'boolean') return json({ error: 'Expected { slot, booked }' }, 400);
  const cutoff = new Date(Date.now() - 3 * 86400000).toISOString().slice(0, 10); // drop old entries
  const set = new Set((await readBooked(env)).filter((s) => s.slice(0, 10) >= cutoff));
  if (body.booked) set.add(body.slot); else set.delete(body.slot);
  const booked = [...set].sort();
  await env.SLOTS_KV.put('booked', JSON.stringify(booked));
  return json({ ok: true, booked });
}
