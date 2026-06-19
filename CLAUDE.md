# agents-panel — Guia

Painel irmão dos agentes (`junqueira-agent`, `cavalcanti-agent`, `jcpf-agent`) para operação pela equipe.

## Arquitetura

- **agents-panel** — UI + BFF (login, proxy)
- **chatwoot-bridge** — API admin + persistência em `chatwoot-tenant-config.json` + `.bridge-state.json`

## Variáveis

| Variável | Uso |
|----------|-----|
| `PANEL_USERNAME` / `PANEL_PASSWORD` | Login da equipe |
| `PANEL_SESSION_SECRET` | Assinatura do cookie |
| `BRIDGE_BASE_URL` | URL do chatwoot-bridge |
| `BRIDGE_ADMIN_API_KEY` | Chave admin (só no servidor do painel) |

No bridge: `BRIDGE_ADMIN_API_KEY`, `ADMIN_PANEL_ORIGIN`, `CHATWOOT_TENANT_CONFIG_PATH`, `BRIDGE_STATE_PATH`.

## Desligar IA

- **Global:** interruptor no topo → `.bridge-state.json`
- **Canal:** toggle na linha → `enabled` no tenant JSON
- Paciente **não recebe mensagem** quando desligado (silêncio intencional)

## Segurança

- HTTPS no proxy reverso em produção
- `COOKIE_SECURE=true` com HTTPS
- Não expor `BRIDGE_ADMIN_API_KEY` no frontend
