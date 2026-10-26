import { normalizeCharacter } from "../../kit/lib/normalizeCharacter.js";
import type { CharacterStatus } from "../../kit/types/character.js";

/** Ficha no formato real do Firestore (Preccis), com números absurdos, slot extra, item sem quantidade e magia sem categoria. */
export const preccis = normalizeCharacter({
  id: "p1",
  name: "Preccis",
  classe: "Todas",
  raca: "Superior",
  level: 666,
  xp: 99999999999,
  hp: { max: 16494949, current: 1539787040 },
  mp: { current: 2656565656, max: 20699464 },
  energia: { current: 10, max: 10 },
  cosmos: { max: 5, current: 5 },
  popularidade: { max: 100, current: 0 },
  perfil: { altura: "12.75", idade: "255", porteFisico: "Médio", peso: "700" },
  moedas: { ouro: 100, aco: 0, asteri: 0 },
  equipment: {
    weapon: { description: "Um simples cajado de madeira", name: "Cajado" },
    accessory: { description: "Amuleto de proteção básico", name: "Amuleto" },
    armor: { name: "Túnica", description: "Túnica simples de pano" },
    botas_maluca: { slot: "botas_maluca", id: "equip-1", description: "maluca", name: "bota" },
    anel_1745554354595: null,
  },
  backpack: [
    { name: "Poção de Cura", quantity: 3, description: "Recupera 5 pontos de vida" },
    { name: "Poção de Mana", quantity: 2, description: "Recupera 5 pontos de mana" },
    { description: "3", type: "item", id: "item-1", name: "pocao de mana" },
  ],
  habilidades: ["Invocar Esqueleto", "Toque da Morte"],
  slots: ["Slot de Habilidade 1", "Slot de Habilidade 2"],
  passivas: ["Resistência a Morte", "Comunicação com Mortos"],
  buffs: ["Armadura de Ossos: +5 DEF"],
  debuffs: ["Maldição: -3 para todos os atributos"],
  vantagens: ["Visão no Escuro", "Resistência a doenças"],
  desvantagens: ["Temido por NPCs", "Vulnerável a magia sagrada"],
  conquistas: ["Primeiros Passos"],
  spells: [
    { description: "Drena 5 pontos de vida do alvo", category: "Ataque", id: "s1", name: "Drenar Vida" },
    { id: "s2", name: "Raio", damage: "2d6", cost: { type: "mana", value: 5 } },
    { id: "s3", name: "Cura Leve", category: "Cura", healing: "1d8", cost: { type: "energia", value: 2 } },
  ],
  notes: "SEGREDO DO MESTRE",
});

/** Ficha nova, sem nada preenchido além do nome. */
export const vazio = normalizeCharacter({ id: "v1", name: "Vazio", raca: "", classe: "", perfil: { idade: "", peso: "", altura: "", porteFisico: "" } });

export const status: CharacterStatus = {
  requisitos: [
    { id: 1, name: "Força", value: 37, description: "Força física bruta" },
    { id: 2, name: "Agilidade", value: 10, description: "" },
  ],
  rolagem: [{ id: 1, name: "Instinto", value: 1200, description: "" }],
};
