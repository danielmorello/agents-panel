import axios from 'axios';

export type AgentHealth = 'online' | 'offline' | 'unknown';

export async function checkAgentHealth(agentBaseUrl: string, timeoutMs = 3000): Promise<AgentHealth> {
  const base = agentBaseUrl.replace(/\/$/, '');
  try {
    const res = await axios.get(`${base}/api/health`, { timeout: timeoutMs, validateStatus: () => true });
    if (res.status >= 200 && res.status < 300) {
      return 'online';
    }
    return 'offline';
  } catch {
    return 'offline';
  }
}
