/** Magias sem categoria contam como "Ataque". */
export const categoryOf = (s) => s.category ?? "Ataque";
export function effectOf(s) {
    const cat = categoryOf(s);
    const value = cat === "Ataque" ? s.damage : cat === "Cura" ? s.healing : cat === "Defesa" ? s.defense : undefined;
    const label = cat === "Ataque" ? "Dano" : cat === "Cura" ? "Cura" : "Defesa";
    return value ? { label, value } : null;
}
