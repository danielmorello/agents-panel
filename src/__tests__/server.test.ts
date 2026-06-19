import request from 'supertest';
import { checkCredentials, createSessionToken, isValidSession } from '../auth';
import { createApp } from '../server';

describe('auth', () => {
  it('validates credentials', () => {
    expect(checkCredentials('admin', 'secret', 'admin', 'secret')).toBe(true);
    expect(checkCredentials('admin', 'wrong', 'admin', 'secret')).toBe(false);
  });

  it('validates session token', () => {
    const token = createSessionToken('sess');
    expect(isValidSession(token, 'sess')).toBe(true);
    expect(isValidSession('bad', 'sess')).toBe(false);
  });
});

describe('agents-panel server', () => {
  const config = {
    port: 3005,
    panelUsername: 'admin',
    panelPassword: 'secret',
    sessionSecret: 'sess',
    bridgeBaseUrl: 'http://bridge:3002',
    bridgeAdminApiKey: 'bridge-key',
    publicDir: __dirname,
  };

  it('rejects protected routes without session', async () => {
    const app = createApp(config);
    await request(app).get('/api/agents').expect(401);
  });

  it('login sets session cookie', async () => {
    const app = createApp(config);
    const res = await request(app).post('/api/login').send({ username: 'admin', password: 'secret' }).expect(200);
    expect(res.headers['set-cookie']).toBeDefined();
  });
});
