const { test } = require('node:test');
const assert = require('node:assert/strict');
const { resolveSelectedProject, desktopLink, sameDir, MAX_PROMPT } = require('../src/codex-desktop.cjs');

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

test('投递链接：已有对话预填到该对话，否则新建；中文和换行正确编码，过长拒绝', () => {
  assert.equal(desktopLink('你好\r\n第二行', '01a2-x'), 'codex://threads/01a2-x?prompt=%E4%BD%A0%E5%A5%BD%0A%E7%AC%AC%E4%BA%8C%E8%A1%8C');
  assert.equal(desktopLink('hi & bye'), 'codex://threads/new?prompt=hi%20%26%20bye');
  assert.equal(new URL(desktopLink('a?b#c', 't')).searchParams.get('prompt'), 'a?b#c');
  assert.throws(() => desktopLink('  '), /不能为空/);
  assert.throws(() => desktopLink('x'.repeat(MAX_PROMPT + 1)), /最多/);
});

test('项目目录比较忽略大小写、斜杠方向和末尾分隔符', () => {
  assert.ok(sameDir('C:\\Users\\Me\\Desktop\\copybook', 'c:/users/me/desktop/copybook/'));
  assert.ok(!sameDir('C:\\a\\copybook2', 'C:\\a\\copybook'));
  assert.ok(!sameDir('', 'C:\\a'));
});
