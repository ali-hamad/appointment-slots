import test from 'node:test';
import assert from 'node:assert/strict';
import { onRequest } from '../functions/api/[[path]].js';

function makeEnv(extra = {}) {
  const store = new Map();
  return {
    store,
    ADMIN_PASSWORD: 'secret-pw',
    SLOTS_KV: {
      get: async (k, type) => (store.has(k) ? (type === 'json' ? JSON.parse(store.get(k)) : store.get(k)) : null),
      put: async (k, v) => { store.set(k, v); },
    },
    ...extra,
  };
}
const call = (env, method, path, { body, pw } = {}) => onRequest({
  env,
  request: new Request('https://site.test' + path, {
    method,
    headers: { ...(pw ? { authorization: `Bearer ${pw}` } : {}), 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  }),
});
const cfg = { provider: { name: 'A', whatsapp: '1' }, schedule: { week: {} } };

test('public reads work without a password and start empty', async () => {
  const env = makeEnv();
  assert.deepEqual(await (await call(env, 'GET', '/api/config')).json(), { backend: true, config: null });
  assert.deepEqual(await (await call(env, 'GET', '/api/booked')).json(), { backend: true, booked: [] });
});

test('writes need the right password', async () => {
  const env = makeEnv();
  assert.equal((await call(env, 'PUT', '/api/config', { body: cfg })).status, 401);
  assert.equal((await call(env, 'PUT', '/api/config', { body: cfg, pw: 'nope' })).status, 401);
  assert.equal((await call(env, 'POST', '/api/login', { pw: 'secret-pw' })).status, 200);
  assert.equal((await call(env, 'PUT', '/api/config', { body: cfg, pw: 'secret-pw' })).status, 200);
  assert.deepEqual((await (await call(env, 'GET', '/api/config')).json()).config, cfg);
});

test('config must look like a config', async () => {
  const env = makeEnv();
  for (const bad of [[], 'x', { provider: {} }, null]) {
    assert.equal((await call(env, 'PUT', '/api/config', { body: bad, pw: 'secret-pw' })).status, 400);
  }
});

test('booked slots can be added and removed, and are validated', async () => {
  const env = makeEnv();
  const slot = '2099-01-02T10:10';
  let r = await call(env, 'POST', '/api/booked', { body: { slot, booked: true }, pw: 'secret-pw' });
  assert.deepEqual((await r.json()).booked, [slot]);
  assert.deepEqual((await (await call(env, 'GET', '/api/booked')).json()).booked, [slot]);
  r = await call(env, 'POST', '/api/booked', { body: { slot, booked: false }, pw: 'secret-pw' });
  assert.deepEqual((await r.json()).booked, []);
  assert.equal((await call(env, 'POST', '/api/booked', { body: { slot: 'tomorrow', booked: true }, pw: 'secret-pw' })).status, 400);
  assert.equal((await call(env, 'POST', '/api/booked', { body: { slot, booked: 'yes' }, pw: 'secret-pw' })).status, 400);
});

test('old booked entries are cleaned up on write', async () => {
  const env = makeEnv();
  env.store.set('booked', JSON.stringify(['2020-01-01T09:00']));
  const r = await call(env, 'POST', '/api/booked', { body: { slot: '2099-01-02T10:00', booked: true }, pw: 'secret-pw' });
  assert.deepEqual((await r.json()).booked, ['2099-01-02T10:00']);
});

test('missing bindings and unknown routes give clear errors', async () => {
  assert.equal((await call({ ADMIN_PASSWORD: 'x' }, 'GET', '/api/config')).status, 500);
  assert.equal((await call(makeEnv({ ADMIN_PASSWORD: '' }), 'POST', '/api/login', { pw: 'x' })).status, 500);
  assert.equal((await call(makeEnv(), 'GET', '/api/nothing')).status, 404);
  assert.equal((await call(makeEnv(), 'DELETE', '/api/config')).status, 405);
});
