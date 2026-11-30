// 小金 does not pick models itself: every turn follows what the host Codex / Claude Code is configured to use.
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');

function readModel(file) {
  try {
    const value = JSON.parse(fs.readFileSync(file, 'utf8'))?.model;
    return typeof value === 'string' ? value.trim() : '';
  } catch { return ''; }
}

// Claude Code precedence: ANTHROPIC_MODEL, then .claude/settings.local.json, .claude/settings.json in the
// project, then ~/.claude/settings.json. '' means Claude Code's own default.
function claudeHostModel({ cwd = '', home = path.join(os.homedir(), '.claude'), env = process.env } = {}) {
  if (typeof env.ANTHROPIC_MODEL === 'string' && env.ANTHROPIC_MODEL.trim()) return { model: env.ANTHROPIC_MODEL.trim(), source: '环境变量 ANTHROPIC_MODEL' };
  if (cwd) {
    for (const name of ['settings.local.json', 'settings.json']) {
      const model = readModel(path.join(cwd, '.claude', name));
      if (model) return { model, source: `项目 .claude/${name}` };
    }
  }
  const model = readModel(path.join(home, 'settings.json'));
  return model ? { model, source: '~/.claude/settings.json' } : { model: '', source: 'Claude Code 默认' };
}

// From the app-server's config/read response.
function codexHostModel(response) {
  const config = response?.config || {};
  const text = value => (typeof value === 'string' ? value.trim() : '');
  return { model: text(config.model), effort: text(config.model_reasoning_effort) };
}

module.exports = { claudeHostModel, codexHostModel };
