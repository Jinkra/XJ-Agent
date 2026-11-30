const { test } = require('node:test');
const assert = require('node:assert/strict');
const { resolveSelectedProject, sameDir } = require('../src/codex-desktop.cjs');

const projects = JSON.stringify({
  p1: { id: 'p1', name: 'copybook', rootPaths: ['C:\\Users\\me\\Desktop\\copybook'] },
  p2: { id: 'p2', name: '小金同学', rootPaths: ['C:\\Users\\me\\Desktop\\小金同学'] },
});

test('读取 Codex 桌面端当前选中的项目，优先已登录账号，忽略已删除的项目', () => {
  const rows = [
    { key: 'local-projects', value: projects },
    { key: 'electron-owner-value:selected-project:signed-out', value: JSON.stringify({ type: 'local', projectId: 'p2' }) },
    { key: 'electron-owner-value:selected-project:abc', value: JSON.stringify({ type: 'local', projectId: 'p1' }) },
  ];
  assert.deepEqual(resolveSelectedProject(rows), { id: 'p1', name: 'copybook', root: 'C:\\Users\\me\\Desktop\\copybook' });
  rows[2].value = JSON.stringify({ type: 'local', projectId: 'gone' });
  assert.equal(resolveSelectedProject(rows).name, '小金同学');
  assert.equal(resolveSelectedProject([{ key: 'local-projects', value: '{broken' }]), null);
  assert.equal(resolveSelectedProject([]), null);
});

test('项目目录比较忽略大小写、斜杠方向和末尾分隔符', () => {
  assert.ok(sameDir('C:\\Users\\Me\\Desktop\\copybook', 'c:/users/me/desktop/copybook/'));
  assert.ok(!sameDir('C:\\a\\copybook2', 'C:\\a\\copybook'));
  assert.ok(!sameDir('', 'C:\\a'));
});
