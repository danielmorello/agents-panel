# agents-panel

Painel administrativo para **ligar/desligar** agentes e **cadastrar/editar** configurações de canais no `chatwoot-bridge`, sem editar JSON na mão.

## O que faz

- Interruptor **global** (todos os canais)
- Toggle **por canal** (`enabled`)
- CRUD de agentes (nome, account/inbox, URL do agente, token Chatwoot opcional)
- Indicador **health** (`GET {agent}/api/health`)
- Login usuário/senha para a equipe

## O que não faz

- Não sobe containers Docker dos agentes
- Não configura webhook no Chatwoot (passo manual uma vez)

## Pré-requisitos

- `chatwoot-bridge` com `BRIDGE_ADMIN_API_KEY` e API `/admin/*` habilitada
- Mesma rede Docker (`messaging`) na VPS

## Configuração

1. Copie `.env.example` → `.env`
2. Defina `PANEL_USERNAME`, `PANEL_PASSWORD`, `BRIDGE_ADMIN_API_KEY` (igual ao bridge)
3. `BRIDGE_BASE_URL` → URL interna do bridge (ex. `http://chatwoot-bridge:3002`)
4. No bridge, defina `ADMIN_PANEL_ORIGIN` com a URL do painel (CORS), ex. `http://agents-panel:3005`

## Subir

```bash
npm install
npm run dev
# ou
docker compose up -d --build
```

Acesse `http://localhost:3005` (ou URL pública com HTTPS no proxy reverso).

## Novo agente (runbook)

1. Deploy do container do agente na rede Docker
2. Webhook Chatwoot → bridge
3. Painel → **+ Novo agente** → account ID, inbox ID, URL do agente
4. Teste no WhatsApp

## API interna (BFF)

O browser chama `/api/*` no painel; o servidor repassa ao bridge com `x-api-key`.
