// Reads which project is selected in the Codex desktop app, so 小金's background conversation (no work folder
// chosen) runs in the same project the user is looking at in Codex.
const path = require('node:path');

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

const sameDir = (a, b) => Boolean(a && b) && path.win32.normalize(a).replace(/\\+$/, '').toLowerCase() === path.win32.normalize(b).replace(/\\+$/, '').toLowerCase();

module.exports = { resolveSelectedProject, readSelectedProject, sameDir };
