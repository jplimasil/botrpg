// Copiado de necromancer-interactive-grimoire (src/lib/defaults.ts) — não editar; rode npm run sync-kit
import { v4 as uuidv4 } from "uuid";
import type { CharacterData, CharacterStatus, StatusAttribute } from "../types/character.js";

export const DEFAULT_BACKPACK_CAPACITY = 12;

export const newId = (prefix: string): string => `${prefix}-${uuidv4()}`;

export const DEFAULT_CHARACTER: Omit<CharacterData, "id"> = {
  name: "Novo Personagem",
  classe: "Necromante",
  raca: "Humano",
  level: 1,
  xp: 0,
  hp: { current: 10, max: 10 },
  mp: { current: 20, max: 20 },
  energia: { current: 10, max: 10 },
  cosmos: { current: 5, max: 5 },
  popularidade: { current: 0, max: 100 },
  perfil: {
    idade: "25",
    peso: "70",
    altura: "1.75",
    porteFisico: "Médio"
  },
  moedas: {
    ouro: 100,
    aco: 0,
    asteri: 0
  },
  equipment: {
    weapon: { id: "equip-weapon", name: "Cajado", description: "Um simples cajado de madeira" },
    armor: { id: "equip-armor", name: "Túnica", description: "Túnica simples de pano" },
    accessory: { id: "equip-accessory", name: "Amuleto", description: "Amuleto de proteção básico" }
  },
  backpack: [
    { id: "item-pocao-cura", name: "Poção de Cura", quantity: 3, description: "Recupera 5 pontos de vida" },
    { id: "item-pocao-mana", name: "Poção de Mana", quantity: 2, description: "Recupera 5 pontos de mana" }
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
    {
      id: "spell-drenar-vida",
      name: "Drenar Vida",
      description: "Drena 5 pontos de vida do alvo",
      category: "Ataque"
    }
  ],
  notes: "Anotações sobre o personagem...",
  capacidadeMochila: 12
};

const DEFAULT_REQUISITOS: StatusAttribute[] = [
  { id: 1, name: "Força", value: 28, description: "Força física bruta" },
  { id: 2, name: "Agilidade", value: 23, description: "Destreza em movimentos ágeis" },
  { id: 3, name: "Velocidade", value: 23, description: "Rapidez de movimentos" },
  { id: 4, name: "Equilíbrio", value: 23, description: "Capacidade de manter-se estável" },
  { id: 5, name: "Técnica", value: 25, description: "Habilidade geral em técnicas" },
  { id: 6, name: "Técnica com arma", value: 33, description: "Domínio no uso de armas" },
  { id: 7, name: "Técnica com magia", value: 50, description: "Domínio em magia" },
  { id: 8, name: "Sapiência", value: 50, description: "Conhecimento amplo, sabedoria" },
  { id: 9, name: "Raciocínio", value: 50, description: "Facilidade de pensar e deduzir" },
  { id: 10, name: "Coragem", value: 14, description: "Capacidade de resistir ao medo" },
  { id: 11, name: "Carisma", value: 22, description: "Poder de influência e liderança" },
  { id: 12, name: "Mira", value: 19, description: "Precisão em ataques à distância" },
  { id: 13, name: "Precisão", value: 19, description: "Exatidão em ações delicadas" },
  { id: 14, name: "Constituição Mágica", value: 40, description: "Resistência à magia" },
  { id: 15, name: "Molde de Magia", value: 50, description: "Capacidade de moldar magias" },
  { id: 16, name: "Consistência de Magia", value: 43, description: "Estabilidade em magias lançadas" },
  { id: 17, name: "Constituição", value: 27, description: "Resistência física e saúde" },
];

const DEFAULT_ROLAGEM: StatusAttribute[] = [
  { id: 1, name: "Intuição", value: 21, description: "Instinto e pressentimento" },
  { id: 2, name: "Percepção", value: 20, description: "Atenção aos detalhes, sentidos" },
  { id: 3, name: "Força de Vontade", value: 20, description: "Determinação" },
  { id: 4, name: "Furtividade", value: 17, description: "Discrição e silêncio" },
];

export const DEFAULT_STATUS: CharacterStatus = {
  requisitos: DEFAULT_REQUISITOS,
  rolagem: DEFAULT_ROLAGEM,
};
