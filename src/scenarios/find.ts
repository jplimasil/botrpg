export interface Named {
  name: string;
  updatedAt?: number;
}

export type FindResult<T> =
  | { kind: "found"; item: T }
  | { kind: "ambiguous"; items: T[] }
  | { kind: "notFound"; suggestions: T[] }
  | { kind: "empty" };

const MAX_OPTIONS = 10;
const MAX_SUGGESTIONS = 3;

export function normalize(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

/** Mais recente primeiro; sem data (ou empate), ordem alfabética. */
function recentThenName<T extends Named>(a: T, b: T): number {
  return (b.updatedAt ?? 0) - (a.updatedAt ?? 0) || a.name.localeCompare(b.name, "pt-BR");
}

function byRecent<T extends Named>(items: T[]): T[] {
  return [...items].sort(recentThenName);
}

function pick<T extends Named>(matches: T[]): FindResult<T> | null {
  if (matches.length === 1) return { kind: "found", item: matches[0] };
  if (matches.length > 1) return { kind: "ambiguous", items: byRecent(matches).slice(0, MAX_OPTIONS) };
  return null;
}

/** Busca flexível: exato, depois início, depois trecho; vários candidatos viram uma lista. */
export function findByName<T extends Named>(list: T[], query: string): FindResult<T> {
  const q = normalize(query);
  if (!q) return { kind: "empty" };
  const named = list.map((item) => ({ item, n: normalize(item.name) }));

  const exact = pick(named.filter((x) => x.n === q).map((x) => x.item));
  if (exact) return exact;
  const prefix = pick(named.filter((x) => x.n.startsWith(q)).map((x) => x.item));
  if (prefix) return prefix;
  const contains = pick(named.filter((x) => x.n.includes(q)).map((x) => x.item));
  if (contains) return contains;

  const words = new Set(q.split(" "));
  const scored = named
    .map((x) => ({ item: x.item, score: x.n.split(" ").filter((w) => words.has(w)).length }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || recentThenName(a.item, b.item));
  return { kind: "notFound", suggestions: scored.slice(0, MAX_SUGGESTIONS).map((x) => x.item) };
}
