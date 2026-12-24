/** Turns the ingredient list printed on a label into clean, comparable names. */

export type ParsedIngredient = { label: string; /** Normalized spellings to look up, best first. */ keys: string[] };

export function normalize(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9/,.+\- ]/g, ' ')
    .replace(/\s*\/\s*/g, '/')
    .replace(/\s+/g, ' ')
    .replace(/^[\s.,\-/+]+|[\s.,\-/+]+$/g, '');
}

/** Splits on separators, ignoring those inside brackets and in names like "1,2-hexanediol". */
function split(text: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let current = '';
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '(' || c === '[') depth++;
    if (c === ')' || c === ']') depth = Math.max(0, depth - 1);
    const digitComma = c === ',' && /\d/.test(text[i - 1] ?? '') && /\d/.test(text[i + 1] ?? '');
    const separator =
      c === '\n' || c === ';' || c === '•' || c === '·' || c === '●' || (c === ',' && !digitComma);
    // An unclosed bracket on a badly typed label must not swallow the rest of the list.
    if (separator && (depth === 0 || !/[)\]]/.test(text.slice(i)))) {
      parts.push(current);
      current = '';
      depth = 0;
    } else {
      current += c;
    }
  }
  parts.push(current);
  return parts;
}

export function parseIngredients(text: string | null | undefined): ParsedIngredient[] {
  if (!text) return [];
  const body = text
    .replace(/<[^>]+>/g, ' ')
    .replace(/_/g, ' ')
    .replace(/^[\s\S]{0,80}?\b(?:ingredients?|ingrédients?|ingredienti|ingredientes|inhaltsstoffe|inci)\b\s*(?:\([^)]*\))?\s*[:\-–]?\s*/i, '')
    .replace(/\b(?:may contain|peut contenir|kann enthalten)\b\s*:?|\[?\+\/-\]?/gi, ', ')
    .replace(/\(?\b(?:code )?f\.?i\.?l\.?\b[\s\S]*$/i, '');

  const seen = new Set<string>();
  const out: ParsedIngredient[] = [];
  for (const part of split(body)) {
    const label = part
      .replace(/\b\d+(?:[.,]\d+)?\s*%/g, ' ')
      .replace(/[*†‡®™]+/g, ' ')
      .replace(/\s+/g, ' ')
      .replace(/^[\s.:\-–]+|[\s.:\-–]+$/g, '')
      .trim();
    const whole = normalize(label);
    if (whole.length < 2 || !/[a-z]{2}/.test(whole) || whole.length > 160) continue;

    const outside = normalize(label.replace(/[([][^)\]]*[)\]]?/g, ' '));
    const inside = [...label.matchAll(/[([]([^)\]]+)[)\]]?/g)].map((m) => normalize(m[1]));
    const slashes = [outside, ...inside].flatMap((k) => (k.includes('/') ? k.split('/').map(normalize) : []));
    const keys = [...new Set([whole, outside, ...inside, ...slashes])].filter((k) => k.length > 1);
    if (seen.has(keys[0])) continue;
    seen.add(keys[0]);
    out.push({ label: label.length > 90 ? `${label.slice(0, 87)}...` : label, keys });
  }
  return out;
}
