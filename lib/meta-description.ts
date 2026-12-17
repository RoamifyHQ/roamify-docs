const MAX = 155;
const MIN_SENTENCE = 100;
const MIN_CLAUSE = 80;

const SENTENCE_END = /(?<=[.!?。！？])\s+/u;
const CLAUSE = /[;,:，、；\u060C]\s*/gu;
const TRAILING = /[\s,;:，、；\u060C]+$/u;
const ALREADY_ENDED = /[.!?。！？]$/u;

function finish(text: string): string {
  const out = text.replace(TRAILING, '').trim();
  if (!out || ALREADY_ENDED.test(out)) return out;
  return `${out}.`;
}

function longest(options: string[]): string | undefined {
  return options.reduce<string | undefined>((best, item) => (!best || item.length > best.length ? item : best), undefined);
}

function packedSentences(text: string): string | undefined {
  let acc = '';
  for (const sentence of text.split(SENTENCE_END)) {
    if (!sentence) continue;
    const next = acc ? `${acc} ${sentence}` : sentence;
    if (finish(next).length > MAX) break;
    acc = next;
  }
  if (!acc) return undefined;
  const done = finish(acc);
  return done.length >= MIN_SENTENCE && done.length <= 160 ? done : undefined;
}

function cutAt(text: string, pattern: RegExp, min: number): string | undefined {
  const found: string[] = [];
  for (const match of text.matchAll(pattern)) {
    const at = match.index ?? 0;
    const done = finish(text.slice(0, at));
    if (done.length >= min && done.length <= MAX) found.push(done);
  }
  return longest(found);
}

function cutAtWord(text: string): string | undefined {
  const found: string[] = [];
  for (let i = 0; i < text.length; i++) {
    if (text[i] !== ' ') continue;
    const done = finish(text.slice(0, i));
    if (done.length > MAX) break;
    if (done.length >= MIN_SENTENCE) found.push(done);
  }
  return longest(found);
}

/**
 * Meta description for a page. Text that already fits is unchanged. Longer text is shortened at a
 * sentence, then a clause, then a word, so the snippet stays under 160 characters and does not stop
 * mid-word. The visible page description is left as written.
 */
export function tightenMetaDescription(input: string): string {
  const text = input.replace(/\s+/g, ' ').trim();
  if (text.length <= 160) return text;
  const packed = packedSentences(text);
  if (packed) return packed;
  const clause = cutAt(text, CLAUSE, MIN_CLAUSE);
  if (clause) return clause;
  const words = cutAtWord(text);
  if (words) return words;
  const best = finish(text.slice(0, MAX));
  return best.length <= 160 ? best : best.slice(0, 160);
}

const BRAND = ' | Roamify';
const LONG_BRAND = ' | Roamify eSIM API';

/**
 * Browser title. The layout template adds " | Roamify". A title that would still be under 15
 * characters gets an absolute title with "Roamify eSIM API" instead, so short translated titles
 * stay readable in search results.
 */
export function documentTitle(title: string): string | { absolute: string } {
  if (`${title}${BRAND}`.length >= 15) return title;
  return { absolute: `${title}${LONG_BRAND}` };
}
