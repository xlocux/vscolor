'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');

const EVERY = 10 * 60000;
const MAX_AGE = 60 * 60000;

function readJson(file) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return undefined;
  }
}

function readLogin() {
  const dir = process.env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), '.claude');
  const login = (readJson(path.join(dir, '.credentials.json')) || {}).claudeAiOauth;
  return login && login.accessToken ? login : undefined;
}

// Every 10 minutes, plus once as soon as a limit starts over.
function isDue(cache, now) {
  const tried = cache.tried || 0;
  const reset = (x) => Boolean(x && x.resets_at) && tried < Date.parse(x.resets_at) && Date.parse(x.resets_at) <= now;
  return now - tried >= EVERY || reset(cache.session) || reset(cache.week);
}

// One counter: a ring that fills up, the used percentage and when the limit starts over.
function counter(limit, at, now, dateFormat) {
  if (!limit || typeof limit.utilization !== 'number') return undefined;
  const end = limit.resets_at ? new Date(limit.resets_at) : undefined;
  if (now - at > MAX_AGE || (end && end <= now)) return { text: '○ ?', alarm: false };
  const used = Math.round(limit.utilization);
  const ring = '○◔◑◕●'[Math.max(0, Math.min(4, Math.round(used / 25)))];
  const reset = end ? end.toLocaleString('it-IT', dateFormat).replace(',', '') : '';
  return { text: `${ring} ${used}%${reset && ' · ' + reset}`, alarm: used >= 90 };
}

// The cache file is shared by all windows, so several open windows make one request.
async function readUsage(cacheFile) {
  const login = readLogin();
  if (!login) return undefined;
  const cache = readJson(cacheFile) || {};
  const now = Date.now();
  if (!isDue(cache, now)) return cache;
  // The login is never renewed here: that would replace the refresh token Claude Code is using.
  if (login.expiresAt <= now) return { ...cache, error: 'login scaduto, si rinnova usando Claude Code' };

  const save = (value) => {
    fs.mkdirSync(path.dirname(cacheFile), { recursive: true });
    fs.writeFileSync(cacheFile, JSON.stringify(value));
    return value;
  };
  save({ ...cache, tried: now });
  try {
    const res = await fetch('https://api.anthropic.com/api/oauth/usage', {
      headers: { Authorization: `Bearer ${login.accessToken}`, 'anthropic-beta': 'oauth-2025-04-20' },
      signal: AbortSignal.timeout(20000)
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    return save({ tried: now, at: now, session: data.five_hour, week: data.seven_day });
  } catch (err) {
    return save({ ...cache, tried: now, error: err.message });
  }
}

module.exports = { readUsage, counter, isDue };
