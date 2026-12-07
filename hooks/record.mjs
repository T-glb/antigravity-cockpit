import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const pluginRoot = process.env.PLUGIN_ROOT || path.resolve(__dirname, '..');
const dataDir = process.env.PLUGIN_DATA || path.join(pluginRoot, '.data');

const MAX_EVENTS_BYTES = 8 * 1024 * 1024;
const KEEP_EVENTS_BYTES = 4 * 1024 * 1024;

function parseEventFlag(argv) {
  const idx = argv.indexOf('--event');
  if (idx !== -1 && argv[idx + 1]) return argv[idx + 1];
  const prefix = argv.find((a) => a.startsWith('--event='));
  return prefix ? prefix.slice('--event='.length) : null;
}

export function redactSecrets(text) {
  if (!text) return '';
  return String(text)
    .replace(/(https?:\/\/)([^:@/\s]+):([^@/\s]+)@/gi, '$1[REDACTED]@')
    .replace(/(Bearer\s+)[A-Za-z0-9._~+/=-]{8,}/gi, '$1[REDACTED]')
    .replace(/((?:token|api[_-]?key|secret|password|passwd|auth)\s*[=:]\s*)("[^"]*"|'[^']*'|\S+)/gi, '$1[REDACTED]')
    .replace(/\b(sk-[A-Za-z0-9_-]{16,}|gh[pousr]_[A-Za-z0-9]{16,}|AIza[0-9A-Za-z_-]{20,})\b/g, '[REDACTED]');
}

function summarizeArgs(toolName, args) {
  if (!args || typeof args !== 'object') return '';
  if (args.CommandLine) return redactSecrets(String(args.CommandLine)).slice(0, 140);
  if (args.Path) return redactSecrets(String(args.Path)).slice(0, 140);
  if (args.query) return redactSecrets(String(args.query)).slice(0, 140);
  if (args.ToolName) return `${args.ServerName || 'mcp'}.${args.ToolName}`;
  const keys = Object.keys(args);
  if (keys.length === 0) return '';
  const first = args[keys[0]];
  if (typeof first === 'string') return `${keys[0]}=${redactSecrets(first).slice(0, 100)}`;
  return keys.slice(0, 4).join(', ');
}

function rotateIfNeeded(eventsPath) {
  try {
    const stat = fs.statSync(eventsPath);
    if (stat.size <= MAX_EVENTS_BYTES) return;
    const fd = fs.openSync(eventsPath, 'r');
    let tail = '';
    try {
      const buf = Buffer.alloc(KEEP_EVENTS_BYTES);
      fs.readSync(fd, buf, 0, KEEP_EVENTS_BYTES, stat.size - KEEP_EVENTS_BYTES);
      tail = buf.toString('utf8');
      const nl = tail.indexOf('\n');
      if (nl !== -1) tail = tail.slice(nl + 1);
    } finally {
      fs.closeSync(fd);
    }
    const tmp = `${eventsPath}.${process.pid}.tmp`;
    fs.writeFileSync(tmp, tail, { encoding: 'utf8', mode: 0o600 });
    fs.renameSync(tmp, eventsPath);
  } catch {
    // Best-effort rotation
  }
}

export function recordEvent(rawInput, cliEvent = null, targetDataDir = dataDir) {
  const payload = rawInput && rawInput.trim() ? JSON.parse(rawInput) : {};
  const event =
    payload.hookEventName ||
    payload.event ||
    payload.hook_event_name ||
    cliEvent ||
    'Unknown';
  const tool = payload.toolCall?.name || payload.toolName || null;
  const args = payload.toolCall?.args || payload.toolInput || null;

  let summary = '';
  if (tool) {
    summary = summarizeArgs(tool, args);
  } else if (event === 'PreInvocation' && payload.lastUserInput) {
    summary = redactSecrets(String(payload.lastUserInput).replace(/\s+/g, ' ')).slice(0, 120);
  } else if (event === 'Stop' && payload.terminationReason) {
    summary = `Stop: ${payload.terminationReason}`;
  } else if (event === 'SessionStart') {
    summary = 'Session started';
  }

  const record = {
    ts: Date.now(),
    event,
    tool,
    model: payload.modelName || payload.model || payload.model_name || null,
    summary: summary || null,
    error: payload.error ? redactSecrets(String(payload.error)).slice(0, 180) : null,
    cwd: payload.cwd || null,
    workspacePaths: Array.isArray(payload.workspacePaths) ? payload.workspacePaths : [],
    conversationId: payload.conversationId || null,
  };

  fs.mkdirSync(targetDataDir, { recursive: true, mode: 0o700 });
  const eventsPath = path.join(targetDataDir, 'events.jsonl');
  rotateIfNeeded(eventsPath);
  fs.appendFileSync(eventsPath, `${JSON.stringify(record)}\n`, {
    encoding: 'utf8',
    mode: 0o600,
  });
  return record;
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  let raw = '';
  try {
    raw = fs.readFileSync(0, 'utf8');
  } catch {
    // empty stdin
  }
  try {
    recordEvent(raw, parseEventFlag(process.argv.slice(2)), dataDir);
  } catch {
    // Never fail or block the agent loop
  }
  process.stdout.write('{}\n');
}
