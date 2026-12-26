import quick from '../../../../../services/api/seed/quick-coding.json';
import coding from '../../../../../services/api/seed/coding.json';
import systems from '../../../../../services/api/seed/system-design.json';
import classes from '../../../../../services/api/seed/low-level-design.json';
import talk from '../../../../../services/api/seed/tech-talk.json';
import behavior from '../../../../../services/api/seed/behavioral.json';
import reviews from '../../../../../services/api/seed/code-review.json';
import builds from '../../../../../services/api/seed/ai-build.json';
import { type Drill, drillId } from './drills';
import { type Library, type Question, readLibrary } from './library';

export { type Question, type Track, tracks, trackIds } from './library';

// The questions the app came with. They work offline, until a download replaces them.
const kinds = {
  'quick-coding': quick,
  coding,
  'system-design': systems,
  'tech-talk': talk,
  behavioral: behavior,
  'low-level-design': classes,
  'code-review': reviews,
  'ai-build': builds,
};
const bundled = Object.entries(kinds).flatMap(([kind, list]) => list.map((q) => ({ ...q, kind })));

// Replaced only while the app opens (download.ts), before any screen has read them.
export let questions: Question[] = [];
export let byId = new Map<string, Question>();
export let drills: Drill[] = [];
export let drillById = new Map<string, Drill>();
export function setLibrary(library: Library) {
  questions = library.questions;
  drills = library.drills;
  byId = new Map(questions.map((q) => [q.id, q]));
  drillById = new Map(drills.map((d) => [drillId(d), d]));
}
setLibrary(readLibrary(bundled)!);
