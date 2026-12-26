import assert from 'node:assert/strict';
import test from 'node:test';
import { drillId, selectChoice, correct, nextDrill } from '../src/features/practice/drills.ts';
import { formats, readLibrary } from '../src/features/practice/library.ts';
import { entries } from './seed.mjs';

const { drills } = readLibrary(entries);

test('each language has six complete bilingual drills', () => {
  assert.equal(new Set(drills.map(drillId)).size, 12);
  for (const language of ['Python', 'JavaScript']) {
    const bank = drills.filter((d) => d.language === language);
    assert.deepEqual(bank.map((d) => d.kind).sort(), Object.keys(formats).sort());
    for (const d of bank) {
      assert.ok([...d.ask, ...d.why].every((t) => t.trim().length > 0));
      assert.equal(new Set(d.choices).size, d.choices.length);
      assert.ok(d.solution.every((i) => d.choices[i]));
      if (d.kind === 'trace') assert.ok(d.steps.length > 1);
      if (d.kind === 'blank') assert.ok(d.code.includes('___'));
    }
  }
});
test('only complete, correct answers pass', () => {
  for (const d of drills) {
    const answer = d.solution.reduce((p, i) => selectChoice(d, p, i), []);
    assert.ok(correct(d, answer));
    assert.ok(!correct(d, answer.slice(1)));
    if (d.kind === 'order') {
      assert.ok(!correct(d, [...answer].reverse()));
      assert.deepEqual(selectChoice(d, answer, answer[0]), answer.slice(1));
    } else {
      const changed = selectChoice(d, answer, (answer[0] + 1) % d.choices.length);
      assert.equal(changed.length, 1);
      assert.ok(!correct(d, changed));
    }
  }
});
test('resume chooses unseen drills, then missed ones, and stops after all pass', () => {
  const history = new Map();
  for (const d of drills) {
    assert.equal(nextDrill(drills, history), d);
    history.set(drillId(d), false);
  }
  for (const d of drills) {
    assert.equal(nextDrill(drills, history), d);
    assert.notEqual(nextDrill(drills, history, d), d);
    history.set(drillId(d), true);
  }
  assert.equal(nextDrill(drills, history), undefined);
});
