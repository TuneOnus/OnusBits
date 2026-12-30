import test from 'node:test';
import assert from 'node:assert/strict';
import { adopt, combine, entryFor, pending, roundId } from '../src/features/account/history.ts';
import { desktopLink, reviewBullet } from '../src/features/learn/tools.ts';
const first = { id: 'quick/slice', time: 1000, confident: true, roundId: roundId(1000) };
const second = { id: 'tech/llm-basics/0', time: 2000, confident: false, roundId: roundId(2000) };
test('sync sends only result metadata and distinguishes unscored practice', () => {
  const saved = entryFor({ ...first, notes: 'private' }, 'Reverse a list');
  assert.equal(saved.report, null);
  assert.equal(saved.entry.score, 100);
  assert.equal(JSON.stringify(saved).includes('private'), false);
  assert.equal(entryFor(second, 'Tokens').entry.score, null);
  assert.deepEqual(pending([first, second], [saved.entry]), [second]);
});
test('merge is newest first and ignores unknown topics, other kinds and duplicates', () => {
  const a = entryFor(first, 'Reverse').entry;
  const b = entryFor(second, 'Tokens').entry;
  const rows = [a, b, { ...b, kind: 'resume', id: 'web' }, { ...a, topicId: 'missing', id: 'bad' }];
  const known = (id) => id !== 'missing';
  const merged = combine([first], rows, known);
  assert.deepEqual(merged, [second, first]);
  assert.deepEqual(combine(merged, rows, known), merged);
});
test('desktop links use the web topic, with no spoken question index or private text', () => {
  assert.equal(
    desktopLink('https://example.org', 'tech/llm-basics/2'),
    'https://example.org/practice/tech-talk/llm-basics',
  );
  assert.equal(
    desktopLink('https://example.org', 'system/result-day'),
    'https://example.org/practice/system-design/result-day',
  );
  assert.equal(desktopLink('https://example.org', 'quick/slice'), null);
});
test('resume checks flag missing evidence and contact details', () => {
  assert.ok(reviewBullet('Built a dashboard for 24 teams').every((check) => check.pass));
  assert.ok(!reviewBullet('Delivered better results')[1].pass);
  assert.ok(!reviewBullet('Contact someone@example.org')[3].pass);
});

test('older offline rounds without IDs survive repeated merges and stay local', () => {
  const legacy = [
    { id: 'coding/a', time: 3000, confident: false },
    { id: 'coding/b', time: 2000, confident: true },
    { id: 'coding/a', time: 1000, confident: true },
  ];
  const remote = [entryFor(first, 'Reverse').entry];
  const merged = combine(legacy, remote, () => true);
  assert.deepEqual(merged, [...legacy, first]);
  assert.deepEqual(combine(merged, remote, () => true), merged);
  assert.deepEqual(pending(merged, remote), []);
});
test('guest rounds join an account once, and older ones become uploadable', () => {
  const old = { id: 'coding/a', time: 1500, confident: true };
  const all = adopt([second], [first, second, old]);
  assert.deepEqual(all.map((a) => a.time), [2000, 1500, 1000]);
  assert.ok(all.every((a) => a.roundId));
  assert.equal(pending(all, []).length, 3);
});
