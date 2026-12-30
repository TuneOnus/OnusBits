// The part of Markdown that lessons use, as on the website: paragraphs, lists, tables, code, bold, italics and links.
export type Span = { text: string; bold?: true; italic?: true; code?: true; href?: string };
export type Item = { spans: Span[]; under?: List };
export type List = { type: 'list'; ordered: boolean; start: number; items: Item[] };
export type Block =
  | List
  | { type: 'code'; lang: string; text: string }
  | { type: 'table'; head: Span[][]; rows: Span[][][] }
  | { type: 'heading'; spans: Span[]; step?: string }
  | { type: 'text'; spans: Span[] };

const marks =
  /(````.+?````|`[^`]+`|\*\*(?:`[^`]*`|[\s\S])+?\*\*|\[[^\]]+\]\((?:https?:\/\/|\/)[^)\s]+\)|(?<![\w\\*])\*(?!\s)[^*\n]+?(?<!\s)\*(?!\w)|^_(?!_)[^\n]+(?<!_)_$)/;

export function inline(text: string, look: Omit<Span, 'text'> = {}): Span[] {
  return text.split(marks).flatMap((part, i): Span[] => {
    if (!part) return [];
    if (i % 2 === 0) return [{ ...look, text: part.replace(/\\([\\_*[\]|.+#!()<>~`{}-])/g, '$1') }];
    if (part.startsWith('`')) return [{ ...look, code: true, text: part.replace(/^`+|`+$/g, '') }];
    if (part.startsWith('**')) return inline(part.slice(2, -2), { ...look, bold: true });
    if (part.startsWith('*') || part.startsWith('_'))
      return inline(part.slice(1, -1), { ...look, italic: true });
    const [, words, href] = part.match(/^\[([^\]]+)\]\((.+)\)$/)!;
    return inline(words, { ...look, href });
  });
}

const item = /^( *)([-*]|\d+\.) +(.*)$/;
function list(lines: string[]): List {
  const indent = lines[0].match(item)![1].length;
  const items: { text: string[]; under: string[] }[] = [];
  for (const line of lines) {
    const m = line.match(item);
    const last = items.at(-1);
    if (m && (m[1].length <= indent || !last)) items.push({ text: [m[3]], under: [] });
    else if (m || last!.under.length) last!.under.push(line);
    else last!.text.push(line.trim());
  }
  const number = lines[0].match(/^ *(\d+)\./);
  return {
    type: 'list',
    ordered: !!number,
    start: number ? Number(number[1]) : 1,
    items: items.map((it) => ({
      spans: inline(it.text.join(' ')),
      ...(it.under.length ? { under: list(it.under) } : {}),
    })),
  };
}
const cells = (line: string) =>
  line
    .trim()
    .replace(/^\||\|$/g, '')
    .split(/(?<!\\)\|/)
    .map((c) => inline(c.trim()));

export function parse(source: string): Block[] {
  const lines = source.split('\n');
  const out: Block[] = [];
  let i = 0;
  const take = (more: (line: string) => boolean) => {
    const from = i;
    while (i < lines.length && more(lines[i])) i++;
    return lines.slice(from, i);
  };
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) i++;
    else if (line.startsWith('```')) {
      const lang = line.slice(3).trim().split(/\s+/)[0];
      i++;
      out.push({ type: 'code', lang, text: take((l) => !l.startsWith('```')).join('\n') });
      i++;
    } else if (line.startsWith('|')) {
      const [head = [], ...rows] = take((l) => l.startsWith('|'))
        .filter((l) => !/^\|[\s:|-]+\|$/.test(l))
        .map(cells);
      out.push({ type: 'table', head, rows });
    } else if (item.test(line)) out.push(list(take((l) => item.test(l) || /^ {2,}\S/.test(l))));
    else if (/^#{1,6} /.test(line)) {
      out.push({ type: 'heading', spans: inline(line.replace(/^#+ /, '')) });
      i++;
    } else {
      const text = take((l) => !!l.trim() && !/^(```|\||#{1,6} )/.test(l) && !item.test(l));
      // A line that is only "**3. Words**" is the lesson's own section heading.
      const step = text.length === 1 && text[0].trim().match(/^\*\*(\d+)\. (.+?)\*\*$/);
      if (step) out.push({ type: 'heading', step: step[1], spans: inline(step[2]) });
      else
        out.push({
          type: 'text',
          spans: text.flatMap((l, n) => (n ? [{ text: '\n' }, ...inline(l)] : inline(l))),
        });
    }
  }
  return out;
}
