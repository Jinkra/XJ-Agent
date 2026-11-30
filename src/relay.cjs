// Relay mode: when no work folder is chosen, 小金 forwards Claude messages to the most recent Claude Code
// session on this machine (resuming it), or starts a plain conversation in the home folder.
// Codex messages go to the Codex desktop app instead (see codex-desktop.cjs).
const fs = require('node:fs');
const os = require('node:os');

const isDir = dir => Boolean(dir) && Boolean(fs.statSync(dir, { throwIfNoEntry: false })?.isDirectory());

// Claude sessions from listSessions(), newest first.
function pickClaudeSession(sessions, exists = isDir) {
  return (sessions || []).find(s => s?.id && exists(s.cwd)) || null;
}

const fallbackCwd = () => os.homedir();

module.exports = { isDir, pickClaudeSession, fallbackCwd };
