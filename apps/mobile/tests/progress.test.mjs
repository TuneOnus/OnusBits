import assert from 'node:assert/strict';
import test from 'node:test';
import { summary } from '../src/features/progress/summary.ts';

const today = new Date(2026, 11, 25, 9).getTime();
const attempt = (date, confident = true) => ({
  id: 'coding/refund-pair',
  time: new Date(2026, 11, date, 23, 59).getTime(),
  confident,
});

test('a new learner has no activity', () => {
  const { streak, latest, week } = summary([], today);
  assert.equal(streak, 0);
  assert.equal(latest.size, 0);
  assert.equal(week.filter((d) => d.done).length, 0);
});

test('a streak counts local dates once, allows today to be unfinished and stops at gaps', () => {
  const { streak, week } = summary([attempt(24), attempt(24), attempt(23), attempt(21)], today);
  assert.equal(streak, 2);
  assert.deepEqual(
    week.map((d) => d.done),
    [false, false, true, false, true, true, false],
  );
  assert.equal(summary([attempt(23)], today).streak, 0);
});

test('a repeat changes confidence without double counting the question', () => {
  const { latest, streak } = summary([{ ...attempt(25, false), time: today }, attempt(24)], today);
  assert.equal(streak, 2);
  assert.equal(latest.size, 1);
  assert.equal(latest.get('coding/refund-pair'), false);
});

test('repeat practice puts the most recently missed question first after a restart', () => {
  const rounds = [
    { ...attempt(25, false), id: 'quick/slice' },
    { ...attempt(24, false), id: 'quick/range' },
    { ...attempt(23), id: 'quick/slice' },
  ];
  const restored = JSON.parse(JSON.stringify(rounds));
  assert.equal(summary(restored, today).revisit, 'quick/slice');
  restored.unshift({ ...attempt(26), id: 'quick/slice' });
  assert.equal(summary(restored, today).revisit, 'quick/range');
  restored.unshift({ ...attempt(27), id: 'quick/range' });
  assert.equal(summary(restored, today).revisit, undefined);
});
