'use strict';

// Run with: node usage.test.js
const assert = require('assert');
const { counter, isDue } = require('./usage');

const now = Date.parse('2026-12-23T12:00:00Z');
const time = { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Rome' };
const limit = (utilization, resets_at = '2026-12-23T17:50:00Z') => ({ utilization, resets_at });

assert.deepStrictEqual(counter(limit(35.8), now, now, time), { text: '◔ 36% · 18:50', alarm: false });
assert.strictEqual(counter(limit(37, '2026-12-29T00:00:00Z'), now, now, { weekday: 'short', ...time }).text, '◔ 37% · mar 01:00');
assert.strictEqual(counter(limit(0, null), now, now, time).text, '○ 0%');
assert.strictEqual(counter(limit(90), now, now, time).alarm, true);
assert.strictEqual(counter(limit(120), now, now, time).text, '● 120% · 18:50');
assert.strictEqual(counter(limit(50, '2026-12-23T11:59:00Z'), now, now, time).text, '○ ?');
assert.strictEqual(counter(limit(50), now - 61 * 60000, now, time).text, '○ ?');
assert.strictEqual(counter(null, now, now, time), undefined);

assert.strictEqual(isDue({}, now), true);
assert.strictEqual(isDue({ tried: now - 60000, session: limit(50), week: null }, now), false);
assert.strictEqual(isDue({ tried: now - 600000 }, now), true);
assert.strictEqual(isDue({ tried: now - 60000, session: limit(50, '2026-12-23T11:59:30Z') }, now), true);

console.log('usage ok');
