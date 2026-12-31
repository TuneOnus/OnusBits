const tracks: Record<string, string> = {
  coding: 'coding',
  'system-design': 'system',
  'low-level-design': 'classes',
  'tech-talk': 'tech',
  behavioral: 'behavior',
  'ai-build': 'build',
  'code-review': 'review',
};
export type Target = { round: string } | { lesson: string } | { pattern: string } | { url: string } | null;

/** Where a link in a lesson leads: a screen of the app when it has one, or else the website. */
export function targetOf(href: string, origin: string): Target {
  if (/^https?:\/\//.test(href)) return { url: href };
  const path = href.split(/[?#]/)[0];
  const lesson = path.match(/^\/courses\/[\w-]+\/([\w.-]+)$/);
  if (lesson) return { lesson: lesson[1] };
  const pattern = path.match(/^\/learn\/patterns\/([\w-]+)$/);
  if (pattern) return { pattern: pattern[1] };
  const round = path.match(/^\/(?:practice|interview)\/([\w-]+)\/([\w-]+)$/);
  if (round && Object.hasOwn(tracks, round[1])) {
    const spoken = round[1] === 'tech-talk' || round[1] === 'behavioral';
    return { round: tracks[round[1]] + '/' + round[2] + (spoken ? '/0' : '') };
  }
  return origin && /^\/(?!\/)/.test(href) ? { url: origin + href } : null;
}
