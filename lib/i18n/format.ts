/**
 * A small ICU-ish message formatter. Supports:
 *   {name}                                   plain substitution
 *   {count, plural, =0 {…} one {…} other {…}} plural, `#` is the number
 *   {kind, select, a {…} b {…} other {…}}     select on a string
 * Nesting works inside the chosen branch. Anything else is left as written.
 */
export type Vars = Record<string, string | number>;

const rulesCache = new Map<string, Intl.PluralRules>();

function pluralCategory(locale: string, n: number): string {
  let rules = rulesCache.get(locale);
  if (!rules) {
    try {
      rules = new Intl.PluralRules(Intl.PluralRules.supportedLocalesOf([locale]).length ? locale : "en");
    } catch {
      rules = new Intl.PluralRules("en");
    }
    rulesCache.set(locale, rules);
  }
  return rules.select(n);
}

/** Index of the brace that closes the one at `open`. */
function closing(text: string, open: number): number {
  let depth = 0;
  for (let i = open; i < text.length; i += 1) {
    if (text[i] === "{") depth += 1;
    else if (text[i] === "}") {
      depth -= 1;
      if (depth === 0) return i;
    }
  }
  return -1;
}

/** "one {a} other {b}" -> { one: "a", other: "b" } */
function options(body: string): Record<string, string> {
  const out: Record<string, string> = {};
  let i = 0;
  while (i < body.length) {
    const open = body.indexOf("{", i);
    if (open < 0) break;
    const key = body.slice(i, open).trim();
    const end = closing(body, open);
    if (end < 0) break;
    out[key] = body.slice(open + 1, end);
    i = end + 1;
  }
  return out;
}

export function formatMessage(message: string, vars: Vars = {}, locale = "en"): string {
  let out = "";
  let i = 0;
  while (i < message.length) {
    const open = message.indexOf("{", i);
    if (open < 0) {
      out += message.slice(i);
      break;
    }
    out += message.slice(i, open);
    const end = closing(message, open);
    if (end < 0) {
      out += message.slice(open);
      break;
    }
    const inner = message.slice(open + 1, end);
    const parts = inner.split(",");
    const name = parts[0].trim();
    const type = parts[1]?.trim();
    if (parts.length >= 3 && (type === "plural" || type === "select")) {
      const body = parts.slice(2).join(",");
      const branches = options(body);
      const value = vars[name];
      let chosen: string | undefined;
      if (type === "plural") {
        const n = Number(value ?? 0);
        chosen = branches[`=${n}`] ?? branches[pluralCategory(locale, n)] ?? branches.other;
        if (chosen !== undefined) chosen = formatMessage(chosen.replace(/#/g, String(n)), vars, locale);
      } else {
        chosen = branches[String(value)] ?? branches.other;
        if (chosen !== undefined) chosen = formatMessage(chosen, vars, locale);
      }
      out += chosen ?? "";
    } else if (/^\w+$/.test(inner.trim())) {
      const value = vars[inner.trim()];
      out += value === undefined ? `{${inner}}` : String(value);
    } else {
      out += message.slice(open, end + 1);
    }
    i = end + 1;
  }
  return out;
}
