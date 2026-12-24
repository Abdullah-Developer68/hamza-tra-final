/**
 * End-to-end API test. Needs a running server and database:
 *   npm start            (in one terminal)
 *   npm run test:api     (in another; set API_URL if the port is not 8081)
 * It creates two throwaway accounts and deletes them at the end.
 */
import assert from 'node:assert/strict';
import { after, test } from 'node:test';

const BASE = process.env.API_URL ?? 'http://localhost:8081';
const run = Date.now().toString(36);
const tokens: Record<string, string> = {};

async function call(method: string, path: string, { as, body }: { as?: string; body?: unknown } = {}) {
  const response = await fetch(`${BASE}/api${path}`, {
    method,
    headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...(as ? { Authorization: `Bearer ${tokens[as]}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: response.status, data: response.status === 204 ? null : await response.json() };
}
const account = (who: string) => ({ name: `Test ${who}`, email: `test-${who}-${run}@example.com`, password: 'correct horse 42' });

after(async () => {
  for (const who of ['a', 'b']) if (tokens[who]) await call('DELETE', '/me', { as: who });
});

let productId = '';
let privateId = '';

test('health check reaches the database', async () => {
  assert.deepEqual((await call('GET', '/health')).data, { ok: true });
});

test('sign-up validates input and refuses duplicates', async () => {
  assert.equal((await call('POST', '/auth/sign-up', { body: { ...account('a'), password: 'short' } })).status, 400);
  assert.equal((await call('POST', '/auth/sign-up', { body: { ...account('a'), email: 'nope' } })).status, 400);
  for (const who of ['a', 'b']) {
    const r = await call('POST', '/auth/sign-up', { body: account(who) });
    assert.equal(r.status, 200);
    tokens[who] = r.data.token;
  }
  assert.equal((await call('POST', '/auth/sign-up', { body: { ...account('a'), email: account('a').email.toUpperCase() } })).status, 409);
});

test('sign-in accepts the right password only', async () => {
  const { email, password } = account('a');
  assert.equal((await call('POST', '/auth/sign-in', { body: { email, password: 'wrong password' } })).status, 401);
  assert.equal((await call('POST', '/auth/sign-in', { body: { email: 'nobody@example.com', password } })).status, 401);
  assert.equal((await call('POST', '/auth/sign-in', { body: { email, password } })).status, 200);
});

test('demo sign-in opens a ready-made account that no password can open', async () => {
  const [first, second] = await Promise.all([call('POST', '/auth/demo'), call('POST', '/auth/demo')]);
  assert.equal(first.status, 200);
  assert.equal(second.status, 200);
  tokens.demo = first.data.token;
  const me = (await call('GET', '/me', { as: 'demo' })).data;
  assert.equal(me.user.email, 'demo@example.com');
  assert.ok(me.profile, 'demo skips onboarding');
  assert.equal((await call('POST', '/auth/sign-up', { body: { ...account('x'), email: 'Demo@Example.com' } })).status, 409);
  assert.equal((await call('POST', '/auth/sign-in', { body: { email: 'demo@example.com', password: 'demo' } })).status, 401);
  await call('POST', '/auth/sign-out', { as: 'demo' });
});

test('every private route rejects anonymous requests', async () => {
  const id = '00000000-0000-4000-8000-000000000000';
  const routes = [
    ['GET', '/me'], ['DELETE', '/me'], ['PUT', '/profile'], ['GET', '/products'], ['POST', '/products'], ['GET', '/products/barcode/12345678'],
    ['GET', `/products/${id}/alternatives`], ['POST', `/products/${id}/explain`], ['GET', '/checks'], ['POST', '/checks'], ['DELETE', '/checks'],
    ['GET', '/saved'], ['PUT', `/saved/${id}`], ['DELETE', `/saved/${id}`], ['GET', '/compare'],
  ];
  const results = await Promise.all(routes.map(([m, p]) => call(m, p)));
  results.forEach((r, i) => assert.equal(r.status, 401, routes[i].join(' ')));
});

test('profile is required, validated and saved', async () => {
  const product = (await call('GET', '/products?category=moisturizer', { as: 'a' })).data[0];
  assert.equal((await call('POST', '/checks', { as: 'a', body: { productId: product.id } })).status, 409);
  assert.equal((await call('PUT', '/profile', { as: 'a', body: { skinType: 'scaly', concerns: [], sensitivities: [], customSensitivities: [] } })).status, 400);
  const profile = { skinType: 'sensitive', concerns: ['dryness', 'redness'], sensitivities: ['fragrance'], customSensitivities: ['Lanolin'] };
  assert.equal((await call('PUT', '/profile', { as: 'a', body: profile })).status, 200);
  assert.deepEqual((await call('GET', '/me', { as: 'a' })).data.profile, profile);
  await call('PUT', '/profile', { as: 'b', body: { ...profile, sensitivities: [] } });
});

test('many requests at once all finish', async () => {
  // Guards the pooler setting in src/server/db/index.ts: with pipelining on, this never returns.
  const all = Promise.all(Array.from({ length: 15 }, () => call('GET', '/me', { as: 'a' })));
  const timeout = new Promise<never>((_, reject) => setTimeout(() => reject(new Error('requests hung')), 25_000).unref());
  for (const r of await Promise.race([all, timeout])) assert.equal(r.status, 200);
});

test('barcode lookup and check', async () => {
  const found = await call('GET', '/products/barcode/3337875597197', { as: 'a' });
  assert.equal(found.status, 200);
  assert.equal(found.data.brand, 'CeraVe');
  productId = found.data.id;
  assert.equal((await call('GET', '/products/barcode/abc', { as: 'a' })).status, 400);
  const check = (await call('POST', '/checks', { as: 'a', body: { productId } })).data;
  assert.notEqual(check.analysis.verdict, 'unknown');
  assert.equal(check.saved, false);
});

test('search handles matches and wildcard characters', async () => {
  const hits = (await call('GET', '/products?q=cerave', { as: 'a' })).data;
  assert.ok(hits.length > 5 && hits.every((p: any) => /cerave/i.test(p.brand + p.name)));
  assert.equal((await call('GET', '/products?q=%25%25', { as: 'a' })).data.length, 0);
});

test('typed-in products are analyzed and stay private', async () => {
  const body = { name: 'Rose Cream', brand: 'Homemade', category: 'moisturizer', ingredientsText: 'Aqua, Glycerin, Parfum, Linalool, Lanolin' };
  assert.equal((await call('POST', '/products', { as: 'a', body: { ...body, ingredientsText: 'just one thing' } })).status, 400);
  privateId = (await call('POST', '/products', { as: 'a', body })).data.id;
  const { analysis } = (await call('POST', '/checks', { as: 'a', body: { productId: privateId } })).data;
  assert.equal(analysis.verdict, 'avoid');
  assert.deepEqual([...new Set(analysis.sensitivityMatches.map((m: any) => m.sensitivity))].sort(), ['Fragrance', 'Lanolin']);

  assert.equal((await call('POST', '/checks', { as: 'b', body: { productId: privateId } })).status, 404);
  assert.equal((await call('PUT', `/saved/${privateId}`, { as: 'b' })).status, 404);
  assert.equal((await call('GET', `/compare?ids=${privateId},${productId}`, { as: 'b' })).status, 404);
  assert.equal((await call('GET', '/products?q=rose%20cream', { as: 'b' })).data.some((p: any) => p.id === privateId), false);
});

test('alternatives never include something the user avoids', async () => {
  const alternatives = (await call('GET', `/products/${privateId}/alternatives`, { as: 'a' })).data;
  assert.ok(alternatives.length > 0);
  await Promise.all(
    alternatives.map(async (alt: any) => {
      const { analysis } = (await call('POST', '/checks', { as: 'b', body: { productId: alt.product.id } })).data;
      assert.ok(!analysis.ingredients.some((i: any) => /parfum|fragrance|linalool|lanolin/i.test(i.name)), alt.product.name);
    }),
  );
});

test('explanation leads with the sensitivity', async () => {
  const r = await call('POST', `/products/${privateId}/explain`, { as: 'a' });
  assert.equal(r.status, 200);
  assert.match(r.data.text, /avoid/i);
  assert.ok(['ai', 'rules'].includes(r.data.source));
});

test('save, compare, history and counts', async () => {
  for (const id of [productId, privateId]) assert.equal((await call('PUT', `/saved/${id}`, { as: 'a' })).status, 204);
  await call('PUT', `/saved/${productId}`, { as: 'a' });
  assert.equal((await call('GET', '/saved', { as: 'a' })).data.length, 2);
  assert.equal((await call('GET', `/compare?ids=${productId},${privateId}`, { as: 'a' })).data.length, 2);
  assert.equal((await call('GET', `/compare?ids=${productId}`, { as: 'a' })).status, 400);
  await call('POST', '/checks', { as: 'a', body: { productId } });
  assert.equal((await call('GET', '/checks', { as: 'a' })).data.length, 2, 'reopening a product must not repeat it');
  assert.deepEqual((await call('GET', '/me', { as: 'a' })).data.counts, { checksThisMonth: 2, saved: 2 });
  await call('DELETE', `/saved/${privateId}`, { as: 'a' });
  assert.equal((await call('GET', '/saved', { as: 'a' })).data.length, 1);
  await call('DELETE', '/checks', { as: 'a' });
  assert.equal((await call('GET', '/checks', { as: 'a' })).data.length, 0);
});

test('signing out ends that session, and deleting an account ends all of them', async () => {
  const { email, password } = account('a');
  tokens.extra = (await call('POST', '/auth/sign-in', { body: { email, password } })).data.token;
  assert.equal((await call('POST', '/auth/sign-out', { as: 'extra' })).status, 204);
  assert.equal((await call('GET', '/me', { as: 'extra' })).status, 401);
  assert.equal((await call('DELETE', '/me', { as: 'a' })).status, 204);
  assert.equal((await call('GET', '/me', { as: 'a' })).status, 401);
  assert.equal((await call('POST', '/auth/sign-in', { body: { email, password } })).status, 401);
});
