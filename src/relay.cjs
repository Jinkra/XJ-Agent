// Relay mode: when no work folder is chosen, 小金 forwards messages to the most recent Claude Code
// session / Codex thread on this machine (resuming it), or starts a plain conversation in the home folder.
const fs = require('node:fs');
const os = require('node:os');

const isDir = dir => Boolean(dir) && Boolean(fs.statSync(dir, { throwIfNoEntry: false })?.isDirectory());

// Claude sessions from listSessions(), newest first.
function pickClaudeSession(sessions, exists = isDir) {
  return (sessions || []).find(s => s?.id && exists(s.cwd)) || null;
}

// Codex threads from TaskMonitor.snapshot(); skip ones that are mid-turn in another client.
function pickCodexThread(tasks, exists = isDir) {
  return [...(tasks || [])]
    .filter(t => t?.id && exists(t.cwd) && !['active', 'approval', 'input'].includes(t.state))
    .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))[0] || null;
}

const fallbackCwd = () => os.homedir();

module.exports = { isDir, pickClaudeSession, pickCodexThread, fallbackCwd };
