import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

function resolveAgyBin() {
  if (process.env.AGY_BIN) return process.env.AGY_BIN;
  const binName = process.platform === 'win32' ? 'agy.exe' : 'agy';
  const localBin = path.join(os.homedir(), '.local', 'bin', binName);
  if (fs.existsSync(localBin)) return localBin;
  return 'agy';
}

const AGY_BIN = resolveAgyBin();
const USAGE_CACHE_TTL_MS = 45 * 1000;

const FIVE_HOURS_MS = 5 * 60 * 60 * 1000;
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;
const LOCK_STALE_MS = 5000;

function localDateKey(ts) {
  const d = new Date(ts);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function isExistingDir(p) {
  if (!p || typeof p !== 'string') return false;
  try {
    return fs.statSync(p).isDirectory();
  } catch {
    return false;
  }
}

const STUDENT_QUICK_ACTIONS = [
  {
    id: 'qa-explain',
    label: 'Explain for defense',
    icon: '🎓',
    mode: 'send',
    prompt: 'Explain the architecture and key design choices of this module clearly so I can present it in a technical defense.',
  },
  {
    id: 'qa-tests',
    label: 'Tests & edge cases',
    icon: '🧪',
    mode: 'send',
    prompt: 'Write or run unit tests covering the main paths and edge cases of the current changes, then summarize results.',
  },
  {
    id: 'qa-review',
    label: 'Code review',
    icon: '🔍',
    mode: 'send',
    prompt: 'Do a concise code review of the current Git changes (bugs, edge cases, security, readability).',
  },
  {
    id: 'qa-readme',
    label: 'Submission README',
    icon: '📄',
    mode: 'send',
    prompt: 'Draft or update a clean README.md for project submission (setup, usage, architecture).',
  },
  {
    id: 'qa-commit',
    label: 'Prepare commit',
    icon: '📦',
    mode: 'send',
    prompt: 'Inspect `git status` and `git diff`, then propose a clear Conventional Commits message.',
  },
];

const DEFAULT_QUICK_ACTIONS = [
  {
    id: 'qa-tests',
    label: 'Run tests',
    icon: '🧪',
    mode: 'send',
    prompt: 'Run the project test suite and summarize results or failures.',
  },
  {
    id: 'qa-review',
    label: 'Code review',
    icon: '🔍',
    mode: 'send',
    prompt: 'Do a concise code review of the current Git changes (quality, potential bugs, security).',
  },
  {
    id: 'qa-commit',
    label: 'Prepare commit',
    icon: '📦',
    mode: 'send',
    prompt: 'Inspect `git status` and `git diff`, then propose a clear Conventional Commits message.',
  },
  {
    id: 'qa-status',
    label: 'Status check',
    icon: '📋',
    mode: 'send',
    prompt: 'Give a quick status update: what is done, what remains, and update Cockpit tasks.',
  },
  {
    id: 'qa-debug',
    label: 'Quick diagnose',
    icon: '🩺',
    mode: 'send',
    prompt: 'Diagnose the latest issue or error encountered in the workspace without editing code before confirmation.',
  },
];

const DEFAULT_STATE = {
  tasks: [],
  quickActions: DEFAULT_QUICK_ACTIONS,
  quotaConfig: {
    window5hLimit: 120,
    window7dLimit: 400,
    calibration: {
      used5hAtCal: null,
      calibrated5hAt: null,
      used7dAtCal: null,
      calibrated7dAt: null,
    },
  },
  activeWorkspace: null,
  savedWorkspaces: [],
};

export class CockpitStore {
  constructor(dataDir) {
    this.dataDir = dataDir;
    fs.mkdirSync(this.dataDir, { recursive: true, mode: 0o700 });
    this.statePath = path.join(this.dataDir, 'state.json');
    this.lockPath = `${this.statePath}.lock`;
    this.eventsPath = path.join(this.dataDir, 'events.jsonl');
    this._usageCache = { ts: 0, data: null, error: null };
    this._usageInFlight = null;
  }

  withStateLock(fn) {
    const deadline = Date.now() + 1500;
    let acquired = false;
    while (!acquired) {
      try {
        const fd = fs.openSync(this.lockPath, 'wx', 0o600);
        fs.closeSync(fd);
        acquired = true;
      } catch (err) {
        if (err && err.code === 'EEXIST') {
          try {
            const st = fs.statSync(this.lockPath);
            if (Date.now() - st.mtimeMs > LOCK_STALE_MS) {
              fs.unlinkSync(this.lockPath);
              continue;
            }
          } catch {
            // lock disappeared, retry
          }
          if (Date.now() > deadline) break;
          Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 15);
          continue;
        }
        break;
      }
    }
    try {
      return fn();
    } finally {
      if (acquired) {
        try {
          fs.unlinkSync(this.lockPath);
        } catch {
          // ignore
        }
      }
    }
  }

  loadState() {
    try {
      const raw = fs.readFileSync(this.statePath, 'utf8');
      const parsed = JSON.parse(raw);
      const validStatuses = new Set(['todo', 'doing', 'done']);
      const validPriorities = new Set(['low', 'med', 'high']);
      const tasks = Array.isArray(parsed.tasks)
        ? parsed.tasks
            .filter((t) => t && typeof t === 'object' && typeof t.id === 'string' && typeof t.title === 'string')
            .map((t) => ({
              ...t,
              status: validStatuses.has(t.status) ? t.status : 'todo',
              priority: validPriorities.has(t.priority) ? t.priority : 'med',
            }))
        : [];
      const w5 = Number(parsed.quotaConfig?.window5hLimit);
      const w7 = Number(parsed.quotaConfig?.window7dLimit);
      return {
        tasks,
        quickActions:
          Array.isArray(parsed.quickActions) && parsed.quickActions.length > 0
            ? parsed.quickActions
            : DEFAULT_QUICK_ACTIONS,
        quotaConfig: {
          window5hLimit: Number.isFinite(w5) && w5 >= 1 ? w5 : 120,
          window7dLimit: Number.isFinite(w7) && w7 >= 1 ? w7 : 400,
          calibration: {
            used5hAtCal: parsed.quotaConfig?.calibration?.used5hAtCal ?? null,
            calibrated5hAt: parsed.quotaConfig?.calibration?.calibrated5hAt ?? null,
            used7dAtCal: parsed.quotaConfig?.calibration?.used7dAtCal ?? null,
            calibrated7dAt: parsed.quotaConfig?.calibration?.calibrated7dAt ?? null,
          },
        },
        activeWorkspace:
          typeof parsed.activeWorkspace === 'string' && parsed.activeWorkspace.trim()
            ? parsed.activeWorkspace.trim()
            : null,
        savedWorkspaces: Array.isArray(parsed.savedWorkspaces) ? parsed.savedWorkspaces : [],
      };
    } catch {
      return structuredClone(DEFAULT_STATE);
    }
  }

  saveState(state) {
    const tmpPath = `${this.statePath}.${process.pid}.${Date.now()}.tmp`;
    try {
      fs.writeFileSync(tmpPath, JSON.stringify(state, null, 2), { encoding: 'utf8', mode: 0o600 });
      fs.renameSync(tmpPath, this.statePath);
    } finally {
      if (fs.existsSync(tmpPath)) {
        try {
          fs.unlinkSync(tmpPath);
        } catch {
          // ignore
        }
      }
    }
    return state;
  }

  readEvents(maxBytes = 4 * 1024 * 1024) {
    if (!fs.existsSync(this.eventsPath)) return [];
    try {
      const stat = fs.statSync(this.eventsPath);
      let raw = '';
      if (stat.size <= maxBytes) {
        raw = fs.readFileSync(this.eventsPath, 'utf8');
      } else {
        const fd = fs.openSync(this.eventsPath, 'r');
        try {
          const buf = Buffer.alloc(maxBytes);
          fs.readSync(fd, buf, 0, maxBytes, stat.size - maxBytes);
          raw = buf.toString('utf8');
          const firstNl = raw.indexOf('\n');
          if (firstNl !== -1) raw = raw.slice(firstNl + 1);
        } finally {
          fs.closeSync(fd);
        }
      }
      const events = [];
      for (const line of raw.split('\n')) {
        if (!line.trim()) continue;
        try {
          events.push(JSON.parse(line));
        } catch {
          // Ignore partial or malformed lines
        }
      }
      return events;
    } catch {
      return [];
    }
  }

  clearEvents() {
    try {
      fs.writeFileSync(this.eventsPath, '', { encoding: 'utf8', mode: 0o600 });
    } catch {
      // ignore
    }
  }

  computeQuota(events, quotaConfig) {
    const now = Date.now();
    const cutoff5h = now - FIVE_HOURS_MS;
    const cutoff7d = now - SEVEN_DAYS_MS;

    let inv5h = 0;
    let tools5h = 0;
    let err5h = 0;
    let oldestInv5h = null;

    let inv7d = 0;
    let tools7d = 0;
    let err7d = 0;

    const modelMap = new Map();

    // Prepare 7-day daily buckets in local timezone (oldest -> today)
    const dailyBuckets = [];
    const bucketByDate = new Map();
    for (let i = 6; i >= 0; i--) {
      const tsDay = now - i * 24 * 60 * 60 * 1000;
      const d = new Date(tsDay);
      const key = localDateKey(tsDay);
      const label = d.toLocaleDateString('fr-FR', { weekday: 'short' }).replace('.', '');
      const bucket = { date: key, label, invocations: 0, toolCalls: 0 };
      dailyBuckets.push(bucket);
      bucketByDate.set(key, bucket);
    }

    for (const ev of events) {
      const ts = typeof ev.ts === 'number' ? ev.ts : Date.parse(ev.ts || '');
      if (!Number.isFinite(ts) || ts < cutoff7d) continue;

      const isInv = ev.event === 'PreInvocation';
      const isTool = ev.event === 'PostToolUse';
      const hasErr = Boolean(ev.error);
      const model = (ev.model && String(ev.model).trim()) || 'default';

      if (isInv) {
        inv7d++;
        const dayKey = localDateKey(ts);
        const b = bucketByDate.get(dayKey);
        if (b) b.invocations++;

        const entry = modelMap.get(model) || { model, count5h: 0, count7d: 0 };
        entry.count7d++;
        if (ts >= cutoff5h) {
          inv5h++;
          entry.count5h++;
          if (oldestInv5h === null || ts < oldestInv5h) oldestInv5h = ts;
        }
        modelMap.set(model, entry);
      }

      if (isTool) {
        tools7d++;
        const dayKey = localDateKey(ts);
        const b = bucketByDate.get(dayKey);
        if (b) b.toolCalls++;
        if (hasErr) err7d++;
        if (ts >= cutoff5h) {
          tools5h++;
          if (hasErr) err5h++;
        }
      }
    }

    const limit5h = Math.max(1, Number.isFinite(Number(quotaConfig.window5hLimit)) ? Number(quotaConfig.window5hLimit) : 120);
    const limit7d = Math.max(1, Number.isFinite(Number(quotaConfig.window7dLimit)) ? Number(quotaConfig.window7dLimit) : 400);
    const cal = quotaConfig.calibration || {};

    const hasCal5h =
      typeof cal.used5hAtCal === 'number' &&
      typeof cal.calibrated5hAt === 'number' &&
      cal.calibrated5hAt >= cutoff5h;
    const hasCal7d =
      typeof cal.used7dAtCal === 'number' &&
      typeof cal.calibrated7dAt === 'number' &&
      cal.calibrated7dAt >= cutoff7d;

    let invSinceCal5h = 0;
    let invSinceCal7d = 0;
    if (hasCal5h || hasCal7d) {
      for (const ev of events) {
        if (ev.event !== 'PreInvocation') continue;
        const ts = typeof ev.ts === 'number' ? ev.ts : Date.parse(ev.ts || '');
        if (!Number.isFinite(ts)) continue;
        if (hasCal5h && ts > cal.calibrated5hAt) invSinceCal5h++;
        if (hasCal7d && ts > cal.calibrated7dAt) invSinceCal7d++;
      }
    }

    const used5hPercent = hasCal5h
      ? Math.min(100, Math.max(0, Math.round(cal.used5hAtCal + (invSinceCal5h / limit5h) * 100)))
      : Math.min(100, Math.round((inv5h / limit5h) * 100));
    const used7dPercent = hasCal7d
      ? Math.min(100, Math.max(0, Math.round(cal.used7dAtCal + (invSinceCal7d / limit7d) * 100)))
      : Math.min(100, Math.round((inv7d / limit7d) * 100));

    const nextResetAt = oldestInv5h !== null ? oldestInv5h + FIVE_HOURS_MS : null;
    const resetInSeconds =
      nextResetAt !== null ? Math.max(0, Math.round((nextResetAt - now) / 1000)) : null;

    const byModel = Array.from(modelMap.values()).sort(
      (a, b) => b.count5h - a.count5h || b.count7d - a.count7d,
    );

    const oneHourAgo = now - 60 * 60 * 1000;
    let invLastHour = 0;
    for (const ev of events) {
      if (ev.event !== 'PreInvocation') continue;
      const ts = typeof ev.ts === 'number' ? ev.ts : Date.parse(ev.ts || '');
      if (Number.isFinite(ts) && ts >= oneHourAgo) invLastHour++;
    }

    return {
      window5h: {
        invocations: inv5h,
        toolCalls: tools5h,
        errors: err5h,
        burnRatePerHour: invLastHour,
        limit: limit5h,
        percent: used5hPercent,
        leftPercent: Math.max(0, 100 - used5hPercent),
        calibrated: hasCal5h,
        resetInSeconds,
        nextResetAt,
      },
      window7d: {
        invocations: inv7d,
        toolCalls: tools7d,
        errors: err7d,
        limit: limit7d,
        percent: used7dPercent,
        leftPercent: Math.max(0, 100 - used7dPercent),
        calibrated: hasCal7d,
        daily: dailyBuckets,
      },
      byModel,
      config: {
        window5hLimit: limit5h,
        window7dLimit: limit7d,
        calibration: cal,
      },
    };
  }

  discoverWorkspaces(events, state) {
    const seen = new Set();
    const list = [];
    const add = (p) => {
      if (!p || typeof p !== 'string') return;
      const clean = p.trim();
      if (!clean || seen.has(clean)) return;
      if (isExistingDir(clean)) {
        seen.add(clean);
        list.push(clean);
      }
    };

    if (state.activeWorkspace) add(state.activeWorkspace);
    for (const p of state.savedWorkspaces || []) add(p);

    for (let i = events.length - 1; i >= 0 && list.length < 12; i--) {
      const ev = events[i];
      if (Array.isArray(ev.workspacePaths)) {
        for (const wp of ev.workspacePaths) add(wp);
      }
      if (ev.cwd) add(ev.cwd);
    }

    return list;
  }

  async runGit(cwd, args) {
    const { stdout } = await execFileAsync('git', args, {
      cwd,
      encoding: 'utf8',
      timeout: 3000,
      maxBuffer: 2 * 1024 * 1024,
    });
    return stdout;
  }

  async inspectGit(workspacePath) {
    if (!isExistingDir(workspacePath)) {
      return {
        isRepo: false,
        workspacePath: workspacePath || null,
        reason: 'Aucun workspace détecté. Sélectionne un dossier ou envoie un message dans un projet.',
      };
    }

    try {
      const repoRoot = (await this.runGit(workspacePath, ['rev-parse', '--show-toplevel'])).trim();
      const statusRaw = await this.runGit(repoRoot, [
        '-c',
        'core.quotePath=false',
        'status',
        '--porcelain=v1',
        '-b',
        '-z',
      ]);
      const tokens = statusRaw.split('\0');

      let branch = 'HEAD';
      let upstream = null;
      let ahead = 0;
      let behind = 0;
      const files = [];

      for (let i = 0; i < tokens.length; i++) {
        const entry = tokens[i];
        if (!entry) continue;
        if (entry.startsWith('## ')) {
          const header = entry.slice(3);
          const [branchPart, trackPart] = header.split('...');
          branch = branchPart.replace(/^No commits yet on /, '').trim();
          if (trackPart) {
            const bracketMatch = trackPart.match(/\[(.+?)\]/);
            upstream = trackPart.replace(/\s*\[.+?\]/, '').trim();
            if (bracketMatch) {
              const aheadM = bracketMatch[1].match(/ahead (\d+)/);
              const behindM = bracketMatch[1].match(/behind (\d+)/);
              if (aheadM) ahead = Number(aheadM[1]);
              if (behindM) behind = Number(behindM[1]);
            }
          }
          continue;
        }
        const x = entry[0];
        const y = entry[1];
        const filePath = entry.slice(3);
        if ((x === 'R' || x === 'C') && i + 1 < tokens.length) {
          i++; // skip original source path in -z porcelain mode
        }
        files.push({
          status: `${x}${y}`.trim() || '?',
          path: filePath,
          absPath: path.join(repoRoot, filePath),
          staged: x !== ' ' && x !== '?',
          unstaged: y !== ' ' && y !== '?',
          untracked: x === '?' && y === '?',
        });
      }

      let numstatMap = new Map();
      try {
        const numRaw = await this.runGit(repoRoot, ['diff', '--numstat', '-z']);
        const numTokens = numRaw.split('\0').filter(Boolean);
        for (const row of numTokens) {
          const parts = row.split('\t');
          if (parts.length >= 3) {
            const added = parts[0] === '-' ? null : Number(parts[0]);
            const deleted = parts[1] === '-' ? null : Number(parts[1]);
            const p = parts.slice(2).join('\t');
            numstatMap.set(p, { added, deleted });
          }
        }
      } catch {
        // ignore numstat errors
      }

      for (const f of files) {
        const ns = numstatMap.get(f.path);
        if (ns) {
          f.added = ns.added;
          f.deleted = ns.deleted;
        }
      }

      let commits = [];
      try {
        const logRaw = await this.runGit(repoRoot, [
          'log',
          '-n',
          '5',
          '--pretty=format:%h%x1f%s%x1f%cr%x1f%an',
        ]);
        commits = logRaw
          .split('\n')
          .filter(Boolean)
          .map((row) => {
            const [hash, subject, relTime, author] = row.split('\x1f');
            return { hash, subject, relTime, author };
          });
      } catch {
        commits = [];
      }

      return {
        isRepo: true,
        workspacePath: repoRoot,
        repoName: path.basename(repoRoot),
        branch,
        upstream,
        ahead,
        behind,
        dirtyCount: files.length,
        files: files.slice(0, 60),
        commits,
      };
    } catch {
      return {
        isRepo: false,
        workspacePath,
        reason: 'Ce dossier n’est pas un dépôt Git.',
      };
    }
  }

  async getGitDiff(workspacePath, filePath) {
    if (!workspacePath || !filePath) {
      return { ok: false, error: 'Paramètres manquants.' };
    }
    try {
      const repoRootRaw = (await this.runGit(workspacePath, ['rev-parse', '--show-toplevel'])).trim();
      const realRoot = fs.realpathSync(repoRootRaw);
      const resolved = path.resolve(realRoot, filePath);

      const relResolved = path.relative(realRoot, resolved);
      if (!relResolved || relResolved.startsWith('..') || path.isAbsolute(relResolved)) {
        return { ok: false, error: 'Chemin hors du dépôt.' };
      }

      let realTarget = null;
      if (fs.existsSync(resolved)) {
        realTarget = fs.realpathSync(resolved);
        const relTarget = path.relative(realRoot, realTarget);
        if (!relTarget || relTarget.startsWith('..') || path.isAbsolute(relTarget)) {
          return { ok: false, error: 'Chemin hors du dépôt (symlink).' };
        }
      }

      let diff = '';
      try {
        diff = await this.runGit(realRoot, ['diff', 'HEAD', '--', relResolved]);
      } catch {
        // Repo may have no commits yet (no HEAD)
      }
      if (!diff.trim()) {
        try {
          diff = await this.runGit(realRoot, ['diff', '--', relResolved]);
        } catch {
          // ignore
        }
      }
      if (!diff.trim() && realTarget) {
        const st = fs.statSync(realTarget);
        if (st.isFile()) {
          const maxBytes = 8000;
          const fd = fs.openSync(realTarget, 'r');
          try {
            const buf = Buffer.alloc(Math.min(st.size, maxBytes));
            const bytesRead = fs.readSync(fd, buf, 0, buf.length, 0);
            const preview = buf.subarray(0, bytesRead).toString('utf8');
            return {
              ok: true,
              filePath: relResolved,
              isUntracked: true,
              truncated: st.size > maxBytes,
              diff: st.size > maxBytes ? `${preview}\n… (tronqué)` : preview,
            };
          } finally {
            fs.closeSync(fd);
          }
        }
      }
      const truncated = diff.length > 12000;
      return {
        ok: true,
        filePath: relResolved,
        isUntracked: false,
        truncated,
        diff: truncated ? `${diff.slice(0, 12000)}\n… (tronqué)` : diff,
      };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : String(err) };
    }
  }

  async fetchOfficialUsage(force = false) {
    const now = Date.now();
    if (!force && this._usageCache.data && now - this._usageCache.ts < USAGE_CACHE_TTL_MS) {
      return this._usageCache.data;
    }
    if (this._usageInFlight) {
      return this._usageInFlight;
    }

    this._usageInFlight = (async () => {
      try {
        const { stdout } = await execFileAsync(AGY_BIN, ['usage', '--json'], {
          timeout: 8000,
          maxBuffer: 1024 * 1024,
        });
        const parsed = JSON.parse(stdout);
        const rawGroups = parsed?.command?.data?.groups;
        if (!Array.isArray(rawGroups)) {
          throw new Error('Format agy usage inattendu');
        }

        const fetchedAt = Date.now();
        const groups = rawGroups.map((g) => ({
          name: g.name,
          shortName: g.name.includes('Gemini')
            ? 'Gemini'
            : g.name.includes('Claude')
              ? 'Claude & GPT'
              : g.name,
          buckets: (g.buckets || []).map((b) => {
            const frac =
              typeof b.remaining_fraction === 'number' && Number.isFinite(b.remaining_fraction)
                ? b.remaining_fraction
                : 1;
            const leftPercent = Math.min(100, Math.max(0, Math.round(frac * 100)));
            const resetTs = b.reset_time ? Date.parse(b.reset_time) : NaN;
            const resetInSeconds = Number.isFinite(resetTs)
              ? Math.max(0, Math.round((resetTs - fetchedAt) / 1000))
              : null;
            return {
              id: b.id,
              window: b.window,
              leftPercent,
              usedPercent: Math.max(0, 100 - leftPercent),
              resetTime: b.reset_time || null,
              resetInSeconds,
            };
          }),
        }));

        const result = { ok: true, fetchedAt, groups };
        this._usageCache = { ts: fetchedAt, data: result, error: null };
        return result;
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        this._usageCache.error = msg;
        return this._usageCache.data
          ? { ...this._usageCache.data, stale: true, error: msg }
          : { ok: false, error: msg, groups: [] };
      } finally {
        this._usageInFlight = null;
      }
    })();

    return this._usageInFlight;
  }

  async getDashboard(requestedWorkspace = null, { forceUsage = false, scopeActivityToWorkspace = false } = {}) {
    const state = this.loadState();
    const events = this.readEvents();
    const workspaces = this.discoverWorkspaces(events, state);

    let activeWorkspace = requestedWorkspace || state.activeWorkspace || workspaces[0] || null;
    if (requestedWorkspace && isExistingDir(requestedWorkspace)) {
      const cleanReq = path.resolve(requestedWorkspace);
      const needsUpdate =
        state.activeWorkspace !== cleanReq || !state.savedWorkspaces.includes(cleanReq);
      if (needsUpdate) {
        this.withStateLock(() => {
          const fresh = this.loadState();
          fresh.activeWorkspace = cleanReq;
          if (!fresh.savedWorkspaces.includes(cleanReq)) {
            fresh.savedWorkspaces = [cleanReq, ...fresh.savedWorkspaces].slice(0, 10);
          }
          this.saveState(fresh);
        });
      }
      activeWorkspace = cleanReq;
    }

    const [official, quota, git] = await Promise.all([
      this.fetchOfficialUsage(forceUsage),
      Promise.resolve(this.computeQuota(events, state.quotaConfig)),
      this.inspectGit(activeWorkspace),
    ]);
    quota.official = official;
    quota.advisor = this.computeQuotaAdvisor(official, quota);

    const liveByConv = new Map();
    for (let i = events.length - 1; i >= 0; i--) {
      const ev = events[i];
      if (ev.conversationId && !liveByConv.has(ev.conversationId)) {
        liveByConv.set(ev.conversationId, {
          event: ev.event,
          tool: ev.tool || null,
          ts: ev.ts,
          error: ev.error || null,
        });
      }
    }
    const enrichedTasks = state.tasks.map((t) =>
      t.conversationId && liveByConv.has(t.conversationId)
        ? { ...t, liveStatus: liveByConv.get(t.conversationId) }
        : t,
    );

    let filteredEvents = events;
    if (scopeActivityToWorkspace && activeWorkspace) {
      filteredEvents = events.filter(
        (ev) =>
          ev.cwd === activeWorkspace ||
          (Array.isArray(ev.workspacePaths) && ev.workspacePaths.includes(activeWorkspace)),
      );
    }
    const activity = filteredEvents.slice(-80).reverse();

    return {
      generatedAt: Date.now(),
      activeWorkspace,
      workspaces,
      quota,
      git,
      tasks: enrichedTasks,
      quickActions: state.quickActions,
      activity,
    };
  }

  computeQuotaAdvisor(official, localQuota) {
    if (!official?.ok || !Array.isArray(official.groups) || official.groups.length === 0) {
      return {
        level: 'info',
        code: 'local_only',
        burnRatePerHour: localQuota?.window5h?.burnRatePerHour || 0,
      };
    }
    const findPool = (kw) =>
      official.groups.find((g) => g.shortName?.toLowerCase().includes(kw) || g.name?.toLowerCase().includes(kw));
    const gemini = findPool('gemini');
    const claude = findPool('claude');
    const minLeft = (pool) =>
      pool?.buckets?.length ? Math.min(...pool.buckets.map((b) => b.leftPercent)) : null;

    const gLeft = minLeft(gemini);
    const cLeft = minLeft(claude);

    if (cLeft !== null && gLeft !== null && cLeft <= 25 && gLeft >= 45) {
      return {
        level: 'warn',
        code: 'switch_to_gemini',
        claudeLeft: cLeft,
        geminiLeft: gLeft,
        burnRatePerHour: localQuota?.window5h?.burnRatePerHour || 0,
      };
    }
    if (gLeft !== null && cLeft !== null && gLeft <= 20 && cLeft >= 45) {
      return {
        level: 'warn',
        code: 'switch_to_claude',
        claudeLeft: cLeft,
        geminiLeft: gLeft,
        burnRatePerHour: localQuota?.window5h?.burnRatePerHour || 0,
      };
    }
    const lowest = Math.min(...[gLeft, cLeft].filter((v) => v !== null));
    if (Number.isFinite(lowest) && lowest <= 15) {
      return {
        level: 'err',
        code: 'quota_critical',
        claudeLeft: cLeft,
        geminiLeft: gLeft,
        burnRatePerHour: localQuota?.window5h?.burnRatePerHour || 0,
      };
    }
    return {
      level: 'ok',
      code: 'healthy',
      claudeLeft: cLeft,
      geminiLeft: gLeft,
      burnRatePerHour: localQuota?.window5h?.burnRatePerHour || 0,
    };
  }

  async gitAction(workspacePath, { action, filePath, message }) {
    if (!isExistingDir(workspacePath)) {
      return { ok: false, error: 'Workspace introuvable.' };
    }
    try {
      const repoRootRaw = (await this.runGit(workspacePath, ['rev-parse', '--show-toplevel'])).trim();
      const realRoot = fs.realpathSync(repoRootRaw);

      if (action === 'checkpoint') {
        const status = await this.runGit(realRoot, ['status', '--porcelain=v1']);
        if (!status.trim()) {
          return { ok: false, error: 'Nothing to checkpoint (working tree clean).' };
        }
        const msg = (message && String(message).trim()) || `chore(checkpoint): cockpit snapshot`;
        await this.runGit(realRoot, ['add', '-A']);
        await this.runGit(realRoot, ['commit', '-m', msg]);
        const hash = (await this.runGit(realRoot, ['rev-parse', '--short', 'HEAD'])).trim();
        return { ok: true, action: 'checkpoint', hash, message: msg };
      }

      if (action === 'undo_file') {
        if (!filePath) return { ok: false, error: 'filePath missing.' };
        const resolved = path.resolve(realRoot, filePath);
        const rel = path.relative(realRoot, resolved);
        if (!rel || rel.startsWith('..') || path.isAbsolute(rel)) {
          return { ok: false, error: 'Path outside repository.' };
        }
        if (fs.existsSync(resolved)) {
          const realTarget = fs.realpathSync(resolved);
          const relReal = path.relative(realRoot, realTarget);
          if (!relReal || relReal.startsWith('..') || path.isAbsolute(relReal)) {
            return { ok: false, error: 'Path outside repository (symlink).' };
          }
        }
        try {
          await this.runGit(realRoot, ['ls-files', '--error-unmatch', '--', rel]);
        } catch {
          return { ok: false, error: 'Cannot undo untracked file (delete manually if needed).' };
        }
        await this.runGit(realRoot, ['checkout', '--', rel]);
        return { ok: true, action: 'undo_file', filePath: rel };
      }

      return { ok: false, error: `Unknown git action: ${action}` };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : String(err) };
    }
  }

  mutateTask({ action, id, title, status, priority, projectPath, conversationId }) {
    return this.withStateLock(() => {
      const state = this.loadState();
      const now = Date.now();

      if (action === 'add') {
        const cleanTitle = String(title || '').trim();
        if (!cleanTitle) return { ok: false, error: 'Titre de tâche vide.', tasks: state.tasks };
        const task = {
          id: crypto.randomUUID().slice(0, 8),
          title: cleanTitle,
          status: status || 'todo',
          priority: priority || 'med',
          projectPath: projectPath || state.activeWorkspace || null,
          conversationId: conversationId || null,
          createdAt: now,
          updatedAt: now,
        };
        state.tasks.unshift(task);
        this.saveState(state);
        return { ok: true, task, tasks: state.tasks };
      }

      if (action === 'toggle') {
        const t = state.tasks.find((item) => item.id === id);
        if (!t) return { ok: false, error: 'Tâche introuvable.', tasks: state.tasks };
        const order = ['todo', 'doing', 'done'];
        t.status = order[(order.indexOf(t.status) + 1) % order.length];
        t.updatedAt = now;
        this.saveState(state);
        return { ok: true, task: t, tasks: state.tasks };
      }

      if (action === 'update') {
        const t = state.tasks.find((item) => item.id === id);
        if (!t) return { ok: false, error: 'Tâche introuvable.', tasks: state.tasks };
        if (title !== undefined) {
          const cleanTitle = String(title).trim();
          if (!cleanTitle) return { ok: false, error: 'Titre de tâche vide.', tasks: state.tasks };
          t.title = cleanTitle;
        }
        if (status !== undefined) t.status = status;
        if (priority !== undefined) t.priority = priority;
        if (conversationId !== undefined) t.conversationId = conversationId;
        t.updatedAt = now;
        this.saveState(state);
        return { ok: true, task: t, tasks: state.tasks };
      }

      if (action === 'delete') {
        state.tasks = state.tasks.filter((item) => item.id !== id);
        this.saveState(state);
        return { ok: true, tasks: state.tasks };
      }

      if (action === 'clear_done') {
        state.tasks = state.tasks.filter((item) => item.status !== 'done');
        this.saveState(state);
        return { ok: true, tasks: state.tasks };
      }

      return { ok: false, error: `Action inconnue: ${action}`, tasks: state.tasks };
    });
  }

  mutateQuickAction({ action, id, label, icon, prompt, mode }) {
    return this.withStateLock(() => {
      const state = this.loadState();

      if (action === 'add') {
        const cleanLabel = String(label || '').trim();
        const cleanPrompt = String(prompt || '').trim();
        if (!cleanLabel || !cleanPrompt) {
          return { ok: false, error: 'Label et prompt requis.', quickActions: state.quickActions };
        }
        state.quickActions.push({
          id: `qa-${crypto.randomUUID().slice(0, 6)}`,
          label: cleanLabel,
          icon: (icon && String(icon).trim()) || '⚡',
          mode: mode === 'context' ? 'context' : 'send',
          prompt: cleanPrompt,
        });
        this.saveState(state);
        return { ok: true, quickActions: state.quickActions };
      }

      if (action === 'delete') {
        state.quickActions = state.quickActions.filter((a) => a.id !== id);
        this.saveState(state);
        return { ok: true, quickActions: state.quickActions };
      }

      if (action === 'reset') {
        state.quickActions = structuredClone(DEFAULT_QUICK_ACTIONS);
        this.saveState(state);
        return { ok: true, quickActions: state.quickActions };
      }

      if (action === 'preset_student') {
        state.quickActions = structuredClone(STUDENT_QUICK_ACTIONS);
        this.saveState(state);
        return { ok: true, quickActions: state.quickActions };
      }

      return { ok: false, error: `Action inconnue: ${action}`, quickActions: state.quickActions };
    });
  }

  updateQuotaConfig({ window5hLimit, window7dLimit, left5hPercent, left7dPercent, clearLog }) {
    return this.withStateLock(() => {
      const state = this.loadState();
      const now = Date.now();
      if (window5hLimit !== undefined) {
        const val = Number(window5hLimit);
        if (Number.isFinite(val)) {
          state.quotaConfig.window5hLimit = Math.max(1, Math.round(val));
        }
      }
      if (window7dLimit !== undefined) {
        const val = Number(window7dLimit);
        if (Number.isFinite(val)) {
          state.quotaConfig.window7dLimit = Math.max(1, Math.round(val));
        }
      }
      if (!state.quotaConfig.calibration) state.quotaConfig.calibration = {};
      if (left5hPercent !== undefined && left5hPercent !== null && Number.isFinite(Number(left5hPercent))) {
        const clamped = Math.min(100, Math.max(0, Number(left5hPercent)));
        state.quotaConfig.calibration.used5hAtCal = 100 - clamped;
        state.quotaConfig.calibration.calibrated5hAt = now;
      }
      if (left7dPercent !== undefined && left7dPercent !== null && Number.isFinite(Number(left7dPercent))) {
        const clamped = Math.min(100, Math.max(0, Number(left7dPercent)));
        state.quotaConfig.calibration.used7dAtCal = 100 - clamped;
        state.quotaConfig.calibration.calibrated7dAt = now;
      }
      this.saveState(state);
      if (clearLog) {
        this.clearEvents();
      }
      return { ok: true, quotaConfig: state.quotaConfig };
    });
  }
}
