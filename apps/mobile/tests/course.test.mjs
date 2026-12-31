import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { coursesOf, goOn, placeOf, readCourse, readPage } from '../src/features/course/course.ts';
import { inline, parse } from '../src/features/course/markdown.ts';
import { parseQuiz } from '../src/features/course/quiz.ts';
import { targetOf } from '../src/features/course/links.ts';

const seed = JSON.parse(readFileSync(new URL('../../../services/api/course/course-tracks.json', import.meta.url), 'utf8'));
test('the published course list is readable, and each lesson knows its neighbours', () => {
  const course = readCourse(seed);
  const all = coursesOf(course);
  assert.equal(all.length, seed.tracks.length);
  const [first] = all;
  const place = placeOf(course, first.lessons[1].id);
  assert.equal(place.track.id, first.id);
  assert.equal(place.before.id, first.lessons[0].id);
  assert.equal(place.next.id, first.lessons[2].id);
  assert.equal(placeOf(course, first.lessons[0].id).before, undefined);
});
test('continue goes to the open lesson, then the first one not done', () => {
  const lessons = ['a', 'b', 'c'].map((id) => ({ id, title: id }));
  assert.equal(goOn(lessons, ['a'], 'c').id, 'c');
  assert.equal(goOn(lessons, ['a', 'c'], 'c').id, 'b');
  assert.equal(goOn(lessons, ['a', 'b', 'c'], 'c'), undefined);
});
test('broken lists and lessons are refused, and a broken lab is only left out', () => {
  for (const bad of [null, {}, { ...seed, stages: null }, { ...seed, general: [{ id: '../x', title: 'x' }] }]) assert.equal(readCourse(bad), null);
  const words = { before: 'x', after: null, qa: [] };
  for (const bad of [null, {}, { title: 'x', en: null, ta: null }, { title: 'x', en: { before: 1 }, ta: null }]) assert.equal(readPage(bad), null);
  assert.equal(readPage({ title: 'x', stage: 1, en: words, ta: null, lab: { files: 'x' } }).lab, undefined);
});
test('a lesson becomes headings, lists, tables and code', () => {
  const blocks = parse('**2. Why**\n\nA **bold `x`** word\nnext\n\n- one\n  - under\n- two\n\n3. three\n4. four\n\n```python run\na = 1\n\n# not a heading\n```\n\n| A | B |\n|---|---|\n| `1` | 2 |\n\n### More');
  assert.deepEqual(blocks.map((b) => b.type), ['heading', 'text', 'list', 'list', 'code', 'table', 'heading']);
  assert.equal(blocks[0].step, '2');
  assert.deepEqual(blocks[1].spans.slice(1, 3), [{ bold: true, text: 'bold ' }, { bold: true, code: true, text: 'x' }]);
  assert.equal(blocks[2].items.length, 2);
  assert.equal(blocks[2].items[0].under.items[0].spans[0].text, 'under');
  assert.equal(blocks[3].start, 3);
  assert.equal(blocks[4].text, 'a = 1\n\n# not a heading');
  assert.deepEqual(blocks[5].rows[0][0], [{ code: true, text: '1' }]);
  // Unclosed code, an odd table and stray marks must not hang or throw.
  for (const odd of ['```', '|', '|---|', '- ', '**', '`', '_', '  - x\n- y', '#']) parse(odd);
  assert.deepEqual(inline('2 * 3 * 4'), [{ text: '2 * 3 * 4' }]);
});
test('a quiz needs an answer for every question', () => {
  const good = '**1.** Q?\n- A. x\n- B. y\n### Answers\n1. **B.** Because.';
  assert.deepEqual(parseQuiz(good), [{ q: 'Q?', options: [{ key: 'A', text: 'x' }, { key: 'B', text: 'y' }], answer: 'B', why: 'Because.' }]);
  assert.equal(parseQuiz(good.replace('**B.**', '**D.**')), null);
  assert.equal(parseQuiz('Just text'), null);
});
test('links open a screen of the app when there is one', () => {
  const at = 'https://example.org';
  assert.deepEqual(targetOf('/courses/ai-engineering/1-0-2', at), { lesson: '1-0-2' });
  assert.deepEqual(targetOf('/practice/tech-talk/llm-basics', at), { round: 'tech/llm-basics/0' });
  assert.deepEqual(targetOf('/interview/coding/refund-pair#x', at), { round: 'coding/refund-pair' });
  assert.deepEqual(targetOf('/learn/patterns/fixed-window', at), { pattern: 'fixed-window' });
  assert.deepEqual(targetOf('/resume', at), { url: at + '/resume' });
  assert.deepEqual(targetOf('https://docs.python.org', ''), { url: 'https://docs.python.org' });
  assert.equal(targetOf('/resume', ''), null);
  assert.equal(targetOf('//evil.example', at), null);
});
