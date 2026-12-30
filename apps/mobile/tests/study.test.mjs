import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { readLearn, resultFor, roundsOf } from '../src/features/study/guide.ts';
import { due, following, progressOf } from '../src/features/progress/next.ts';
import { readLibrary } from '../src/features/practice/library.ts';
import { entries } from './seed.mjs';

const seed = JSON.parse(readFileSync(new URL('../../../services/api/seed/pages/learn.json', import.meta.url), 'utf8'));
const { questions } = readLibrary(entries);
const known = new Set(questions.map((q) => q.id));
test('the study guide is readable, and its questions are in the app', () => {
  const learn = readLearn(seed);
  for (const p of learn.patterns) assert.equal(roundsOf(p.questions, (id) => known.has(id)).length, p.questions.length, p.slug);
  assert.deepEqual(roundsOf(['no-such'], (id) => known.has(id)), []);
  assert.equal(resultFor(learn.guide, [0, 0, 0, 0, 0]).path, learn.guide.results[0].path);
  assert.equal(resultFor(learn.guide, [2, 2, 2, 2, 2]).path, learn.guide.results.at(-1).path);
});
test('a broken guide is refused, so the app keeps the one it has', () => {
  for (const bad of [null, {}, { ...seed, patterns: [] }, { ...seed, before: [{ title: 'x', why: { en: 'x', ta: 'x' }, url: 'javascript:x' }] }]) assert.equal(readLearn(bad), null);
});
const DAY = 86_400_000;
const now = 100 * DAY;
const round = (id, days, confident) => ({ id, time: now - days * DAY, confident });
test('a weak round is due the next day, good ones after 3, 7 and 21 days, then never', () => {
  assert.deepEqual(due([round('a', 0.5, false), round('b', 1, false), round('c', 2, true), round('d', 3, true)], now), ['b', 'd']);
  assert.deepEqual(due([round('a', 5, true), round('a', 9, true)], now), []);
  assert.deepEqual(due([round('a', 7, true), round('a', 11, true)], now), ['a']);
  assert.deepEqual(due([40, 50, 60, 70].map((d) => round('a', d, true)), now), []);
  assert.deepEqual(due([round('a', 2, false), round('b', 9, false)], now), ['b', 'a']);
});
test('the next question is new, of the same kind and near the same level', () => {
  const q = questions.find((x) => x.track === 'coding' && x.level === 'Easy');
  const next = following(questions, new Map([[q.id, true]]), q);
  assert.equal(next.track, 'coding');
  assert.equal(next.level, 'Easy');
  assert.notEqual(next.id, q.id);
  assert.equal(following(questions, new Map(questions.map((x) => [x.id, true])), q), undefined);
  assert.deepEqual(['a', 'b', 'c'].map((id) => progressOf(new Map([['a', true], ['b', false]]), id)), ['Done', 'To retry', 'New']);
});
