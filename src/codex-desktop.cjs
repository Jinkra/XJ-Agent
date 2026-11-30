// "Desktop relay" for Codex: with no work folder chosen, 小金 hands the message to the Codex desktop app itself
// (codex://threads/<id>?prompt=… prefills its composer in the project the user has open there), so the
// conversation runs natively in Codex. Replies come back through the session files TaskMonitor reads.
const path = require('node:path');
const { spawn } = require('node:child_process');

const MAX_PROMPT = 8000; // keeps the protocol-activation URL well inside Windows limits

// Rows of the desktop app's global state (settings table, scope 'global') -> the selected local project.
function resolveSelectedProject(rows) {
  const values = new Map((rows || []).map(row => [row.key, row.value]));
  let projects = {};
  try { projects = JSON.parse(values.get('local-projects') || '{}') || {}; } catch { /* corrupt: no projects */ }
  const selected = [...values.keys()].filter(key => key.startsWith('electron-owner-value:selected-project:'))
    .sort((a, b) => Number(a.endsWith(':signed-out')) - Number(b.endsWith(':signed-out'))); // signed-in owner first
  for (const key of selected) {
    let choice; try { choice = JSON.parse(values.get(key)); } catch { continue; }
    const project = choice?.type === 'local' ? projects[choice.projectId] : null;
    const root = project?.rootPaths?.find(p => typeof p === 'string' && p);
    if (root) return { id: project.id, name: project.name || path.basename(root), root };
  }
  return null;
}

function readSelectedProject(codexHome) {
  let db;
  try {
    const { DatabaseSync } = require('node:sqlite');
    db = new DatabaseSync(path.join(codexHome, '.codex-global-state.sqlite'), { readOnly: true });
    return resolveSelectedProject(db.prepare("select key, value from settings where scope = 'global' and (key = 'local-projects' or key like 'electron-owner-value:selected-project:%')").all());
  } catch { return null; } finally { try { db?.close(); } catch { /* already closed */ } }
}

function desktopLink(text, threadId) {
  if (typeof text !== 'string' || !text.trim()) throw new Error('消息不能为空。');
  if (text.length > MAX_PROMPT) throw new Error(`投递到 Codex 桌面端的消息最多 ${MAX_PROMPT} 个字符，请精简后再发。`);
  const prompt = encodeURIComponent(text.replace(/\r\n/g, '\n'));
  return threadId ? `codex://threads/${encodeURIComponent(threadId)}?prompt=${prompt}` : `codex://threads/new?prompt=${prompt}`;
}

const sameDir = (a, b) => Boolean(a && b) && path.win32.normalize(a).replace(/\\+$/, '').toLowerCase() === path.win32.normalize(b).replace(/\\+$/, '').toLowerCase();

// Press Enter in the Codex window once the prefilled composer has focus. Only sends the key when the
// foreground window really belongs to the Codex app, so a keystroke never lands in another program.
const SUBMIT_SCRIPT = `
Add-Type @"
using System; using System.Runtime.InteropServices;
public static class XjFg { [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr h, out uint pid); }
"@
$ids = @(Get-Process -Name ChatGPT -ErrorAction SilentlyContinue | ForEach-Object Id)
if (-not $ids.Count) { 'no-app'; exit }
for ($i = 0; $i -lt 20; $i++) {
  Start-Sleep -Milliseconds 250
  $pid0 = 0; [void][XjFg]::GetWindowThreadProcessId([XjFg]::GetForegroundWindow(), [ref]$pid0)
  if ($ids -contains $pid0) { Start-Sleep -Milliseconds 900; (New-Object -ComObject WScript.Shell).SendKeys('{ENTER}'); 'sent'; exit }
}
'not-foreground'`;
function pressEnterInCodex() {
  return new Promise(resolve => {
    const child = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-Command', SUBMIT_SCRIPT], { windowsHide: true });
    let out = '';
    child.stdout.on('data', chunk => { out += chunk; });
    child.on('error', () => resolve('error'));
    child.on('close', () => resolve(out.trim().split(/\s+/).pop() || 'error'));
  });
}

module.exports = { resolveSelectedProject, readSelectedProject, desktopLink, sameDir, pressEnterInCodex, MAX_PROMPT };
