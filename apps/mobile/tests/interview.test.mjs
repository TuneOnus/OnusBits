import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { followUp, interviewPayload, maxAnswers } from '../src/features/interview/session.ts';

test('each interview has two distinct localized follow-ups', () => {
  for (const story of [true, false]) {
    for (const tamil of [true, false]) {
      const lines = [0, 1].map(i => followUp(story, tamil, i));
      assert.notEqual(lines[0], lines[1]);
      for (const line of lines) assert.equal(/\p{Script=Tamil}/u.test(line), tamil);
      assert.equal(followUp(story, tamil, maxAnswers - 1), undefined);
    }
  }
});

for (const [track, kind] of [['tech', 'tech-talk'], ['behavior', 'behavioral']]) {
  test(kind + ' maps every spoken prompt and excludes private notes', () => {
    const url = new URL('../../../services/api/seed/' + kind + '.json', import.meta.url);
    const topics = JSON.parse(readFileSync(url, 'utf8'));
    for (const topic of topics) {
      topic.pool.forEach((q, i) => {
        const prompt = {
          id: track + '/' + topic.id + '/' + i, title: topic.title, track,
          prompt: q.ask.en, tamil: q.ask.ta, review: q.points, reviewTa: [q.ta],
          notes: 'Private draft',
        };
        const turns = [{ who: 'interviewer', text: q.ask.ta }, { who: 'candidate', text: 'Answer' }];
        const data = interviewPayload(prompt, true, turns);
        assert.equal(data.kind, kind);
        assert.equal(data.topicId, topic.id);
        assert.equal(data.coach, 'ta');
        assert.equal(data.work.answered, 1);
        assert.deepEqual(data.turns, turns);
        assert.equal(data.work.questions[0].ta, q.ta);
        assert.deepEqual(data.work.questions[0].ask, q.ask);
        assert.equal(JSON.stringify(data).includes(prompt.notes), false);
        assert.equal(interviewPayload(prompt, false, []).work.answered, 0);
      });
    }
  });
}
test('non-spoken rounds cannot be submitted', () => {
  assert.throws(() => interviewPayload({ id: 'coding/test' }, false, []), /spoken/);
});
