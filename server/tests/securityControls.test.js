import assert from 'node:assert/strict';
import { EventEmitter, once } from 'node:events';
import { test } from 'node:test';
import express from 'express';
import cookieParser from 'cookie-parser';
import jwt from 'jsonwebtoken';
import { serveImageProxy } from '../services/imageProxy.js';
import { createSessionMiddleware } from '../middlewares/authMiddleware.js';
import { requireAdmin } from '../middlewares/requireAdmin.js';
import { createQuotesRouter } from '../routes/quotes.js';
import { createProductRouter } from '../routes/productos.js';
import { createImagenRouter } from '../routes/imagenes.js';
import { postgresOptions } from '../config/postgres.js';
import { validatePartialImagen } from '../schemas/imagenes.js';
import { AuthModel } from '../models/Postgres/authModel.js';

class ImageResponse extends EventEmitter {
  headers = new Map();
  statusCode = 200;

  setHeader(name, value) { this.headers.set(name, value); }
  end(body) { this.body = body; }
}

test('proxy serves permitted raster images and rejects unapproved content and redirects', async (t) => {
  const request = { query: { url: 'https://bassari.eu/catalogue/photo.png' } };
  const requestImage = t.mock.method(globalThis, 'fetch');
  requestImage.mock.mockImplementationOnce(async () => {
    return new Response(Buffer.from([137, 80, 78, 71]), { headers: { 'Content-Type': 'image/png' } });
  });
  requestImage.mock.mockImplementationOnce(async () => {
    return new Response(null, { status: 302, headers: { Location: 'https://www.bassari.eu/photo.png' } });
  }, 1);
  requestImage.mock.mockImplementationOnce(async () => {
    return new Response('upstream error page', { headers: { 'Content-Type': 'text/html' } });
  }, 2);

  const image = new ImageResponse();
  await serveImageProxy(request, image);
  assert.equal(image.statusCode, 200);
  assert.equal(image.headers.get('Content-Type'), 'image/png');
  assert.equal(image.headers.get('X-Content-Type-Options'), 'nosniff');

  const redirect = new ImageResponse();
  await serveImageProxy(request, redirect);
  assert.equal(redirect.statusCode, 502);
  assert.equal(requestImage.mock.calls[1].arguments[1].redirect, 'manual');

  const wrongFormat = new ImageResponse();
  await serveImageProxy(request, wrongFormat);
  assert.equal(wrongFormat.statusCode, 415);

  const external = new ImageResponse();
  await serveImageProxy({ query: { url: 'https://example.test/photo.png' } }, external);
  assert.equal(external.statusCode, 400);
  assert.equal(requestImage.mock.callCount(), 3);
});

test('sensitive writes require an active administrator with the current database role', async (t) => {
  const secret = 'local-test-key-used-only-for-this-test';
  const previousSecret = process.env.JWT_SECRET;
  process.env.JWT_SECRET = secret;
  t.after(() => {
    if (previousSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = previousSecret;
  });

  const account = {
    id: '1', role: 'customer', status: 'approved', is_active: true, email_verified: true,
  };
  const pool = { async query() { return { rows: [account] }; } };
  const { requireAuth, optionalSessionAuth } = createSessionMiddleware({ pool });
  const adminAccess = [requireAuth, requireAdmin];
  const app = express();
  app.use(cookieParser());
  app.use('/quotes', createQuotesRouter({ adminAccess }));
  app.use('/products', createProductRouter({ adminAccess, optionalSessionAuth }));
  app.use('/images', createImagenRouter({ adminAccess }));
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => server.close());

  const url = `http://127.0.0.1:${server.address().port}`;
  for (const [method, route] of [
    ['POST', '/quotes/register-and-sign'],
    ['POST', '/quotes/register-sign'],
    ['POST', '/products'],
    ['PATCH', '/products/CJM'],
    ['DELETE', '/products/CJM'],
    ['POST', '/images'],
    ['PATCH', '/images/CJM/PRODUCTO_BAJA'],
    ['DELETE', '/images/CJM/PRODUCTO_BAJA'],
  ]) {
    const response = await fetch(url + route, { method });
    assert.equal(response.status, 401, route);
    await response.text();
  }

  const token = jwt.sign({ accountId: '1', role: 'admin' }, secret, { algorithm: 'HS256' });
  const headers = { Cookie: `customer_token=${token}` };
  const form = new FormData();
  form.set('ref', 'PRES-TEST-0001');
  const endpoint = url + '/quotes/register-and-sign';
  const denied = await fetch(endpoint, { method: 'POST', headers, body: form });
  assert.equal(denied.status, 403);
  await denied.text();

  account.role = 'admin';
  const invalid = await fetch(endpoint, { method: 'POST', headers, body: form });
  assert.equal(invalid.status, 400);
  await invalid.text();

  account.password_reset_used_at = new Date();
  const revoked = await fetch(endpoint, { method: 'POST', headers, body: form });
  assert.equal(revoked.status, 401);
  await revoked.text();
});

test('production requires certificate and hostname verification for PostgreSQL', () => {
  const database = 'postgres://test@db.example.test/catalogue';
  const options = postgresOptions({ NODE_ENV: 'production', DATABASE_URL: database });
  assert.equal(new URL(options.connectionString).searchParams.get('sslmode'), 'verify-full');
  assert.equal(options.ssl.rejectUnauthorized, true);
  assert.throws(() => postgresOptions({
    NODE_ENV: 'production',
    DATABASE_URL: database + '?sslmode=disable',
  }), /verify-full/);
});

test('password reset stores a hash and consumes the token in a single update', async () => {
  const calls = [];
  const pool = { async query(sql, params) { calls.push({ sql, params }); return { rowCount: 1 }; } };
  const auth = new AuthModel({ pool });
  const token = 'a'.repeat(64);
  await auth.setPasswordResetToken('5', token, new Date());
  assert.match(calls[0].params[0], /^sha256:[a-f0-9]{64}$/);
  assert.doesNotMatch(calls[0].sql, /password_reset_used_at = NULL/);
  assert.equal(await auth.consumePasswordReset('5', token, 'new-hash'), true);
  assert.match(calls[1].sql, /password_reset_token = NULL/);
  assert.match(calls[1].sql, /AND password_reset_expires_at > NOW\(\)/);
  assert.equal(calls[1].params[2], calls[0].params[0]);
});

test('image patch accepts lossless bigint values and preserves omitted fields', () => {
  assert.deepEqual(validatePartialImagen({ fecalta: '9007199254740999' }).data,
    { fecalta: 9007199254740999n });
  assert.equal(validatePartialImagen({ fecalta: '9223372036854775808' }).success, false);
});
