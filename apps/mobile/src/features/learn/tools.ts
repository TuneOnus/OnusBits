export function reviewBullet(text: string) {
  const words = text.trim().split(/\s+/).filter(Boolean);
  return [
    {
      label: 'Start with your contribution',
      pass: /^(built|led|wrote|designed|shipped|automated|reduced|created|delivered|cut|grew|implemented|launched|improved|developed|optimized|migrated|managed|increased|maintained|tested|fixed|deployed)\b/i.test(
        text.trim(),
      ),
      tip: 'Use a specific action verb and name the part you owned.',
    },
    {
      label: 'Show scale or impact',
      pass: /\d/.test(text),
      tip: 'If you have a real figure, add a count, time saved or measured change. Never invent a number.',
    },
    {
      label: 'Keep it focused',
      pass: words.length >= 5 && words.length <= 30,
      tip: 'Aim for one accomplishment in roughly 5–30 words.',
    },
    {
      label: 'Remove personal contact details',
      pass: !/@|(?:\d[ .()-]*){9}/.test(text),
      tip: 'Remove email addresses and phone numbers from the bullet.',
    },
  ];
}
const webKinds: Record<string, string> = {
  coding: 'coding',
  system: 'system-design',
  classes: 'low-level-design',
  tech: 'tech-talk',
  behavior: 'behavioral',
  build: 'ai-build',
  review: 'code-review',
};
export function desktopLink(origin: string, id: string) {
  const [track, topic] = id.split('/');
  const kind = webKinds[track];
  if (!kind || !topic || !/^[-\w]+$/.test(topic)) return null;
  return origin + '/practice/' + kind + '/' + topic;
}
