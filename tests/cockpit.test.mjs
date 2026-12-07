import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { CockpitStore } from '../server/store.mjs';
import { recordEvent, redactSecrets } from '../hooks/record.mjs';

function mkTempDir(prefix) {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

function initGitRepo(dir) {
  execFileSync('git', ['init'], { cwd: dir, stdio: 'ignore' });
  execFileSync('git', ['config', 'user.email', 'test@example.com'], { cwd: dir, stdio: 'ignore' });
  execFileSync('git', ['config', 'user.name', 'Test'], { cwd: dir, stdio: 'ignore' });
}

test('getGitDiff blocks prefix path traversal and symlink escapes', async () => {
  const base = mkTempDir('cockpit-sec-');
  const repo = path.join(base, 'app');
  const sibling = path.join(base, 'app-secrets');
  fs.mkdirSync(repo);
  fs.mkdirSync(sibling);
  fs.writeFileSync(path.join(sibling, '.env'), 'SECRET=top_secret\n', 'utf8');

  initGitRepo(repo);
  fs.writeFileSync(path.join(repo, 'index.js'), 'console.log(1);\n', 'utf8');
  execFileSync('git', ['add', 'index.js'], { cwd: repo, stdio: 'ignore' });
  execFileSync('git', ['commit', '-m', 'init'], { cwd: repo, stdio: 'ignore' });

  // Symlink pointing outside repo
  fs.symlinkSync(path.join(sibling, '.env'), path.join(repo, 'leak.env'));

  const dataDir = mkTempDir('cockpit-data-');
  const store = new CockpitStore(dataDir);

  const prefixAttempt = await store.getGitDiff(repo, '../app-secrets/.env');
  assert.equal(prefixAttempt.ok, false);
  assert.match(prefixAttempt.error, /hors du dépôt/i);

  const symlinkAttempt = await store.getGitDiff(repo, 'leak.env');
  assert.equal(symlinkAttempt.ok, false);
  assert.match(symlinkAttempt.error, /hors du dépôt/i);

  fs.rmSync(base, { recursive: true, force: true });
  fs.rmSync(dataDir, { recursive: true, force: true });
});

test('inspectGit & getGitDiff handle repos without HEAD and UTF-8/spaced filenames', async () => {
  const repo = mkTempDir('cockpit-git-');
  const dataDir = mkTempDir('cockpit-data-');
  initGitRepo(repo);

  const specialName = 'mon fichier éà.txt';
  fs.writeFileSync(path.join(repo, specialName), 'ligne 1\nligne 2\n', 'utf8');

  const store = new CockpitStore(dataDir);
  const git = await store.inspectGit(repo);
  assert.equal(git.isRepo, true);
  assert.equal(git.dirtyCount, 1);
  assert.equal(git.files[0].path, specialName);

  const diffRes = await store.getGitDiff(repo, specialName);
  assert.equal(diffRes.ok, true);
  assert.equal(diffRes.isUntracked, true);
  assert.match(diffRes.diff, /ligne 1/);

  fs.rmSync(repo, { recursive: true, force: true });
  fs.rmSync(dataDir, { recursive: true, force: true });
});

test('mutateTask & updateQuotaConfig handle edge cases properly', () => {
  const dataDir = mkTempDir('cockpit-tasks-');
  const store = new CockpitStore(dataDir);

  const addRes = store.mutateTask({ action: 'add', title: 'Write unit tests', priority: 'high' });
  assert.equal(addRes.ok, true);
  assert.equal(addRes.tasks.length, 1);
  const id = addRes.task.id;

  const emptyUpdate = store.mutateTask({ action: 'update', id, title: '   ' });
  assert.equal(emptyUpdate.ok, false);

  const toggle1 = store.mutateTask({ action: 'toggle', id });
  assert.equal(toggle1.task.status, 'doing');
  const toggle2 = store.mutateTask({ action: 'toggle', id });
  assert.equal(toggle2.task.status, 'done');

  const clearRes = store.mutateTask({ action: 'clear_done' });
  assert.equal(clearRes.ok, true);
  assert.equal(clearRes.tasks.length, 0);

  // 0 should clamp to 1 instead of silently resetting to 120
  const qRes = store.updateQuotaConfig({ window5hLimit: 0, left5hPercent: 80 });
  assert.equal(qRes.ok, true);
  assert.equal(qRes.quotaConfig.window5hLimit, 1);
  assert.equal(qRes.quotaConfig.calibration.used5hAtCal, 20);

  fs.rmSync(dataDir, { recursive: true, force: true });
});

test('hooks recordEvent uses CLI fallback event and redacts secrets', () => {
  const dataDir = mkTempDir('cockpit-hooks-');
  const sample = JSON.stringify({
    toolCall: {
      name: 'run_command',
      args: { CommandLine: 'curl -H "Authorization: Bearer super_secret_token_12345" https://user:pass123@example.com' },
    },
    model: 'gemini-3-pro',
  });

  const rec = recordEvent(sample, 'PostToolUse', dataDir);
  assert.equal(rec.event, 'PostToolUse');
  assert.equal(rec.tool, 'run_command');
  assert.equal(rec.model, 'gemini-3-pro');
  assert.ok(!rec.summary.includes('super_secret_token_12345'));
  assert.ok(!rec.summary.includes('pass123'));
  assert.ok(rec.summary.includes('[REDACTED]'));

  assert.equal(redactSecrets('OPENAI_API_KEY=sk-1234567890abcdef1234'), 'OPENAI_API_KEY=[REDACTED]');

  fs.rmSync(dataDir, { recursive: true, force: true });
});

test('computeQuotaAdvisor recommends switching pools when Claude is low and Gemini is high', () => {
  const dataDir = mkTempDir('cockpit-adv-');
  const store = new CockpitStore(dataDir);

  const adv = store.computeQuotaAdvisor(
    {
      ok: true,
      groups: [
        { shortName: 'Claude & GPT', buckets: [{ window: '5h', leftPercent: 18 }] },
        { shortName: 'Gemini', buckets: [{ window: '5h', leftPercent: 85 }] },
      ],
    },
    { window5h: { burnRatePerHour: 12 } },
  );
  assert.equal(adv.code, 'switch_to_gemini');
  assert.equal(adv.level, 'warn');
  assert.equal(adv.burnRatePerHour, 12);

  fs.rmSync(dataDir, { recursive: true, force: true });
});

test('gitAction checkpoint & undo_file enforce repository boundaries', async () => {
  const repo = mkTempDir('cockpit-gitact-');
  const dataDir = mkTempDir('cockpit-data-');
  initGitRepo(repo);

  const file = path.join(repo, 'app.txt');
  fs.writeFileSync(file, 'v1\n', 'utf8');
  execFileSync('git', ['add', 'app.txt'], { cwd: repo, stdio: 'ignore' });
  execFileSync('git', ['commit', '-m', 'init'], { cwd: repo, stdio: 'ignore' });

  fs.writeFileSync(file, 'v2 broken\n', 'utf8');
  const store = new CockpitStore(dataDir);

  const badUndo = await store.gitAction(repo, { action: 'undo_file', filePath: '../outside.txt' });
  assert.equal(badUndo.ok, false);

  const undoRes = await store.gitAction(repo, { action: 'undo_file', filePath: 'app.txt' });
  assert.equal(undoRes.ok, true);
  assert.equal(fs.readFileSync(file, 'utf8'), 'v1\n');

  fs.writeFileSync(file, 'v2 clean\n', 'utf8');
  const cpRes = await store.gitAction(repo, { action: 'checkpoint', message: 'wip: test' });
  assert.equal(cpRes.ok, true);
  assert.ok(cpRes.hash);

  fs.rmSync(repo, { recursive: true, force: true });
  fs.rmSync(dataDir, { recursive: true, force: true });
});
