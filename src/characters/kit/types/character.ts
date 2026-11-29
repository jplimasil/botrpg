// Copiado de necromancer-interactive-grimoire (src/types/character.ts) — não editar; rode npm run sync-kit
export type SpellCategory = "Ataque" | "Defesa" | "Cura" | "Passiva";

export interface SpellCost {
  type: "mana" | "energia";
  value: number;
}

export interface Spell {
  id: string;
  name: string;
  description?: string;
  category?: SpellCategory;
  damage?: string;
  healing?: string;
  defense?: string;
  cost?: SpellCost;
}

export interface Resource {
  current: number;
  max: number;
}

export type ResourceKey = "hp" | "mp" | "energia" | "cosmos" | "popularidade";
export type MoedaKey = "ouro" | "aco" | "asteri";
export type ListField =
  | "habilidades"
  | "slots"
  | "passivas"
  | "buffs"
  | "debuffs"
  | "vantagens"
  | "desvantagens"
  | "conquistas";

export interface Perfil {
  idade: string;
  peso: string;
  altura: string;
  porteFisico: string;
}

export interface InventoryItem {
  id: string;
  name: string;
  description?: string;
  quantity?: number;
  type?: string;
  slot?: string;
}

export interface NoteBlock {
  id: string;
  title: string;
  content: string;
}

export interface CharacterData {
  id: string;
  name: string;
  classe: string;
  raca: string;
  level: number;
  xp: number;
  hp: Resource;
  mp: Resource;
  energia: Resource;
  cosmos: Resource;
  popularidade: Resource;
  perfil: Perfil;
  moedas: Record<MoedaKey, number>;
  equipment: Record<string, InventoryItem | null>;
  backpack: InventoryItem[];
  habilidades: string[];
  slots: string[];
  passivas: string[];
  buffs: string[];
  debuffs: string[];
  vantagens: string[];
  desvantagens: string[];
  conquistas: string[];
  spells: Spell[];
  notes: string;
  retrato?: string;
  /** uid do jogador dono da ficha; ausente = sem dono (só o Mestre edita). */
  ownerId?: string;
  capacidadeMochila?: number;
}

export interface StatusAttribute {
  id: number;
  name: string;
  value: number;
  description: string;
}

export interface CharacterStatus {
  requisitos: StatusAttribute[];
  rolagem: StatusAttribute[];
}
