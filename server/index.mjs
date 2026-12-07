import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  registerAppResource,
  registerAppTool,
  RESOURCE_MIME_TYPE,
} from '@modelcontextprotocol/ext-apps/server';
import { z } from 'zod';
import { CockpitStore } from './store.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PLUGIN_ROOT = path.resolve(__dirname, '..');

function parseArg(flag, fallback) {
  const prefix = `${flag}=`;
  const hit = process.argv.find((a) => a.startsWith(prefix));
  if (hit) return hit.slice(prefix.length);
  const idx = process.argv.indexOf(flag);
  if (idx !== -1 && process.argv[idx + 1]) return process.argv[idx + 1];
  return fallback;
}

const DATA_DIR = parseArg(
  '--data_dir',
  process.env.PLUGIN_DATA || path.join(PLUGIN_ROOT, '.data'),
);
const HTML_PATH =
  process.env.COCKPIT_APP_HTML || path.join(PLUGIN_ROOT, 'dist', 'app.html');
const APP_URI = 'ui://cockpit/app.html';

const store = new CockpitStore(DATA_DIR);

const server = new McpServer({
  name: 'cockpit',
  version: '1.4.0',
});

// 1. Register the single-file MCP App HTML resource
registerAppResource(
  server,
  'cockpit-ui',
  APP_URI,
  {
    title: 'Antigravity Cockpit UI',
    description: 'Panneau de contrôle latéral Antigravity (Quota, Git, Actions, Tâches, Activité)',
    mimeType: RESOURCE_MIME_TYPE,
  },
  async () => {
    let html = '<!doctype html><html><body><p>UI non compilée. Lancez npm run build:ui.</p></body></html>';
    try {
      html = fs.readFileSync(HTML_PATH, 'utf8');
    } catch {
      // fallback message above
    }
    return {
      contents: [
        {
          uri: APP_URI,
          mimeType: RESOURCE_MIME_TYPE,
          text: html,
          _meta: {
            ui: {
              prefersBorder: false,
              csp: {},
            },
          },
        },
      ],
    };
  },
);

// 2. Main entrypoint tool (aux_pane + global sidebar + callable by model)
registerAppTool(
  server,
  'open_cockpit',
  {
    title: 'Antigravity Cockpit',
    description:
      'Ouvre le panneau de contrôle latéral Cockpit (consommation 5h/semaine, statut Git, actions rapides, checklist partagée, journal des hooks).',
    inputSchema: {
      tab: z
        .enum(['quota', 'git', 'actions', 'tasks', 'activity'])
        .optional()
        .describe('Onglet à afficher à l’ouverture.'),
      workspacePath: z
        .string()
        .max(1024)
        .optional()
        .describe('Chemin absolu du workspace à inspecter.'),
    },
    _meta: {
      ui: { resourceUri: APP_URI },
      'com.google.antigravity/ui': {
        entrypoints: [
          { type: 'aux_pane', title: 'Cockpit' },
          { type: 'global', title: 'Cockpit' },
        ],
      },
    },
  },
  async ({ tab, workspacePath } = {}) => {
    const dashboard = await store.getDashboard(workspacePath || null, {
      forceUsage: true,
      scopeActivityToWorkspace: true,
    });
    const officialGroups = dashboard.quota?.official?.ok ? dashboard.quota.official.groups : [];
    const officialText =
      officialGroups.length > 0
        ? officialGroups
            .map(
              (g) =>
                `${g.shortName}: ${g.buckets.map((b) => `${b.window}=${b.leftPercent}%`).join(', ')}`,
            )
            .join(' | ')
        : `Local 5h: ${dashboard.quota.window5h.invocations} appels`;
    const summary = [
      `Cockpit ouvert.`,
      officialText,
      dashboard.git.isRepo
        ? `Git: ${dashboard.git.repoName} @ ${dashboard.git.branch} (${dashboard.git.dirtyCount} modifiés)`
        : 'Git: aucun dépôt actif',
      `Tâches: ${dashboard.tasks.filter((t) => t.status !== 'done').length} en cours / ${dashboard.tasks.length} total`,
    ].join(' | ');

    return {
      content: [{ type: 'text', text: summary }],
      structuredContent: {
        initialTab: tab || 'quota',
        dashboard,
      },
    };
  },
);

// 3. Model-callable shared task checklist tool
server.registerTool(
  'manage_tasks',
  {
    title: 'Gérer les tâches du Cockpit',
    description:
      'Permet à l’agent de lire, ajouter, mettre à jour ou supprimer des tâches dans la checklist partagée du panneau Cockpit.',
    inputSchema: {
      action: z.enum(['list', 'add', 'toggle', 'update', 'delete', 'clear_done']),
      id: z.string().max(64).optional(),
      title: z.string().max(300).optional(),
      status: z.enum(['todo', 'doing', 'done']).optional(),
      priority: z.enum(['low', 'med', 'high']).optional(),
      projectPath: z.string().max(1024).optional(),
      conversationId: z.string().max(128).optional(),
    },
  },
  async (args) => {
    if (args.action === 'list') {
      const state = store.loadState();
      return {
        content: [
          {
            type: 'text',
            text:
              state.tasks.length === 0
                ? 'Aucune tâche dans le Cockpit.'
                : state.tasks
                    .map((t) => `[${t.status}] (${t.id}) [${t.priority}] ${t.title}`)
                    .join('\n'),
          },
        ],
        structuredContent: { ok: true, tasks: state.tasks },
      };
    }
    const res = store.mutateTask(args);
    return {
      isError: !res.ok,
      content: [
        {
          type: 'text',
          text: res.ok
            ? `Action "${args.action}" effectuée (${res.tasks.length} tâches au total).`
            : `Erreur: ${res.error}`,
        },
      ],
      structuredContent: res,
    };
  },
);

// 4. App-only tools (hidden from the model, called by the Cockpit iframe)
registerAppTool(
  server,
  'cockpit_get_dashboard',
  {
    title: 'Cockpit Dashboard Snapshot',
    description: 'App-only: récupère l’état complet du tableau de bord Cockpit.',
    inputSchema: {
      workspacePath: z.string().max(1024).optional(),
      forceUsage: z.boolean().optional(),
    },
    _meta: { ui: { resourceUri: APP_URI, visibility: ['app'] } },
  },
  async ({ workspacePath, forceUsage } = {}) => {
    const dashboard = await store.getDashboard(workspacePath || null, {
      forceUsage: Boolean(forceUsage),
    });
    return {
      content: [{ type: 'text', text: 'ok' }],
      structuredContent: { dashboard },
    };
  },
);

registerAppTool(
  server,
  'cockpit_task_mutate',
  {
    title: 'Cockpit Task Mutate',
    description: 'App-only: modifie les tâches depuis l’interface.',
    inputSchema: {
      action: z.enum(['add', 'toggle', 'update', 'delete', 'clear_done']),
      id: z.string().max(64).optional(),
      title: z.string().max(300).optional(),
      status: z.enum(['todo', 'doing', 'done']).optional(),
      priority: z.enum(['low', 'med', 'high']).optional(),
      projectPath: z.string().max(1024).optional(),
      conversationId: z.string().max(128).optional(),
    },
    _meta: { ui: { resourceUri: APP_URI, visibility: ['app'] } },
  },
  async (args) => {
    const res = store.mutateTask(args);
    return {
      isError: !res.ok,
      content: [{ type: 'text', text: res.ok ? 'ok' : res.error || 'error' }],
      structuredContent: res,
    };
  },
);

registerAppTool(
  server,
  'cockpit_action_mutate',
  {
    title: 'Cockpit Quick Action Mutate',
    description: 'App-only: ajoute, supprime ou réinitialise les boutons d’actions rapides.',
    inputSchema: {
      action: z.enum(['add', 'delete', 'reset', 'preset_student']),
      id: z.string().max(64).optional(),
      label: z.string().max(80).optional(),
      icon: z.string().max(16).optional(),
      prompt: z.string().max(2000).optional(),
      mode: z.enum(['send', 'context']).optional(),
    },
    _meta: { ui: { resourceUri: APP_URI, visibility: ['app'] } },
  },
  async (args) => {
    const res = store.mutateQuickAction(args);
    return {
      isError: !res.ok,
      content: [{ type: 'text', text: res.ok ? 'ok' : res.error || 'error' }],
      structuredContent: res,
    };
  },
);

registerAppTool(
  server,
  'cockpit_quota_config',
  {
    title: 'Cockpit Quota Config',
    description: 'App-only: met à jour les budgets 5h/7j, calibre avec View Usage ou purge le journal.',
    inputSchema: {
      window5hLimit: z.number().finite().int().min(1).max(100000).optional(),
      window7dLimit: z.number().finite().int().min(1).max(1000000).optional(),
      left5hPercent: z.number().finite().min(0).max(100).optional(),
      left7dPercent: z.number().finite().min(0).max(100).optional(),
      clearLog: z.boolean().optional(),
    },
    _meta: { ui: { resourceUri: APP_URI, visibility: ['app'] } },
  },
  async (args) => {
    const res = store.updateQuotaConfig(args);
    const dashboard = await store.getDashboard(null, { forceUsage: false });
    return {
      isError: !res.ok,
      content: [{ type: 'text', text: 'ok' }],
      structuredContent: { ...res, dashboard },
    };
  },
);

registerAppTool(
  server,
  'cockpit_git_diff',
  {
    title: 'Cockpit Git Diff',
    description: 'App-only: récupère le diff Git d’un fichier.',
    inputSchema: {
      workspacePath: z.string().min(1).max(1024),
      filePath: z.string().min(1).max(1024),
    },
    _meta: { ui: { resourceUri: APP_URI, visibility: ['app'] } },
  },
  async ({ workspacePath, filePath }) => {
    const res = await store.getGitDiff(workspacePath, filePath);
    return {
      isError: !res.ok,
      content: [{ type: 'text', text: res.ok ? 'ok' : res.error || 'error' }],
      structuredContent: res,
    };
  },
);

registerAppTool(
  server,
  'cockpit_git_action',
  {
    title: 'Cockpit Git Action',
    description: 'App-only: creates a WIP checkpoint commit or reverts a tracked file.',
    inputSchema: {
      workspacePath: z.string().min(1).max(1024),
      action: z.enum(['checkpoint', 'undo_file']),
      filePath: z.string().max(1024).optional(),
      message: z.string().max(200).optional(),
    },
    _meta: { ui: { resourceUri: APP_URI, visibility: ['app'] } },
  },
  async ({ workspacePath, action, filePath, message }) => {
    const res = await store.gitAction(workspacePath, { action, filePath, message });
    return {
      isError: !res.ok,
      content: [{ type: 'text', text: res.ok ? 'ok' : res.error || 'error' }],
      structuredContent: res,
    };
  },
);

const transport = new StdioServerTransport();
await server.connect(transport);
