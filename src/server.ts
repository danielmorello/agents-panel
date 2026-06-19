import path from 'path';
import express from 'express';
import cookieParser from 'cookie-parser';
import {
  checkCredentials,
  createSessionToken,
  getSessionCookieName,
  isValidSession,
} from './auth';
import { createBridgeClient } from './bridgeClient';
import { checkAgentHealth } from './agentHealth';

export interface AppConfig {
  port: number;
  panelUsername: string;
  panelPassword: string;
  sessionSecret: string;
  bridgeBaseUrl: string;
  bridgeAdminApiKey: string;
  publicDir: string;
}

export function loadAppConfig(): AppConfig {
  const panelUsername = process.env.PANEL_USERNAME?.trim() || '';
  const panelPassword = process.env.PANEL_PASSWORD?.trim() || '';
  const sessionSecret = process.env.PANEL_SESSION_SECRET?.trim() || panelPassword || 'change-me';
  const bridgeBaseUrl = process.env.BRIDGE_BASE_URL?.trim() || 'http://chatwoot-bridge:3002';
  const bridgeAdminApiKey = process.env.BRIDGE_ADMIN_API_KEY?.trim() || '';

  return {
    port: Number(process.env.PORT || '3005'),
    panelUsername,
    panelPassword,
    sessionSecret,
    bridgeBaseUrl,
    bridgeAdminApiKey,
    publicDir: path.join(__dirname, '..', 'public'),
  };
}

export function createApp(config: AppConfig) {
  const app = express();
  const bridge = createBridgeClient(config.bridgeBaseUrl, config.bridgeAdminApiKey);
  const cookieName = getSessionCookieName();

  app.use(express.json({ limit: '256kb' }));
  app.use(cookieParser());

  function requireAuth(req: express.Request, res: express.Response, next: express.NextFunction) {
    const cookie = req.cookies?.[cookieName] as string | undefined;
    if (!isValidSession(cookie, config.sessionSecret)) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    return next();
  }

  app.get('/health', (_req, res) => res.json({ status: 'ok' }));

  app.post('/api/login', (req, res) => {
    const { username, password } = req.body as { username?: string; password?: string };
    if (!checkCredentials(String(username ?? ''), String(password ?? ''), config.panelUsername, config.panelPassword)) {
      return res.status(401).json({ error: 'Credenciais inválidas' });
    }
    const token = createSessionToken(config.sessionSecret);
    res.cookie(cookieName, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.COOKIE_SECURE === 'true',
      maxAge: 12 * 60 * 60 * 1000,
    });
    return res.json({ ok: true });
  });

  app.post('/api/logout', (_req, res) => {
    res.clearCookie(cookieName);
    return res.json({ ok: true });
  });

  app.get('/api/me', (req, res) => {
    const cookie = req.cookies?.[cookieName] as string | undefined;
    if (!isValidSession(cookie, config.sessionSecret)) {
      return res.status(401).json({ authenticated: false });
    }
    return res.json({ authenticated: true });
  });

  app.use('/api', requireAuth);

  app.get('/api/agents', async (_req, res) => {
    const upstream = await bridge.get('/admin/agents');
    if (upstream.status >= 400) {
      return res.status(upstream.status).json(upstream.data);
    }
    const data = upstream.data as {
      globalEnabled: boolean;
      agents: Array<{
        routeKey: string;
        displayName: string;
        enabled: boolean;
        agentBaseUrl: string;
        chatwootBaseUrl?: string;
        chatwootApiAccessTokenMasked?: string;
        hasChatwootToken: boolean;
      }>;
    };

    const agentsWithHealth = await Promise.all(
      data.agents.map(async (agent) => ({
        ...agent,
        health: agent.agentBaseUrl ? await checkAgentHealth(agent.agentBaseUrl) : 'unknown',
      })),
    );

    return res.json({ globalEnabled: data.globalEnabled, agents: agentsWithHealth });
  });

  app.patch('/api/agents/global', async (req, res) => {
    const upstream = await bridge.patch('/admin/agents/global', req.body);
    return res.status(upstream.status).json(upstream.data);
  });

  app.patch('/api/agents/:routeKey', async (req, res) => {
    const routeKey = encodeURIComponent(req.params.routeKey);
    const upstream = await bridge.patch(`/admin/agents/${routeKey}`, req.body);
    return res.status(upstream.status).json(upstream.data);
  });

  app.post('/api/agents', async (req, res) => {
    const upstream = await bridge.post('/admin/agents', req.body);
    return res.status(upstream.status).json(upstream.data);
  });

  app.put('/api/agents/:routeKey', async (req, res) => {
    const routeKey = encodeURIComponent(req.params.routeKey);
    const upstream = await bridge.put(`/admin/agents/${routeKey}`, req.body);
    return res.status(upstream.status).json(upstream.data);
  });

  app.delete('/api/agents/:routeKey', async (req, res) => {
    const routeKey = encodeURIComponent(req.params.routeKey);
    const upstream = await bridge.delete(`/admin/agents/${routeKey}`);
    if (upstream.status === 204) return res.status(204).send();
    return res.status(upstream.status).json(upstream.data);
  });

  app.use(express.static(config.publicDir));

  app.use((_req, res) => {
    res.sendFile(path.join(config.publicDir, 'index.html'));
  });

  return app;
}
