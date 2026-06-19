import crypto from 'crypto';

const COOKIE_NAME = 'agents_panel_session';

export function getSessionCookieName(): string {
  return COOKIE_NAME;
}

export function createSessionToken(secret: string): string {
  return crypto.createHmac('sha256', secret).update('agents-panel-auth').digest('hex');
}

export function isValidSession(cookieValue: string | undefined, secret: string): boolean {
  if (!cookieValue || !secret) return false;
  const expected = createSessionToken(secret);
  try {
    return crypto.timingSafeEqual(Buffer.from(cookieValue), Buffer.from(expected));
  } catch {
    return false;
  }
}

export function checkCredentials(
  username: string,
  password: string,
  expectedUser: string,
  expectedPass: string,
): boolean {
  if (!expectedUser || !expectedPass) return false;
  const userOk = username === expectedUser;
  const passOk = password === expectedPass;
  return userOk && passOk;
}
