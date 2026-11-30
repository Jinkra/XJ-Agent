const { test } = require('node:test');
const assert = require('node:assert/strict');
const os = require('node:os');
const { isDir, pickClaudeSession, fallbackCwd } = require('../src/relay.cjs');

const exists = dir => ['C:/a', 'C:/b'].includes(dir);

test('不选目录时续接最近一个目录仍存在的 Claude 会话', () => {
  const sessions = [{ id: 's0', title: '目录已删', cwd: 'C:/gone' }, { id: 's1', title: '最近', cwd: 'C:/a' }, { id: 's2', title: '更早', cwd: 'C:/b' }];
  assert.equal(pickClaudeSession(sessions, exists).id, 's1');
  assert.equal(pickClaudeSession([], exists), null);
  assert.equal(pickClaudeSession(undefined, exists), null);
});

test('没有可续接的会话时退回用户主目录', () => {
  assert.equal(fallbackCwd(), os.homedir());
  assert.equal(isDir(os.homedir()), true);
  assert.equal(isDir(''), false);
  assert.equal(isDir('Z:/不存在的目录/xj'), false);
});
