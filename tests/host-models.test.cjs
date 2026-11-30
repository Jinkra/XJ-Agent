const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');
const { claudeHostModel, codexHostModel } = require('../src/host-models.cjs');

test('Claude 模型按 Claude Code 的优先级跟随本机设置', async t => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'xj-host-')); t.after(() => fs.rm(root, { recursive: true, force: true }));
  const home = path.join(root, 'home'), cwd = path.join(root, 'proj');
  await fs.mkdir(home, { recursive: true }); await fs.mkdir(path.join(cwd, '.claude'), { recursive: true });
  assert.deepEqual(claudeHostModel({ home, cwd, env: {} }), { model: '', source: 'Claude Code 默认' });
  await fs.writeFile(path.join(home, 'settings.json'), JSON.stringify({ model: 'opus' }));
  assert.equal(claudeHostModel({ home, cwd, env: {} }).model, 'opus');
  await fs.writeFile(path.join(cwd, '.claude', 'settings.json'), JSON.stringify({ model: 'sonnet' }));
  assert.equal(claudeHostModel({ home, cwd, env: {} }).model, 'sonnet');
  await fs.writeFile(path.join(cwd, '.claude', 'settings.local.json'), JSON.stringify({ model: 'haiku' }));
  assert.equal(claudeHostModel({ home, cwd, env: {} }).model, 'haiku');
  assert.equal(claudeHostModel({ home, cwd, env: { ANTHROPIC_MODEL: 'claude-opus-5-5' } }).model, 'claude-opus-5-5');
  // Without a project folder only the user settings count; broken JSON is ignored.
  assert.equal(claudeHostModel({ home, env: {} }).model, 'opus');
  await fs.writeFile(path.join(home, 'settings.json'), '{ broken');
  assert.equal(claudeHostModel({ home, env: {} }).model, '');
});

test('Codex 模型和推理强度取自 config/read 的生效配置', () => {
  assert.deepEqual(codexHostModel({ config: { model: 'gpt-6.2-sol', model_reasoning_effort: 'high' }, origins: {} }), { model: 'gpt-6.2-sol', effort: 'high' });
  assert.deepEqual(codexHostModel({ config: {} }), { model: '', effort: '' });
  assert.deepEqual(codexHostModel(null), { model: '', effort: '' });
});
