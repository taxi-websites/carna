/* eslint-disable @typescript-eslint/no-require-imports */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { createAdminSession, validAdminSession, validCredentials, ADMIN_COOKIE } = require('../lib/admin/auth.ts');
const { login, logout } = require('../lib/admin/session-handler.ts');
const { createAdminRequestsHandler } = require('../lib/admin/requests-handler.ts');
const { createRequestStore, storageConfigured } = require('../lib/account-deletion/store.ts');
const { createDeletionHandlers } = require('../lib/account-deletion/handler.ts');
const env = { ADMIN_USERNAME: 'test-admin', ADMIN_PASSWORD: 'test-password', ADMIN_SESSION_SECRET: 's'.repeat(64) };
const input = { accountType: 'driver', phone: '+15555550123', email: '', reason: 'Optional note', locale: 'en', confirmDeletion: true };
const id = 'f2421c5c-e390-46b4-aa3d-03a417b3ab97';
function environment(t, values = {}) {
  const previous = { ...process.env };
  Object.assign(process.env, env, values);
  t.after(() => { process.env = previous; });
}
function loginRequest(body, headers = {}) {
  return new Request('https://carna.example/api/admin/session', { method: 'POST', headers: { origin: 'https://carna.example', 'content-type': 'application/json', ...headers }, body: JSON.stringify(body) });
}

test('credentials are checked against server environment; missing configuration never accepts login', () => {
  assert.equal(validCredentials('test-admin', 'test-password', env), true);
  assert.equal(validCredentials('test-admin', 'wrong', env), false);
  assert.equal(validCredentials('other', 'test-password', env), false);
  assert.equal(validCredentials('', '', {}), false);
  assert.equal(validCredentials({}, 'test-password', env), false);
});

test('signed sessions reject tampering, expiry and credential rotation', () => {
  const token = createAdminSession(env, 1000);
  assert.equal(validAdminSession(token, env, 1001), true);
  assert.equal(validAdminSession(token + 'x', env, 1001), false);
  assert.equal(validAdminSession(token, env, 1000 + 8 * 60 * 60 * 1000), false);
  assert.equal(validAdminSession(token, { ...env, ADMIN_PASSWORD: 'changed' }, 1001), false);
  assert.equal(validAdminSession(token, { ...env, ADMIN_SESSION_SECRET: 'different'.repeat(8) }, 1001), false);
  assert.equal(validAdminSession('arbitrary', env), false);
});

test('login sets an HttpOnly secure session; wrong credentials and cross-origin requests fail', async (t) => {
  environment(t, { NODE_ENV: 'production' });
  const success = await login(loginRequest({ username: 'test-admin', password: 'test-password' }));
  assert.equal(success.status, 200);
  assert.match(success.headers.get('set-cookie'), /HttpOnly; SameSite=Strict; Max-Age=28800; Secure/);
  assert.doesNotMatch(await success.text(), /test-password|test-admin/);
  assert.equal((await login(loginRequest({ username: 'test-admin', password: 'bad' }))).status, 401);
  assert.equal((await login(loginRequest({}, { origin: 'https://attacker.example' }))).status, 403);
  assert.equal((await login(loginRequest({ username: 'x'.repeat(3000) }))).status, 413);
});

test('logout expires the cookie and rejects cross-origin logout', async () => {
  const response = await logout(loginRequest({}));
  assert.match(response.headers.get('set-cookie'), /Max-Age=0/);
  assert.equal((await logout(loginRequest({}, { origin: 'https://attacker.example' }))).status, 403);
});

test('unauthenticated list API cannot access storage or reveal personal data', async (t) => {
  environment(t);
  let accessed = false;
  const handler = createAdminRequestsHandler(async () => { accessed = true; return { requests: [input], cursor: null }; });
  const result = await handler(new Request('https://carna.example/api/admin/deletion-requests'));
  assert.equal(result.status, 401);
  assert.equal(accessed, false);
  assert.doesNotMatch(await result.text(), /1555555/);
});

test('authenticated list API forwards cursor and disables all response caching', async (t) => {
  environment(t);
  const token = createAdminSession();
  const handler = createAdminRequestsHandler(async (cursor) => { assert.equal(cursor, 'page-two'); return { requests: [{ ...input, requestId: id }], cursor: null }; });
  const result = await handler(new Request('https://carna.example/api/admin/deletion-requests?cursor=page-two', { headers: { cookie: `unrelated=1; ${ADMIN_COOKIE}=${token}` } }));
  assert.equal(result.status, 200);
  assert.equal(result.headers.get('cache-control'), 'no-store, private');
  assert.equal(result.headers.get('vary'), 'Cookie');
  assert.equal((await result.json()).requests[0].requestId, id);
});

test('storage failure is visible to admin and never represented as an empty inbox', async (t) => {
  environment(t);
  const result = await createAdminRequestsHandler(async () => { throw new Error('private token'); })(new Request('https://carna.example/api/admin/deletion-requests', { headers: { cookie: `${ADMIN_COOKIE}=${createAdminSession()}` } }));
  assert.equal(result.status, 503);
  assert.doesNotMatch(await result.text(), /private token/);
});

test('Blob storage saves immutable private records and reloads them through a new store instance', async (t) => {
  environment(t, { BLOB_READ_WRITE_TOKEN: 'fake-private-store-token' });
  const records = new Map();
  const sdk = {
    put: async (pathname, body, options) => {
      assert.equal(options.access, 'private'); assert.equal(options.allowOverwrite, false);
      assert.equal(pathname.includes(input.phone), false);
      records.set(pathname, body);
    },
    list: async (options) => {
      assert.equal(options.limit, 25);
      assert.equal(options.prefix, 'account-deletion/requests/');
      return { blobs: [...records.keys()].map((pathname) => ({ pathname })), hasMore: true, cursor: 'next-page' };
    },
    get: async (pathname, options) => {
      assert.equal(options.access, 'private'); assert.equal(options.useCache, false);
      return { statusCode: 200, stream: new Response(records.get(pathname)).body };
    },
  };
  const first = createRequestStore(sdk);
  await first.saveDeletionRequest(input, id, '2026-09-15T10:00:00Z');
  await first.saveDeletionRequest({ ...input, accountType: 'passenger' }, 'a2421c5c-e390-46b4-aa3d-03a417b3ab97', '2026-09-15T11:00:00Z');
  const second = createRequestStore(sdk);
  const result = await second.listDeletionRequests();
  assert.equal(result.requests.length, 2);
  assert.equal(result.requests[0].accountType, 'passenger');
  assert.equal(result.requests[1].phone, input.phone);
  assert.equal(result.cursor, 'next-page');
  assert.equal('url' in result.requests[0], false);
});

test('unconfigured storage does not fall back to ephemeral local disk', () => {
  assert.equal(storageConfigured({}), false);
  assert.equal(storageConfigured({ BLOB_STORE_ID: 'store_id', VERCEL_OIDC_TOKEN: 'token' }), true);
});

test('public intake saves before email; storage failure never yields a receipt or sends mail', async (t) => {
  t.mock.method(console, 'error', () => {});
  const order = [];
  const handler = createDeletionHandlers({ config: () => ({ ready: true, processingDays: 7 }), allow: () => true, save: async () => { order.push('save'); throw new Error('storage offline'); }, send: async () => { order.push('send'); } });
  const result = await handler.POST(new Request('https://carna.example/user-ms/v1/user/account-deletion-requests', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(input) }));
  assert.equal(result.status, 503);
  assert.equal((await result.json()).error.code, 'STORAGE_FAILED');
  assert.deepEqual(order, ['save']);
});

test('public receipt and stored request share the same reference even if email fails', async (t) => {
  t.mock.method(console, 'error', () => {});
  let stored;
  const order = [];
  const handler = createDeletionHandlers({ config: () => ({ ready: true, processingDays: 7 }), allow: () => true,
    save: async (request, requestId) => { stored = { ...request, requestId }; order.push('save'); },
    send: async () => { order.push('send'); throw new Error('SMTP unavailable'); },
  });
  const result = await handler.POST(new Request('https://carna.example/user-ms/v1/user/account-deletion-requests', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(input) }));
  assert.equal(result.status, 202);
  assert.equal((await result.json()).data.requestId, stored.requestId);
  assert.deepEqual(order, ['save', 'send']);
});
