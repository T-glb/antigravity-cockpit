import {
  App,
  applyDocumentTheme,
  applyHostStyleVariables,
} from '@modelcontextprotocol/ext-apps';
import { z } from 'zod';

const ICONS = {
  gauge: `<svg class="svg-ico" aria-hidden="true" viewBox="0 0 16 16"><path d="M2.5 11.5a6 6 0 1 1 11 0"/><path d="M8 8.5l3-3"/><circle cx="8" cy="9.5" r="1"/></svg>`,
  bolt: `<svg class="svg-ico" aria-hidden="true" viewBox="0 0 16 16"><path d="M9 1.5L3.5 9h4L7 14.5 12.5 7h-4z"/></svg>`,
  branch: `<svg class="svg-ico" aria-hidden="true" viewBox="0 0 16 16"><circle cx="4.5" cy="3.5" r="1.5"/><circle cx="11.5" cy="5" r="1.5"/><circle cx="4.5" cy="12.5" r="1.5"/><path d="M4.5 5v6M11.5 6.5c0 2.5-2 3-7 3"/></svg>`,
  check: `<svg class="svg-ico" aria-hidden="true" viewBox="0 0 16 16"><circle cx="8" cy="8" r="6"/><path d="M5.5 8.2l1.8 1.8 3.4-3.6"/></svg>`,
  activity: `<svg class="svg-ico" aria-hidden="true" viewBox="0 0 16 16"><path d="M1.5 8.5h3l1.8-4.5 3.2 8 2-3.5h3"/></svg>`,
  sliders: `<svg class="svg-ico" aria-hidden="true" viewBox="0 0 16 16"><path d="M2.5 4.5h11M2.5 8h11M2.5 11.5h11"/><circle cx="5.5" cy="4.5" r="1.4" fill="currentColor"/><circle cx="10.5" cy="8" r="1.4" fill="currentColor"/><circle cx="6.5" cy="11.5" r="1.4" fill="currentColor"/></svg>`,
  refresh: `<svg class="svg-ico" aria-hidden="true" viewBox="0 0 16 16"><path d="M13 8a5 5 0 1 1-1.3-3.4"/><path d="M13 2.5v2.8h-2.8"/></svg>`,
  open: `<svg class="svg-ico" aria-hidden="true" viewBox="0 0 16 16"><path d="M6.5 3.5h6v6M12.5 3.5l-7 7"/></svg>`,
  plus: `<svg class="svg-ico" aria-hidden="true" viewBox="0 0 16 16"><path d="M8 3.5v9M3.5 8h9"/></svg>`,
  x: `<svg class="svg-ico" aria-hidden="true" viewBox="0 0 16 16"><path d="M4.5 4.5l7 7M11.5 4.5l-7 7"/></svg>`,
};

const I18N = {
  en: {
    loading: 'Loading…',
    retry: 'Retry',
    connErr: 'Unable to reach Cockpit server.',
    settings: 'Cockpit Settings',
    workspaceLbl: 'Inspected Workspace (Git)',
    wsPlaceholder: '/path/to/project',
    fallbackCal: 'Fallback / Manual calibration',
    agyOfflineHint: 'Official `agy usage` unavailable — using local hook estimate.',
    left5h: '5h left (%)',
    left7d: '7d left (%)',
    cap5h: '5h capacity',
    cap7d: '7d capacity',
    clearLogs: 'Clear logs',
    saveCal: 'Calibrate & Save',
    quotaTitle: 'Quota',
    official: 'Official',
    cached: 'Cached · ',
    calls5h: 'calls (5h)',
    h5: '5 hours',
    weekly: 'Weekly',
    used: 'used',
    left: 'left',
    localHooks: 'Local hooks',
    switchGemini: 'Claude pool low ({c}%) → switch to Gemini ({g}% left)',
    switchClaude: 'Gemini pool low ({g}%) → switch to Claude & GPT ({c}% left)',
    quotaCritical: 'Quota critical ({min}% left) — wrap up or switch pool',
    burnRate: '{n} req/h',
    actionsTitle: 'Quick Actions',
    globalReadOnly: 'Sidebar view (open right pane via + to send)',
    newAction: 'New',
    actionNamePh: 'Button label (e.g. Build)',
    actionPromptPh: 'Prompt to send to the agent…',
    resetDev: 'Dev pack',
    studentPack: 'Student pack',
    add: 'Add',
    fixError: 'Fix last error',
    gitTitle: 'Git',
    chooseFolder: 'Choose folder',
    clean: 'clean',
    checkpoint: 'Checkpoint',
    undoFile: 'Undo',
    showMore: 'Show {n} more',
    collapse: 'Collapse',
    tasksTitle: 'Tasks',
    openCount: '{n} open',
    clearDone: 'Clear done',
    taskPh: 'Add a task and press Enter…',
    noTasks: 'No tasks yet. Add one above or ask the agent.',
    parallel: 'Parallel',
    running: 'Running',
    logsBar: 'Hook logs',
    errorsCount: '{n} errors',
    errorsOnly: 'Errors only',
    waitingActivity: 'Waiting for activity…',
    noErrors: 'No errors recorded.',
    refreshed: 'Refreshed',
    calSaved: 'Quota calibrated',
    logsCleared: 'Logs cleared',
    wsUpdated: 'Workspace updated',
    checkpointOk: 'Checkpoint saved ({hash})',
    undoOk: 'Reverted {file}',
    openInAuxHint: 'Open Cockpit in the right pane (+) of a chat to run actions.',
    subagentStarted: 'Subagent started in parallel',
  },
  fr: {
    loading: 'Chargement…',
    retry: 'Réessayer',
    connErr: 'Impossible de joindre le serveur Cockpit.',
    settings: 'Réglages Cockpit',
    workspaceLbl: 'Workspace inspecté (Git)',
    wsPlaceholder: '/chemin/vers/projet',
    fallbackCal: 'Mode secours / Calibration manuelle',
    agyOfflineHint: 'Lecture `agy usage` indisponible — estimation locale.',
    left5h: '5h restant (%)',
    left7d: '7j restant (%)',
    cap5h: 'Capacité 5h',
    cap7d: 'Capacité 7j',
    clearLogs: 'Purger les logs',
    saveCal: 'Calibrer & Enregistrer',
    quotaTitle: 'Consommation',
    official: 'Officiel',
    cached: 'Cache · ',
    calls5h: 'appels (5h)',
    h5: '5 heures',
    weekly: 'Semaine',
    used: 'util.',
    left: 'restant',
    localHooks: 'Suivi local hooks',
    switchGemini: 'Pool Claude bas ({c}%) → bascule sur Gemini ({g}% restant)',
    switchClaude: 'Pool Gemini bas ({g}%) → bascule sur Claude & GPT ({c}% restant)',
    quotaCritical: 'Quota critique ({min}% restant) — termine ou change de pool',
    burnRate: '{n} req/h',
    actionsTitle: 'Actions rapides',
    globalReadOnly: 'Vue globale (ouvre le volet droit via + pour envoyer)',
    newAction: 'Nouveau',
    actionNamePh: 'Nom du bouton (ex. Build)',
    actionPromptPh: 'Prompt à envoyer à l’agent…',
    resetDev: 'Pack Dev',
    studentPack: 'Pack Étudiant',
    add: 'Ajouter',
    fixError: 'Fix dernière erreur',
    gitTitle: 'Git',
    chooseFolder: 'Choisir dossier',
    clean: 'propre',
    checkpoint: 'Checkpoint',
    undoFile: 'Annuler',
    showMore: 'Afficher {n} de plus',
    collapse: 'Réduire',
    tasksTitle: 'Tâches',
    openCount: '{n} en cours',
    clearDone: 'Nettoyer',
    taskPh: 'Ajouter une tâche et appuyer sur Entrée…',
    noTasks: 'Aucune tâche. Ajoute-en une ci-dessus ou demande à l’agent.',
    parallel: 'Parallèle',
    running: 'En cours',
    logsBar: 'Logs hooks',
    errorsCount: '{n} erreurs',
    errorsOnly: 'Erreurs',
    waitingActivity: 'En attente d’activité…',
    noErrors: 'Aucune erreur enregistrée.',
    refreshed: 'Actualisé',
    calSaved: 'Quota calibré',
    logsCleared: 'Logs purgés',
    wsUpdated: 'Workspace mis à jour',
    checkpointOk: 'Checkpoint créé ({hash})',
    undoOk: 'Fichier restauré : {file}',
    openInAuxHint: 'Ouvre Cockpit dans le volet droit (+) d’une discussion.',
    subagentStarted: 'Subagent lancé en parallèle',
  },
};

function getInitialLang() {
  try {
    const saved = localStorage.getItem('cockpit_lang');
    if (saved === 'fr' || saved === 'en') return saved;
  } catch {
    // ignore storage errors
  }
  return 'en';
}

const state = {
  lang: getInitialLang(),
  dashboard: null,
  error: null,
  autoRefresh: true,
  inFlight: false,
  capabilities: {},
  showSettings: false,
  showFallbackCal: false,
  showAddAction: false,
  showAllFiles: false,
  showLogs: false,
  showAllLogs: false,
  errorsOnly: false,
  selectedDiff: null,
  taskDraft: '',
  settingsDraft: null,
  initialTabScrolled: false,
  toast: null,
  toastTimer: null,
};

function t(key, vars = {}) {
  const dict = I18N[state.lang] || I18N.en;
  let str = dict[key] || I18N.en[key] || key;
  for (const [k, v] of Object.entries(vars)) {
    str = str.replace(`{${k}}`, String(v));
  }
  return str;
}

const app = new App({ name: 'Antigravity Cockpit', version: '1.4.0' }, {});

function showToast(msg) {
  state.toast = msg;
  render();
  if (state.toastTimer) clearTimeout(state.toastTimer);
  state.toastTimer = setTimeout(() => {
    state.toast = null;
    render();
  }, 2400);
}

function esc(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function fmtTime(ts) {
  if (!ts) return '';
  return new Date(ts).toLocaleTimeString(state.lang === 'fr' ? 'fr-FR' : 'en-US', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function fmtAgo(ts) {
  if (!ts) return '';
  const s = Math.max(0, Math.round((Date.now() - ts) / 1000));
  if (s < 60) return `${s}s`;
  const m = Math.round(s / 60);
  if (m < 60) return `${m}m`;
  return `${Math.round(m / 60)}h`;
}

function fmtReset(sec, isoTime = null) {
  if (sec === null || sec === undefined) return '—';
  if (sec <= 0) return state.lang === 'fr' ? 'imminent' : 'soon';
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  if (h >= 24 && isoTime) {
    return new Date(isoTime).toLocaleDateString(state.lang === 'fr' ? 'fr-FR' : 'en-US', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
    });
  }
  return h > 0 ? `${h}h${String(m).padStart(2, '0')}` : `${m}m`;
}

function toneOf(percentUsed) {
  if (percentUsed >= 85) return 'err';
  if (percentUsed >= 60) return 'warn';
  return 'ok';
}

async function callAppTool(name, args = {}) {
  const res = await app.callServerTool({ name, arguments: args });
  if (res?.isError) {
    throw new Error(res.content?.[0]?.text || 'Tool error');
  }
  return res?.structuredContent ?? null;
}

async function refreshDashboard(workspacePath, forceUsage = false) {
  if (state.inFlight) return;
  state.inFlight = true;
  render();
  try {
    const args = {};
    if (workspacePath !== undefined) args.workspacePath = workspacePath;
    if (forceUsage) args.forceUsage = true;
    const data = await callAppTool('cockpit_get_dashboard', args);
    if (data?.dashboard) {
      state.dashboard = data.dashboard;
      state.error = null;
    }
  } catch (err) {
    state.error = err?.message || t('connErr');
  } finally {
    state.inFlight = false;
    render();
  }
}

function pathToFileUri(absPath) {
  const normalized = String(absPath || '').replace(/\\/g, '/');
  const prefixed = normalized.startsWith('/') ? normalized : `/${normalized}`;
  return `file://${encodeURI(prefixed).replace(/#/g, '%23').replace(/\?/g, '%3F')}`;
}

async function openFileInAuxPane(absPath) {
  try {
    const res = await app.request(
      {
        method: 'com.google.antigravity/toggle-aux-pane',
        params: { tabType: 'fileView', uri: pathToFileUri(absPath) },
      },
      z.object({ isError: z.boolean().optional() }).passthrough(),
    );
    showToast(res?.isError ? 'Unavailable in this view' : 'Opened in right pane');
  } catch {
    showToast('Direct open unsupported here');
  }
}

async function launchTaskInBackground(task) {
  if (!state.capabilities?.message) {
    showToast(t('openInAuxHint'));
    return;
  }
  try {
    const prompt = [
      `Execute this Cockpit task independently: "${task.title}" (id: ${task.id}).`,
      `When finished, call manage_tasks(action="update", id="${task.id}", status="done") with a short summary.`,
    ].join('\n');

    let res = null;
    try {
      res = await app.sendMessage({
        role: 'user',
        content: [{ type: 'text', text: prompt }],
        _meta: { 'com.google.antigravity/message': { target: 'new' } },
      });
    } catch {
      res = await app.sendMessage({
        role: 'user',
        content: [{ type: 'text', text: prompt }],
      });
    }

    if (res?.isError) {
      showToast('Failed to start task');
      return;
    }

    const bgConvId = res?.conversationId || null;
    const updated = await callAppTool('cockpit_task_mutate', {
      action: 'update',
      id: task.id,
      status: 'doing',
      ...(bgConvId ? { conversationId: bgConvId } : {}),
    });
    if (updated?.ok && updated?.tasks && state.dashboard) {
      state.dashboard.tasks = updated.tasks;
    }
    showToast(t('subagentStarted'));
    render();
  } catch (err) {
    showToast(err?.message || 'Cannot start parallel task');
  }
}

async function sendPrompt(text, mode = 'send') {
  try {
    if (mode === 'context' && state.capabilities?.updateModelContext) {
      await app.updateModelContext({ content: [{ type: 'text', text }] });
      showToast('Context attached');
      return;
    }
    if (state.capabilities?.message) {
      await app.sendMessage({ role: 'user', content: [{ type: 'text', text }] });
      showToast('Sent to chat');
      return;
    }
    showToast(t('openInAuxHint'));
  } catch (err) {
    showToast(err?.message || 'Send failed');
  }
}

function initSettingsDraft(d) {
  if (!state.settingsDraft) {
    state.settingsDraft = {
      ws: d.activeWorkspace || '',
      left5h: String(d.quota.window5h.leftPercent),
      left7d: String(d.quota.window7d.leftPercent),
      limit5h: String(d.quota.config.window5hLimit),
      limit7d: String(d.quota.config.window7dLimit),
    };
  }
  return state.settingsDraft;
}

function renderSettingsDrawer(d) {
  if (!state.showSettings) return '';
  const draft = initSettingsDraft(d);
  const wsOptions = d.workspaces || [];
  const officialOk = Boolean(d.quota?.official?.ok);
  const showCal = state.showFallbackCal || !officialOk;

  return `
    <div class="drawer" role="region" aria-label="${esc(t('settings'))}">
      <div class="section-head">
        <span class="section-label">${esc(t('settings'))}</span>
        <button class="ctrl-btn" data-action="toggle-settings" aria-label="Close settings">${ICONS.x}</button>
      </div>
      <div class="vstack">
        <span class="caption">${esc(t('workspaceLbl'))}</span>
        ${
          wsOptions.length > 0
            ? `<select id="ws-select" class="select">
                ${wsOptions
                  .map(
                    (w) =>
                      `<option value="${esc(w)}" ${w === d.activeWorkspace ? 'selected' : ''}>${esc(w)}</option>`,
                  )
                  .join('')}
              </select>`
            : ''
        }
        <div class="hstack">
          <input id="ws-custom" class="input mono" placeholder="${esc(t('wsPlaceholder'))}" value="${esc(draft.ws)}" />
          <button class="btn sm" data-action="set-workspace">OK</button>
        </div>
      </div>

      <button class="ctrl-btn" data-action="toggle-fallback-cal" style="justify-content:space-between;width:100%;padding:4px 6px">
        <span>${esc(t('fallbackCal'))}</span>
        <span>${showCal ? '▾' : '▸'}</span>
      </button>

      ${
        showCal
          ? `
        <div class="vstack">
          ${!officialOk ? `<span class="caption tone-warn">${esc(t('agyOfflineHint'))}</span>` : ''}
          <div class="bento-2">
            <div class="vstack">
              <span class="caption">${esc(t('left5h'))}</span>
              <input id="inp-left-5h" class="input" type="number" min="0" max="100" value="${esc(draft.left5h)}" />
            </div>
            <div class="vstack">
              <span class="caption">${esc(t('left7d'))}</span>
              <input id="inp-left-7d" class="input" type="number" min="0" max="100" value="${esc(draft.left7d)}" />
            </div>
          </div>
          <div class="bento-2">
            <div class="vstack">
              <span class="caption">${esc(t('cap5h'))}</span>
              <input id="inp-limit-5h" class="input" type="number" min="1" value="${esc(draft.limit5h)}" />
            </div>
            <div class="vstack">
              <span class="caption">${esc(t('cap7d'))}</span>
              <input id="inp-limit-7d" class="input" type="number" min="1" value="${esc(draft.limit7d)}" />
            </div>
          </div>
          <div class="hstack" style="justify-content:space-between;margin-top:2px">
            <button class="ctrl-btn tone-err" data-action="clear-telemetry">${esc(t('clearLogs'))}</button>
            <button class="btn sm primary" data-action="save-quota-config">${esc(t('saveCal'))}</button>
          </div>
        </div>
      `
          : `
        <div class="hstack" style="justify-content:flex-end">
          <button class="ctrl-btn tone-err" data-action="clear-telemetry">${esc(t('clearLogs'))}</button>
        </div>
      `
      }
    </div>
  `;
}

function renderAdvisorBanner(d) {
  const adv = d.quota?.advisor;
  if (!adv || adv.code === 'healthy' || adv.code === 'local_only') return '';
  if (adv.code === 'switch_to_gemini') {
    return `<div class="advisor-banner warn"><span>⚡ ${esc(t('switchGemini', { c: adv.claudeLeft, g: adv.geminiLeft }))}</span></div>`;
  }
  if (adv.code === 'switch_to_claude') {
    return `<div class="advisor-banner warn"><span>⚡ ${esc(t('switchClaude', { g: adv.geminiLeft, c: adv.claudeLeft }))}</span></div>`;
  }
  if (adv.code === 'quota_critical') {
    const min = Math.min(...[adv.claudeLeft, adv.geminiLeft].filter((v) => v !== null));
    return `<div class="advisor-banner err"><span>⚠ ${esc(t('quotaCritical', { min }))}</span></div>`;
  }
  return '';
}

function renderQuotaSection(d) {
  const official = d.quota?.official;
  const burn = d.quota?.advisor?.burnRatePerHour || 0;
  const burnChip = burn > 0 ? ` · ${t('burnRate', { n: burn })}` : '';

  if (official?.ok && Array.isArray(official.groups) && official.groups.length > 0) {
    return `
      <section class="section" id="sec-quota">
        <div class="section-head">
          <span class="section-label">${ICONS.gauge} ${esc(t('quotaTitle'))}</span>
          <span class="section-meta">${official.stale ? t('cached') : ''}${esc(t('official'))} · ${d.quota.window5h.invocations} ${esc(t('calls5h'))}${esc(burnChip)}</span>
        </div>
        ${renderAdvisorBanner(d)}
        <div class="bento-2">
          ${official.groups
            .map((g) => {
              const b5 = g.buckets.find((b) => b.window === '5h');
              const bw = g.buckets.find((b) => b.window === 'weekly');
              const ordered = [b5, bw].filter(Boolean);
              return `
                <div class="gauge-card">
                  <div class="quota-group-title">${esc(g.shortName)}</div>
                  ${ordered
                    .map((b) => {
                      const tone = toneOf(b.usedPercent);
                      const lbl = b.window === '5h' ? t('h5') : t('weekly');
                      return `
                        <div class="bucket-row">
                          <div class="bucket-head">
                            <span class="bucket-lbl">${esc(lbl)}</span>
                            <span class="bucket-val tone-${tone}">${b.leftPercent}%</span>
                          </div>
                          <div class="level-track">
                            <div class="level-fill bg-${tone}" style="width:${b.leftPercent}%"></div>
                          </div>
                          <div class="gauge-foot">
                            <span>Reset ${esc(fmtReset(b.resetInSeconds, b.resetTime))}</span>
                            <span>${b.usedPercent}% ${esc(t('used'))}</span>
                          </div>
                        </div>
                      `;
                    })
                    .join('')}
                </div>
              `;
            })
            .join('')}
        </div>
      </section>
    `;
  }

  const w5 = d.quota.window5h;
  const w7 = d.quota.window7d;
  const t5 = toneOf(w5.percent);
  const t7 = toneOf(w7.percent);
  const maxDay = Math.max(1, ...w7.daily.map((x) => x.invocations));

  return `
    <section class="section" id="sec-quota">
      <div class="section-head">
        <span class="section-label">${ICONS.gauge} ${esc(t('quotaTitle'))}</span>
        <span class="section-meta">${esc(t('localHooks'))}${esc(burnChip)}</span>
      </div>
      ${!official?.ok ? `<div class="advisor-banner warn"><span>${esc(t('agyOfflineHint'))}</span></div>` : ''}
      <div class="bento-2">
        <div class="gauge-card">
          <div class="gauge-top">
            <span class="gauge-name">${esc(t('h5'))}</span>
            <span class="gauge-pct tone-${t5}">${w5.percent}% ${esc(t('used'))}</span>
          </div>
          <div class="gauge-value">${w5.leftPercent}%<span class="gauge-of"> ${esc(t('left'))}</span></div>
          <div class="level-track">
            <div class="level-fill bg-${t5}" style="width:${w5.leftPercent}%"></div>
          </div>
          <div class="gauge-foot">
            <span>${esc(fmtReset(w5.resetInSeconds))}</span>
            <span>${w5.invocations} req</span>
          </div>
        </div>

        <div class="gauge-card">
          <div class="gauge-top">
            <span class="gauge-name">${esc(t('weekly'))}</span>
            <span class="gauge-pct tone-${t7}">${w7.percent}% ${esc(t('used'))}</span>
          </div>
          <div class="gauge-value">${w7.leftPercent}%<span class="gauge-of"> ${esc(t('left'))}</span></div>
          <div class="level-track">
            <div class="level-fill bg-${t7}" style="width:${w7.leftPercent}%"></div>
          </div>
          <div class="spark7">
            ${w7.daily
              .map((day) => {
                const h = Math.max(2, Math.round((day.invocations / maxDay) * 16));
                return `<div class="spark-bar" style="height:${h}px" title="${esc(day.date)}: ${day.invocations}"></div>`;
              })
              .join('')}
          </div>
        </div>
      </div>
    </section>
  `;
}

function renderActionsSection(d) {
  const canMsg = Boolean(state.capabilities?.message);
  const latestErr = (d.activity || []).find((e) => Boolean(e.error));

  return `
    <section class="section" id="sec-actions">
      <div class="section-head">
        <span class="section-label">${ICONS.bolt} ${esc(t('actionsTitle'))}</span>
        ${!canMsg ? `<span class="section-meta">${esc(t('globalReadOnly'))}</span>` : ''}
      </div>

      <div class="pill-wrap">
        ${
          latestErr && canMsg
            ? `<button class="error-fix-pill" data-action="fix-last-error" title="${esc(latestErr.error)}">🩺 ${esc(t('fixError'))}</button>`
            : ''
        }
        ${d.quickActions
          .map(
            (a) => `
          <span class="action-chip-wrap">
            <button class="action-pill" data-action="run-quick-action" data-id="${esc(a.id)}" ${!canMsg ? 'disabled' : ''} title="${esc(a.prompt)}">
              <span>${esc(a.label)}</span>
            </button>
            <button class="action-del-btn" data-action="delete-action" data-id="${esc(a.id)}" aria-label="Delete ${esc(a.label)}" title="Delete">×</button>
          </span>
        `,
          )
          .join('')}
        <button class="action-pill add-pill" data-action="toggle-add-action" title="${esc(t('newAction'))}">
          ${ICONS.plus}<span>${esc(t('newAction'))}</span>
        </button>
      </div>

      ${
        state.showAddAction
          ? `
        <div class="drawer">
          <div class="hstack">
            <input id="qa-label" class="input" placeholder="${esc(t('actionNamePh'))}" />
            <button class="ctrl-btn" data-action="toggle-add-action" aria-label="Close">${ICONS.x}</button>
          </div>
          <input id="qa-prompt" class="input" placeholder="${esc(t('actionPromptPh'))}" />
          <div class="hstack" style="justify-content:space-between">
            <div class="hstack">
              <button class="ctrl-btn" data-action="reset-actions">${esc(t('resetDev'))}</button>
              <button class="ctrl-btn" data-action="preset-student">🎓 ${esc(t('studentPack'))}</button>
            </div>
            <button class="btn sm primary" data-action="create-action">${esc(t('add'))}</button>
          </div>
        </div>
      `
          : ''
      }
    </section>
  `;
}

function renderGitSection(d) {
  const g = d.git;
  if (!g.isRepo) {
    return `
      <section class="section" id="sec-git">
        <div class="section-head">
          <span class="section-label">${ICONS.branch} ${esc(t('gitTitle'))}</span>
          <button class="ctrl-btn" data-action="toggle-settings">${esc(t('chooseFolder'))}</button>
        </div>
        <div class="group group-pad">
          <span class="caption">${esc(g.reason || 'No active Git repository.')}</span>
        </div>
      </section>
    `;
  }

  if (g.dirtyCount === 0) {
    return `
      <section class="section" id="sec-git">
        <div class="section-head">
          <span class="section-label">${ICONS.branch} ${esc(g.repoName)}</span>
          <span class="section-meta">
            <span class="mono">${esc(g.branch)}</span>
            ${g.ahead > 0 ? `<span class="tone-info">↑${g.ahead}</span>` : ''}
            ${g.behind > 0 ? `<span class="tone-warn">↓${g.behind}</span>` : ''}
            <span class="tone-ok">· ${esc(t('clean'))}</span>
            ${g.commits?.[0]?.hash ? `<span class="mono">${esc(g.commits[0].hash)}</span>` : ''}
          </span>
        </div>
      </section>
    `;
  }

  const limit = state.showAllFiles ? 40 : 5;
  const visibleFiles = g.files.slice(0, limit);
  const hiddenCount = Math.max(0, g.files.length - visibleFiles.length);

  return `
    <section class="section" id="sec-git">
      <div class="section-head">
        <span class="section-label">${ICONS.branch} ${esc(g.repoName)}</span>
        <div class="hstack">
          <span class="section-meta">
            <span class="mono">${esc(g.branch)}</span>
            ${g.ahead > 0 ? `<span class="tone-info">↑${g.ahead}</span>` : ''}
            ${g.behind > 0 ? `<span class="tone-warn">↓${g.behind}</span>` : ''}
            <span>· ${g.dirtyCount} mod.</span>
          </span>
          <button class="ctrl-btn" data-action="git-checkpoint" title="Create WIP checkpoint commit">📸 ${esc(t('checkpoint'))}</button>
        </div>
      </div>

      <div class="group">
        ${visibleFiles
          .map(
            (f) => `
          <div class="row row-interactive" role="button" tabindex="0" data-action="view-diff" data-file="${esc(f.path)}">
            <div class="row-main">
              <span class="status-tag ${f.untracked ? 'info' : f.staged ? 'ok' : 'warn'}">${esc(f.status)}</span>
              <span class="mono truncate" title="${esc(f.path)}">${esc(f.path)}</span>
            </div>
            <div class="row-actions">
              ${
                typeof f.added === 'number' || typeof f.deleted === 'number'
                  ? `<span class="numstat"><span class="numstat-add">+${f.added ?? 0}</span><span class="numstat-del">-${f.deleted ?? 0}</span></span>`
                  : ''
              }
              <button class="ctrl-btn" data-action="open-file" data-abspath="${esc(f.absPath)}" aria-label="Open ${esc(f.path)}" title="Open in right pane">
                ${ICONS.open}
              </button>
            </div>
          </div>
        `,
          )
          .join('')}

        ${
          hiddenCount > 0 || (state.showAllFiles && g.files.length > 5)
            ? `
          <div class="row row-interactive" role="button" tabindex="0" data-action="toggle-all-files" style="justify-content:center">
            <span class="caption tone-info">${state.showAllFiles ? esc(t('collapse')) : esc(t('showMore', { n: hiddenCount }))}</span>
          </div>
        `
            : ''
        }

        ${
          state.selectedDiff
            ? `
          <div class="diff-drawer">
            <div class="section-head">
              <span class="mono truncate caption">${esc(state.selectedDiff.filePath)}</span>
              <div class="hstack">
                ${
                  !state.selectedDiff.isUntracked
                    ? `<button class="ctrl-btn tone-err" data-action="git-undo-file" data-file="${esc(state.selectedDiff.filePath)}" title="Revert file changes">↩ ${esc(t('undoFile'))}</button>`
                    : ''
                }
                <button class="ctrl-btn" data-action="close-diff" aria-label="Close diff">${ICONS.x}</button>
              </div>
            </div>
            <div class="diff-code">${esc(state.selectedDiff.diff || '(empty diff)')
              .split('\n')
              .map((line) => {
                if (line.startsWith('+') && !line.startsWith('+++')) return `<span class="diff-add">${line}</span>`;
                if (line.startsWith('-') && !line.startsWith('---')) return `<span class="diff-del">${line}</span>`;
                if (line.startsWith('@@')) return `<span class="diff-hunk">${line}</span>`;
                return line;
              })
              .join('\n')}</div>
          </div>
        `
            : ''
        }
      </div>
    </section>
  `;
}

function renderTasksSection(d) {
  const tasks = d.tasks || [];
  const openCount = tasks.filter((tItem) => tItem.status !== 'done').length;
  const doneCount = tasks.length - openCount;
  const canMsg = Boolean(state.capabilities?.message);

  return `
    <section class="section" id="sec-tasks">
      <div class="section-head">
        <span class="section-label">${ICONS.check} ${esc(t('tasksTitle'))}</span>
        <div class="hstack">
          <span class="section-meta">${esc(t('openCount', { n: openCount }))}</span>
          ${doneCount > 0 ? `<button class="ctrl-btn" data-action="clear-done-tasks">${esc(t('clearDone'))}</button>` : ''}
        </div>
      </div>

      <div class="group">
        <div class="row" style="padding:7px 10px">
          <input id="task-input" class="input" style="border:none;background:transparent;padding:0;height:22px" placeholder="${esc(t('taskPh'))}" value="${esc(state.taskDraft)}" />
          <button class="ctrl-btn" data-action="add-task" aria-label="Add task">${ICONS.plus}</button>
        </div>
        ${
          tasks.length === 0
            ? `<div class="row"><span class="caption">${esc(t('noTasks'))}</span></div>`
            : tasks
                .map((task) => {
                  const live = task.liveStatus;
                  const liveLabel = live
                    ? `${live.error ? '⚠' : '⏳'} ${live.tool || live.event} · ${fmtAgo(live.ts)}`
                    : '';
                  return `
              <div class="row">
                <div class="row-main" style="flex-direction:column;align-items:flex-start;gap:1px">
                  <div class="hstack" style="width:100%">
                    <button class="check-circle ${esc(task.status)}" data-action="toggle-task" data-id="${esc(task.id)}" aria-label="Toggle task ${esc(task.title)}">
                      ${task.status === 'done' ? '✓' : task.status === 'doing' ? '•' : ''}
                    </button>
                    <span class="truncate ${task.status === 'done' ? 'task-done' : ''}" title="${esc(task.title)}">${esc(task.title)}</span>
                    ${
                      task.conversationId && task.status === 'doing'
                        ? `<span class="status-tag info" title="${esc(task.conversationId)}">${esc(t('parallel'))}</span>`
                        : task.status === 'doing'
                          ? `<span class="status-tag warn">${esc(t('running'))}</span>`
                          : ''
                    }
                  </div>
                  ${task.status === 'doing' && liveLabel ? `<div class="subagent-live">${esc(liveLabel)}</div>` : ''}
                </div>
                <div class="row-actions">
                  ${
                    canMsg && task.status !== 'done'
                      ? `<button class="ctrl-btn" data-action="send-task" data-id="${esc(task.id)}" aria-label="Run in parallel subagent" title="Run in parallel subagent">${ICONS.bolt}</button>`
                      : ''
                  }
                  <button class="ctrl-btn" data-action="delete-task" data-id="${esc(task.id)}" aria-label="Delete task" title="Delete">${ICONS.x}</button>
                </div>
              </div>
            `;
                })
                .join('')
        }
      </div>
    </section>
  `;
}

function fmtEventLabel(ev) {
  if (ev.tool) return ev.tool;
  if (ev.event === 'PreInvocation') return 'Model';
  if (ev.event === 'SessionStart') return 'Session';
  if (ev.event === 'Stop') return 'Stop';
  return ev.event || 'Event';
}

function renderActivitySection(d) {
  const all = d.activity || [];
  const errCount = all.filter((e) => Boolean(e.error)).length;
  const expanded = state.showLogs || (errCount > 0 && state.errorsOnly);

  if (!expanded) {
    return `
      <section class="section" id="sec-activity">
        <button class="logs-toggle-bar" data-action="toggle-logs">
          <span class="hstack">${ICONS.activity} <span>${esc(t('logsBar'))}</span></span>
          <span class="${errCount > 0 ? 'tone-err' : 'caption'}">${esc(t('errorsCount', { n: errCount }))} ▸</span>
        </button>
      </section>
    `;
  }

  const filtered = state.errorsOnly ? all.filter((e) => Boolean(e.error)) : all;
  const limit = state.showAllLogs ? 25 : 5;
  const visible = filtered.slice(0, limit);

  return `
    <section class="section" id="sec-activity">
      <div class="section-head">
        <button class="ctrl-btn section-label" data-action="toggle-logs" style="padding:0">${ICONS.activity} ${esc(t('logsBar'))} ▾</button>
        <div class="hstack">
          <button class="ctrl-btn ${state.errorsOnly ? 'active' : ''}" data-action="toggle-errors-only">${esc(t('errorsOnly'))}</button>
        </div>
      </div>

      <div class="group">
        ${
          visible.length === 0
            ? `<div class="row"><span class="caption">${state.errorsOnly ? esc(t('noErrors')) : esc(t('waitingActivity'))}</span></div>`
            : visible
                .map(
                  (ev) => `
              <div class="row">
                <div class="row-main">
                  <span class="status-tag ${ev.error ? 'err' : ev.event === 'PreInvocation' ? 'info' : 'ok'}">${esc(fmtEventLabel(ev))}</span>
                  <span class="caption truncate" title="${esc(ev.error || ev.summary || ev.model || '')}">${esc(ev.error || ev.summary || ev.model || '—')}</span>
                </div>
                <span class="caption mono" style="flex-shrink:0">${esc(fmtTime(ev.ts))}</span>
              </div>
            `,
                )
                .join('')
        }
        ${
          filtered.length > 5
            ? `
          <div class="row row-interactive" role="button" tabindex="0" data-action="toggle-all-logs" style="justify-content:center">
            <span class="caption tone-info">${state.showAllLogs ? esc(t('collapse')) : `+${Math.min(25, filtered.length)}`}</span>
          </div>
        `
            : ''
        }
      </div>
    </section>
  `;
}

function render() {
  const root = document.getElementById('app');
  if (!root) return;

  const d = state.dashboard;
  if (!d) {
    root.innerHTML = `
      <div class="shell">
        <header class="topbar">
          <div class="topbar-left"><span class="live-dot ${state.error ? 'paused' : ''}"></span><span class="app-title">Cockpit</span></div>
        </header>
        <main class="page">
          <div class="group group-pad hstack" style="justify-content:space-between">
            <span class="${state.error ? 'tone-err' : 'muted'}">${esc(state.error || t('loading'))}</span>
            ${state.error ? `<button class="btn sm" data-action="refresh">${esc(t('retry'))}</button>` : ''}
          </div>
        </main>
      </div>
    `;
    return;
  }

  const activeEl = document.activeElement;
  const activeId = activeEl?.id || null;
  const selStart = typeof activeEl?.selectionStart === 'number' ? activeEl.selectionStart : null;
  const selEnd = typeof activeEl?.selectionEnd === 'number' ? activeEl.selectionEnd : null;

  root.innerHTML = `
    <div class="shell">
      <header class="topbar">
        <div class="topbar-left">
          <span class="live-dot ${state.autoRefresh ? '' : 'paused'}" title="${state.autoRefresh ? 'Auto-sync (5s)' : 'Paused'}"></span>
          <span class="app-title">Cockpit</span>
          ${d.git?.isRepo ? `<span class="branch-chip truncate">${esc(d.git.branch)}</span>` : ''}
        </div>
        <div class="topbar-right">
          <button class="ctrl-btn" data-action="toggle-lang" aria-label="Switch language">${state.lang.toUpperCase()}</button>
          <button class="ctrl-btn ${state.inFlight ? 'spinning' : ''}" data-action="refresh" aria-label="Refresh" title="Refresh">${ICONS.refresh}</button>
          <button class="ctrl-btn ${state.showSettings ? 'active' : ''}" data-action="toggle-settings" aria-label="Settings" title="${esc(t('settings'))}">${ICONS.sliders}</button>
        </div>
      </header>

      <main class="page">
        ${state.error ? `<div class="advisor-banner err"><span>${esc(state.error)}</span><button class="btn sm" data-action="refresh">${esc(t('retry'))}</button></div>` : ''}
        ${renderSettingsDrawer(d)}
        ${renderQuotaSection(d)}
        ${renderActionsSection(d)}
        ${renderGitSection(d)}
        ${renderTasksSection(d)}
        ${renderActivitySection(d)}
      </main>

      ${state.toast ? `<div class="toast" role="status" aria-live="polite">${esc(state.toast)}</div>` : ''}
    </div>
  `;

  if (activeId) {
    const restored = document.getElementById(activeId);
    if (restored && typeof restored.focus === 'function') {
      restored.focus({ preventScroll: true });
      if (selStart !== null && typeof restored.setSelectionRange === 'function') {
        try {
          restored.setSelectionRange(selStart, selEnd ?? selStart);
        } catch {
          // ignore non-text inputs
        }
      }
    }
  }
}

function scrollToInitialTab(tab) {
  if (!tab || state.initialTabScrolled) return;
  const el = document.getElementById(`sec-${tab}`);
  if (el) {
    state.initialTabScrolled = true;
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

document.addEventListener('click', async (e) => {
  const el = e.target.closest('[data-action]');
  if (!el) return;
  const action = el.dataset.action;

  try {
    if (action === 'open-file') {
      e.stopPropagation();
      if (el.dataset.abspath) await openFileInAuxPane(el.dataset.abspath);
      return;
    }
    if (action === 'refresh') {
      await refreshDashboard(undefined, true);
      showToast(t('refreshed'));
      return;
    }
    if (action === 'toggle-lang') {
      state.lang = state.lang === 'en' ? 'fr' : 'en';
      try { localStorage.setItem('cockpit_lang', state.lang); } catch {}
      render();
      return;
    }
    if (action === 'toggle-settings') {
      state.showSettings = !state.showSettings;
      if (!state.showSettings) state.settingsDraft = null;
      render();
      return;
    }
    if (action === 'toggle-fallback-cal') {
      state.showFallbackCal = !state.showFallbackCal;
      render();
      return;
    }
    if (action === 'save-quota-config') {
      const l5 = Number(document.getElementById('inp-limit-5h')?.value);
      const l7 = Number(document.getElementById('inp-limit-7d')?.value);
      const left5 = Number(document.getElementById('inp-left-5h')?.value);
      const left7 = Number(document.getElementById('inp-left-7d')?.value);
      const res = await callAppTool('cockpit_quota_config', {
        window5hLimit: l5,
        window7dLimit: l7,
        left5hPercent: left5,
        left7dPercent: left7,
      });
      if (res?.dashboard) state.dashboard = res.dashboard;
      state.showSettings = false;
      state.settingsDraft = null;
      showToast(t('calSaved'));
      render();
      return;
    }
    if (action === 'clear-telemetry') {
      const res = await callAppTool('cockpit_quota_config', { clearLog: true });
      if (res?.dashboard) state.dashboard = res.dashboard;
      showToast(t('logsCleared'));
      render();
      return;
    }
    if (action === 'set-workspace') {
      const val = document.getElementById('ws-custom')?.value?.trim();
      if (val) {
        state.selectedDiff = null;
        state.settingsDraft = null;
        await refreshDashboard(val);
        showToast(t('wsUpdated'));
      }
      return;
    }
    if (action === 'git-checkpoint') {
      const ws = state.dashboard?.git?.workspacePath;
      if (!ws) return;
      const res = await callAppTool('cockpit_git_action', { workspacePath: ws, action: 'checkpoint' });
      await refreshDashboard();
      showToast(t('checkpointOk', { hash: res?.hash || '' }));
      return;
    }
    if (action === 'git-undo-file') {
      const ws = state.dashboard?.git?.workspacePath;
      const filePath = el.dataset.file;
      if (!ws || !filePath) return;
      await callAppTool('cockpit_git_action', { workspacePath: ws, action: 'undo_file', filePath });
      state.selectedDiff = null;
      await refreshDashboard();
      showToast(t('undoOk', { file: filePath }));
      return;
    }
    if (action === 'view-diff') {
      const filePath = el.dataset.file;
      const ws = state.dashboard?.git?.workspacePath;
      if (ws && filePath) {
        if (state.selectedDiff?.filePath === filePath) {
          state.selectedDiff = null;
          render();
          return;
        }
        const res = await callAppTool('cockpit_git_diff', { workspacePath: ws, filePath });
        if (res?.ok) {
          state.selectedDiff = res;
          render();
        }
      }
      return;
    }
    if (action === 'close-diff') {
      state.selectedDiff = null;
      render();
      return;
    }
    if (action === 'toggle-all-files') {
      state.showAllFiles = !state.showAllFiles;
      render();
      return;
    }
    if (action === 'toggle-add-action') {
      state.showAddAction = !state.showAddAction;
      render();
      return;
    }
    if (action === 'create-action') {
      const label = document.getElementById('qa-label')?.value?.trim();
      const prompt = document.getElementById('qa-prompt')?.value?.trim();
      if (!label || !prompt) {
        showToast('Label and prompt required');
        return;
      }
      const res = await callAppTool('cockpit_action_mutate', {
        action: 'add',
        label,
        prompt,
        mode: 'send',
      });
      if (res?.quickActions && state.dashboard) {
        state.dashboard.quickActions = res.quickActions;
        state.showAddAction = false;
        showToast('Action added');
        render();
      }
      return;
    }
    if (action === 'delete-action') {
      const res = await callAppTool('cockpit_action_mutate', { action: 'delete', id: el.dataset.id });
      if (res?.quickActions && state.dashboard) {
        state.dashboard.quickActions = res.quickActions;
        render();
      }
      return;
    }
    if (action === 'reset-actions' || action === 'preset-student') {
      const act = action === 'preset-student' ? 'preset_student' : 'reset';
      const res = await callAppTool('cockpit_action_mutate', { action: act });
      if (res?.quickActions && state.dashboard) {
        state.dashboard.quickActions = res.quickActions;
        state.showAddAction = false;
        showToast('Actions updated');
        render();
      }
      return;
    }
    if (action === 'run-quick-action') {
      const item = state.dashboard?.quickActions?.find((a) => a.id === el.dataset.id);
      if (item) await sendPrompt(item.prompt, item.mode);
      return;
    }
    if (action === 'fix-last-error') {
      const latestErr = (state.dashboard?.activity || []).find((ev) => Boolean(ev.error));
      if (latestErr) {
        await sendPrompt(`Diagnose and fix this recent error:\n\`${latestErr.error}\``, 'send');
      }
      return;
    }
    if (action === 'add-task') {
      const inp = document.getElementById('task-input');
      const title = (inp?.value ?? state.taskDraft).trim();
      if (!title) {
        inp?.focus();
        return;
      }
      const res = await callAppTool('cockpit_task_mutate', { action: 'add', title, priority: 'med' });
      if (res?.ok && res?.tasks && state.dashboard) {
        state.taskDraft = '';
        state.dashboard.tasks = res.tasks;
        render();
      }
      return;
    }
    if (action === 'toggle-task') {
      const task = state.dashboard?.tasks?.find((x) => x.id === el.dataset.id);
      if (!task) return;
      const nextStatus = task.status === 'done' ? 'todo' : 'done';
      const res = await callAppTool('cockpit_task_mutate', {
        action: 'update',
        id: task.id,
        status: nextStatus,
      });
      if (res?.ok && res?.tasks && state.dashboard) {
        state.dashboard.tasks = res.tasks;
        render();
      }
      return;
    }
    if (action === 'delete-task') {
      const res = await callAppTool('cockpit_task_mutate', { action: 'delete', id: el.dataset.id });
      if (res?.ok && res?.tasks && state.dashboard) {
        state.dashboard.tasks = res.tasks;
        render();
      }
      return;
    }
    if (action === 'clear-done-tasks') {
      const res = await callAppTool('cockpit_task_mutate', { action: 'clear_done' });
      if (res?.tasks && state.dashboard) {
        state.dashboard.tasks = res.tasks;
        render();
      }
      return;
    }
    if (action === 'send-task') {
      const task = state.dashboard?.tasks?.find((x) => x.id === el.dataset.id);
      if (task) await launchTaskInBackground(task);
      return;
    }
    if (action === 'toggle-logs') {
      state.showLogs = !state.showLogs;
      render();
      return;
    }
    if (action === 'toggle-errors-only') {
      state.errorsOnly = !state.errorsOnly;
      render();
      return;
    }
    if (action === 'toggle-all-logs') {
      state.showAllLogs = !state.showAllLogs;
      render();
      return;
    }
  } catch (err) {
    showToast(err?.message || 'Action failed');
  }
});

document.addEventListener('input', (e) => {
  const id = e.target?.id;
  if (id === 'task-input') state.taskDraft = e.target.value;
  if (state.settingsDraft) {
    if (id === 'ws-custom') state.settingsDraft.ws = e.target.value;
    if (id === 'inp-left-5h') state.settingsDraft.left5h = e.target.value;
    if (id === 'inp-left-7d') state.settingsDraft.left7d = e.target.value;
    if (id === 'inp-limit-5h') state.settingsDraft.limit5h = e.target.value;
    if (id === 'inp-limit-7d') state.settingsDraft.limit7d = e.target.value;
  }
});

document.addEventListener('change', async (e) => {
  if (e.target?.id === 'ws-select') {
    state.selectedDiff = null;
    state.settingsDraft = null;
    await refreshDashboard(e.target.value);
  }
});

document.addEventListener('keydown', async (e) => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target?.classList?.contains('row-interactive')) {
    e.preventDefault();
    e.target.click();
    return;
  }
  if (e.key === 'Enter' && e.target?.id === 'ws-custom') {
    e.preventDefault();
    const val = e.target.value.trim();
    if (val) {
      state.selectedDiff = null;
      state.settingsDraft = null;
      await refreshDashboard(val);
      showToast(t('wsUpdated'));
    }
    return;
  }
  if (e.key === 'Enter' && e.target?.id === 'task-input') {
    e.preventDefault();
    const title = e.target.value.trim();
    if (!title) return;
    try {
      const res = await callAppTool('cockpit_task_mutate', { action: 'add', title, priority: 'med' });
      if (res?.ok && res?.tasks && state.dashboard) {
        state.taskDraft = '';
        state.dashboard.tasks = res.tasks;
        render();
      }
    } catch (err) {
      showToast(err?.message || 'Task error');
    }
  }
});

app.ontoolinput = () => render();
app.ontoolresult = (result) => {
  if (result?.structuredContent?.dashboard) {
    state.dashboard = result.structuredContent.dashboard;
    state.error = null;
  }
  render();
  if (result?.structuredContent?.initialTab) {
    scrollToInitialTab(result.structuredContent.initialTab);
  }
};
app.onhostcontextchanged = (ctx) => {
  if (ctx?.theme) applyDocumentTheme(ctx.theme);
  if (ctx?.styles?.variables) applyHostStyleVariables(ctx.styles.variables);
};

let refreshTimer = null;

app.onteardown = () => {
  if (refreshTimer) {
    clearInterval(refreshTimer);
    refreshTimer = null;
  }
  if (state.toastTimer) {
    clearTimeout(state.toastTimer);
    state.toastTimer = null;
  }
};

async function boot() {
  render();
  await app.connect();
  state.capabilities = app.getHostCapabilities() || {};
  const ctx = app.getHostContext();
  if (ctx?.theme) applyDocumentTheme(ctx.theme);
  if (ctx?.styles?.variables) applyHostStyleVariables(ctx.styles.variables);

  if (!state.dashboard) {
    await refreshDashboard();
  } else {
    render();
  }

  refreshTimer = setInterval(() => {
    if (state.autoRefresh && !document.hidden) {
      refreshDashboard();
    }
  }, 5000);
}

boot().catch((err) => {
  state.error = err?.message || t('connErr');
  render();
});
