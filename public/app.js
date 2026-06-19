const loginView = document.getElementById('login-view');
const appView = document.getElementById('app-view');
const loginForm = document.getElementById('login-form');
const loginError = document.getElementById('login-error');
const logoutBtn = document.getElementById('logout-btn');
const globalToggle = document.getElementById('global-toggle');
const agentsTableWrap = document.getElementById('agents-table-wrap');
const newAgentBtn = document.getElementById('new-agent-btn');
const agentDialog = document.getElementById('agent-dialog');
const agentForm = document.getElementById('agent-form');
const dialogTitle = document.getElementById('dialog-title');
const editRouteKey = document.getElementById('edit-route-key');
const formError = document.getElementById('form-error');
const cancelDialog = document.getElementById('cancel-dialog');

const fields = {
  displayName: document.getElementById('field-displayName'),
  accountId: document.getElementById('field-accountId'),
  inboxId: document.getElementById('field-inboxId'),
  agentBaseUrl: document.getElementById('field-agentBaseUrl'),
  chatwootBaseUrl: document.getElementById('field-chatwootBaseUrl'),
  chatwootToken: document.getElementById('field-chatwootToken'),
  enabled: document.getElementById('field-enabled'),
};

async function api(path, options = {}) {
  const res = await fetch(path, {
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });
  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = { raw: text };
  }
  if (!res.ok) {
    const msg = data?.error || res.statusText || 'Erro';
    throw new Error(msg);
  }
  return data;
}

function showLogin() {
  loginView.classList.remove('hidden');
  appView.classList.add('hidden');
}

function showApp() {
  loginView.classList.add('hidden');
  appView.classList.remove('hidden');
}

function healthBadge(health) {
  if (health === 'online') return '<span class="badge health-online">online</span>';
  if (health === 'offline') return '<span class="badge health-offline">offline</span>';
  return '<span class="badge off">?</span>';
}

function renderAgents(data) {
  globalToggle.checked = data.globalEnabled;
  if (!data.agents?.length) {
    agentsTableWrap.innerHTML = '<p class="muted">Nenhum agente cadastrado.</p>';
    return;
  }

  const rows = data.agents
    .map(
      (a) => `
    <tr>
      <td><strong>${escapeHtml(a.displayName)}</strong><br><code>${escapeHtml(a.routeKey)}</code></td>
      <td><code>${escapeHtml(a.agentBaseUrl)}</code></td>
      <td>${healthBadge(a.health)}</td>
      <td><span class="badge ${a.enabled ? 'on' : 'off'}">${a.enabled ? 'ligado' : 'desligado'}</span></td>
      <td class="actions">
        <button type="button" data-action="toggle" data-key="${escapeAttr(a.routeKey)}" data-enabled="${a.enabled}">${a.enabled ? 'Desligar' : 'Ligar'}</button>
        <button type="button" class="secondary" data-action="edit" data-key="${escapeAttr(a.routeKey)}">Editar</button>
        <button type="button" class="danger" data-action="delete" data-key="${escapeAttr(a.routeKey)}" data-name="${escapeAttr(a.displayName)}">Excluir</button>
      </td>
    </tr>`,
    )
    .join('');

  agentsTableWrap.innerHTML = `
    <table>
      <thead>
        <tr><th>Canal</th><th>Agente</th><th>Health</th><th>IA</th><th>Ações</th></tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>`;
}

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function escapeAttr(s) {
  return escapeHtml(s).replace(/'/g, '&#39;');
}

async function loadAgents() {
  const data = await api('/api/agents');
  renderAgents(data);
}

loginForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  loginError.classList.add('hidden');
  const fd = new FormData(loginForm);
  try {
    await api('/api/login', {
      method: 'POST',
      body: JSON.stringify({
        username: fd.get('username'),
        password: fd.get('password'),
      }),
    });
    showApp();
    await loadAgents();
  } catch (err) {
    loginError.textContent = err.message;
    loginError.classList.remove('hidden');
  }
});

logoutBtn.addEventListener('click', async () => {
  await api('/api/logout', { method: 'POST' });
  showLogin();
});

globalToggle.addEventListener('change', async () => {
  try {
    await api('/api/agents/global', {
      method: 'PATCH',
      body: JSON.stringify({ enabled: globalToggle.checked }),
    });
  } catch (err) {
    alert(err.message);
    globalToggle.checked = !globalToggle.checked;
  }
});

agentsTableWrap.addEventListener('click', async (e) => {
  const btn = e.target.closest('button[data-action]');
  if (!btn) return;
  const action = btn.dataset.action;
  const key = btn.dataset.key;

  if (action === 'toggle') {
    const enabled = btn.dataset.enabled === 'true';
    try {
      await api(`/api/agents/${encodeURIComponent(key)}`, {
        method: 'PATCH',
        body: JSON.stringify({ enabled: !enabled }),
      });
      await loadAgents();
    } catch (err) {
      alert(err.message);
    }
  }

  if (action === 'edit') {
    openEditDialog(key);
  }

  if (action === 'delete') {
    const name = btn.dataset.name || key;
    if (!confirm(`Remover configuração de "${name}"? O container do agente não é apagado.`)) return;
    try {
      await api(`/api/agents/${encodeURIComponent(key)}`, { method: 'DELETE' });
      await loadAgents();
    } catch (err) {
      alert(err.message);
    }
  }
});

function openNewDialog() {
  dialogTitle.textContent = 'Novo agente';
  editRouteKey.value = '';
  agentForm.reset();
  fields.enabled.checked = true;
  fields.accountId.disabled = false;
  fields.inboxId.disabled = false;
  formError.classList.add('hidden');
  agentDialog.showModal();
}

async function openEditDialog(routeKey) {
  const list = await api('/api/agents');
  const agent = list.agents.find((a) => a.routeKey === routeKey);
  if (!agent) return alert('Agente não encontrado');

  dialogTitle.textContent = 'Editar agente';
  editRouteKey.value = routeKey;
  const [accountId, inboxId] = routeKey.split(':');
  fields.displayName.value = agent.displayName || '';
  fields.accountId.value = accountId;
  fields.inboxId.value = inboxId;
  fields.accountId.disabled = true;
  fields.inboxId.disabled = true;
  fields.agentBaseUrl.value = agent.agentBaseUrl || '';
  fields.chatwootBaseUrl.value = agent.chatwootBaseUrl || '';
  fields.chatwootToken.value = '';
  fields.enabled.checked = agent.enabled;
  formError.classList.add('hidden');
  agentDialog.showModal();
}

newAgentBtn.addEventListener('click', openNewDialog);
cancelDialog.addEventListener('click', () => agentDialog.close());

agentForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  formError.classList.add('hidden');

  const payload = {
    displayName: fields.displayName.value.trim(),
    agentBaseUrl: fields.agentBaseUrl.value.trim(),
    chatwootBaseUrl: fields.chatwootBaseUrl.value.trim() || undefined,
    enabled: fields.enabled.checked,
  };
  if (fields.chatwootToken.value.trim()) {
    payload.chatwootApiAccessToken = fields.chatwootToken.value.trim();
  }

  try {
    const existing = editRouteKey.value;
    if (existing) {
      await api(`/api/agents/${encodeURIComponent(existing)}`, {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
    } else {
      await api('/api/agents', {
        method: 'POST',
        body: JSON.stringify({
          ...payload,
          accountId: fields.accountId.value.trim(),
          inboxId: fields.inboxId.value.trim(),
        }),
      });
    }
    agentDialog.close();
    await loadAgents();
  } catch (err) {
    formError.textContent = err.message;
    formError.classList.remove('hidden');
  }
});

(async function init() {
  try {
    const me = await api('/api/me');
    if (me.authenticated) {
      showApp();
      await loadAgents();
      return;
    }
  } catch {
    // not logged in
  }
  showLogin();
})();
