// Copiado de necromancer-interactive-grimoire (src/lib/normalizeCharacter.ts) — não editar; rode npm run sync-kit
import type {
  CharacterData,
  CharacterStatus,
  InventoryItem,
  MoedaKey,
  Resource,
  ResourceKey,
  Spell,
  StatusAttribute,
  ListField,
} from "../types/character.js";
import { DEFAULT_BACKPACK_CAPACITY, DEFAULT_CHARACTER, DEFAULT_STATUS, newId } from "./defaults.js";
import { clampResource, toSafeNumber } from "./resources.js";

type Raw = Record<string, unknown>;

const isObject = (v: unknown): v is Raw => typeof v === "object" && v !== null && !Array.isArray(v);

const text = (v: unknown, fallback: string): string =>
  typeof v === "string" ? v : v === null || v === undefined ? fallback : String(v);

const RESOURCE_KEYS: ResourceKey[] = ["hp", "mp", "energia", "cosmos", "popularidade"];
const MOEDA_KEYS: MoedaKey[] = ["ouro", "aco", "asteri"];
const LIST_FIELDS: ListField[] = [
  "habilidades", "slots", "passivas", "buffs", "debuffs", "vantagens", "desvantagens", "conquistas",
];

function normalizeResource(raw: unknown, fallback: Resource): Resource {
  if (!isObject(raw)) return { ...fallback };
  return clampResource({
    current: toSafeNumber(raw.current, fallback.current),
    max: toSafeNumber(raw.max, fallback.max),
  });
}

function normalizeItem(raw: unknown): InventoryItem | null {
  if (!isObject(raw)) return null;
  const item = { ...raw } as unknown as InventoryItem;
  item.id = typeof raw.id === "string" && raw.id ? raw.id : newId("item");
  item.name = text(raw.name, "");
  return item;
}

export function normalizeCharacter(raw: Raw & { id: string }): CharacterData {
  const d = DEFAULT_CHARACTER;
  const perfilRaw = isObject(raw.perfil) ? raw.perfil : {};
  const moedasRaw = isObject(raw.moedas) ? raw.moedas : {};

  const result: Raw = {
    ...raw,
    id: raw.id,
    name: text(raw.name, "").trim() ? text(raw.name, "") : "Sem nome",
    classe: text(raw.classe, d.classe),
    raca: text(raw.raca, d.raca),
    level: Math.max(1, Math.round(toSafeNumber(raw.level, d.level))),
    xp: Math.max(0, toSafeNumber(raw.xp, d.xp)),
    perfil: {
      idade: text(perfilRaw.idade, d.perfil.idade),
      peso: text(perfilRaw.peso, d.perfil.peso),
      altura: text(perfilRaw.altura, d.perfil.altura),
      porteFisico: text(perfilRaw.porteFisico, d.perfil.porteFisico),
    },
    moedas: Object.fromEntries(
      MOEDA_KEYS.map((k) => [k, Math.max(0, toSafeNumber(moedasRaw[k], 0))]),
    ),
    equipment: {},
    backpack: Array.isArray(raw.backpack)
      ? raw.backpack.map(normalizeItem).filter((i): i is InventoryItem => i !== null)
      : [],
    spells: Array.isArray(raw.spells)
      ? (raw.spells.filter(isObject).map((s) => ({
          ...s,
          id: typeof s.id === "string" && s.id ? s.id : newId("spell"),
          name: text(s.name, ""),
        })) as unknown as Spell[])
      : [],
    notes: text(raw.notes, d.notes),
    capacidadeMochila: Math.min(
      36,
      Math.max(1, Math.round(toSafeNumber(raw.capacidadeMochila, DEFAULT_BACKPACK_CAPACITY))),
    ),
  };

  for (const k of RESOURCE_KEYS) result[k] = normalizeResource(raw[k], d[k]);
  for (const f of LIST_FIELDS) {
    result[f] = Array.isArray(raw[f]) ? (raw[f] as unknown[]).map((v) => text(v, "")) : [];
  }

  if (isObject(raw.equipment)) {
    const eq: Record<string, InventoryItem | null> = {};
    for (const [slot, value] of Object.entries(raw.equipment)) eq[slot] = normalizeItem(value);
    result.equipment = eq;
  }

  if (typeof raw.retrato !== "string") delete result.retrato;

  return result as unknown as CharacterData;
}

function normalizeAttrs(raw: unknown): StatusAttribute[] {
  return (raw as unknown[]).filter(isObject).map((a, i) => ({
    id: toSafeNumber(a.id, i + 1),
    name: text(a.name, ""),
    value: Math.max(0, toSafeNumber(a.value, 0)),
    description: text(a.description, ""),
  }));
}

export function normalizeStatus(raw: unknown): CharacterStatus {
  if (!isObject(raw) || !Array.isArray(raw.requisitos) || !Array.isArray(raw.rolagem)) {
    return DEFAULT_STATUS;
  }
  return { requisitos: normalizeAttrs(raw.requisitos), rolagem: normalizeAttrs(raw.rolagem) };
}
