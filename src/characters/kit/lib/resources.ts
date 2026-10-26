// Copiado de necromancer-interactive-grimoire (src/lib/resources.ts) — não editar; rode npm run sync-kit
import type { Resource } from "../types/character.js";

export function toSafeNumber(v: unknown, fallback = 0): number {
  if (v === null || v === undefined || v === "") return fallback;
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? n : fallback;
}

export function clampResource(r: Resource): Resource {
  const max = Math.max(1, Math.round(toSafeNumber(r?.max, 1)));
  const current = Math.min(max, Math.max(0, Math.round(toSafeNumber(r?.current, 0))));
  return { current, max };
}

export function setResourceCurrent(r: Resource, current: number): Resource {
  return clampResource({ ...r, current });
}

export function adjustResource(r: Resource, delta: number): Resource {
  return setResourceCurrent(r, r.current + delta);
}

export function resourcePercent(r: Resource): number {
  const { current, max } = clampResource(r);
  return Math.min(100, Math.max(0, (current / max) * 100));
}
