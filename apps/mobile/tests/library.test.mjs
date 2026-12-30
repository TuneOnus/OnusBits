import assert from 'node:assert/strict';
import test from 'node:test';
import { readLibrary, trackIds } from '../src/features/practice/library.ts';
import { entries } from './seed.mjs';

// What the API leaves out of its list for phones (services/api/src/questions/routes.ts).
const trimmed = entries.map((e) => {
  if (e.kind === 'quick-coding') return e;
  const { tests, start, steps, ...rest } = e;
  return rest;
});
test('the starter questions fill every track, with whole texts in both languages', () => {
  const { questions, drills } = readLibrary(entries);
  assert.equal(new Set(questions.map((q) => q.id)).size, questions.length);
  for (const track of trackIds) assert.ok(questions.some((q) => q.track === track), track);
  assert.equal(drills.length, 12);
  for (const q of questions) {
    assert.ok([q.title, q.prompt, q.tamil, ...q.review, ...q.reviewTa].every((t) => t.trim()), q.id);
    assert.match(q.tamil + q.reviewTa, /[\u0b80-\u0bff]/, q.id);
  }
});
test('the list for phones gives the same questions as the starter files', () => {
  assert.deepEqual(readLibrary(JSON.parse(JSON.stringify(trimmed))), readLibrary(entries));
});
test('an edit, a new question and a hidden one arrive; what the app does not know is left out', () => {
  const list = trimmed
    .filter((e) => e.id !== 'refund-pair')
    .map((e) => (e.id === 'slice' ? { ...e, title: 'Edited' } : e))
    .concat({ ...trimmed.find((e) => e.kind === 'coding'), id: 'brand-new' }, { kind: 'new-kind', id: 'x' }, { ...trimmed.find((e) => e.id === 'push'), id: 'new-format', format: 'video' });
  const { questions, drills } = readLibrary(list);
  const ids = questions.map((q) => q.id);
  assert.ok(!ids.includes('coding/refund-pair') && ids.includes('coding/brand-new'));
  assert.ok(!ids.some((id) => id.endsWith('/x') || id.endsWith('new-format')));
  assert.equal(drills.length, 12);
  assert.equal(drills.find((d) => d.id === 'slice').title, 'Edited');
});
test('a broken or empty list is refused whole, so the app keeps the questions it has', () => {
  const without = (kind) => trimmed.filter((e) => e.kind !== kind);
  for (const bad of [undefined, null, {}, 'x', [], [null], without('quick-coding'), without('coding'), [...trimmed, { kind: 'coding', id: 'x', title: 'No texts' }], trimmed.map((e) => ({ ...e, title: 3 }))])
    assert.equal(readLibrary(bad), null);
});
test('a round brings its limits, every hint and a solution, and does without what an older API left out', () => {
  const { questions } = readLibrary(trimmed);
  const of = (track) => questions.filter((q) => q.track === track);
  for (const q of of('coding')) {
    assert.equal(q.hints.length, 3, q.id);
    assert.ok(q.facts.length && q.cost.time && q.solution.Python && q.solution.JavaScript, q.id);
  }
  for (const q of [...of('review'), ...of('build')]) assert.ok(q.solution.Python, q.id);
  for (const q of [...of('system'), ...of('classes')]) assert.ok(q.requirements.length && q.after.points.length, q.id);
  assert.match(of('review')[0].review[0], /^Lines? \d+/);
  const old = readLibrary(trimmed.map(({ solution, ...q }) => (q.kind === 'quick-coding' ? { ...q, solution } : q)));
  assert.equal(old.questions.find((q) => q.track === 'coding').solution, undefined);
});
