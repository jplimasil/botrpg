/** O arquivo da cópia de segurança, igual no site e no bot (este arquivo vai para lá pelo npm run sync-kit). */
export const FORMATO = "altair-backup";
export const VERSAO = 1;

/**
 * O que entra na cópia. Ficam de fora, de propósito: membros (têm e-mail), convites e preferências, porque o arquivo
 * vai para um canal do Discord; e as rolagens, que só crescem.
 */
export const COLECOES = ["characters", "characterStatus", "fundos", "dadosSalvos", "compendio", "missoes", "loja", "lojaHistorico", "trocas", "scenarios"] as const;
/** Coleções dentro de cada documento. */
export const SUBCOLECOES: Partial<Record<(typeof COLECOES)[number], string>> = { missoes: "aceites", scenarios: "elements" };

export type Dados = Record<string, unknown>;

export interface Copia {
  formato: typeof FORMATO;
  versao: number;
  /** ISO. */
  criadoEm: string;
  /** Caminho no banco ("characters/abc") → conteúdo. As datas viram `{ __data: "ISO" }`. */
  docs: Record<string, Dados>;
}

const temData = (v: object): v is { toDate(): Date } => typeof (v as { toDate?: unknown }).toDate === "function";

/** Deixa o valor pronto para JSON, com as chaves em ordem (assim cópias iguais dão textos iguais). */
export function paraArquivo(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(paraArquivo);
  if (typeof v !== "object" || v === null) return v;
  if (temData(v)) return { __data: v.toDate().toISOString() };
  const o = v as Dados;
  return Object.fromEntries(
    Object.keys(o)
      .sort()
      .map((k) => [k, paraArquivo(o[k])]),
  );
}

export function montarCopia(docs: Map<string, Dados>, agora: Date): Copia {
  const emOrdem = [...docs].sort(([a], [b]) => (a < b ? -1 : 1));
  return {
    formato: FORMATO,
    versao: VERSAO,
    criadoEm: agora.toISOString(),
    docs: Object.fromEntries(emOrdem.map(([caminho, d]) => [caminho, paraArquivo(d) as Dados])),
  };
}

/** Quantos documentos há numa coleção (sem contar as subcoleções). */
export function contar(copia: Copia, colecao: string): number {
  return Object.keys(copia.docs).filter((c) => c.startsWith(`${colecao}/`) && c.split("/").length === 2).length;
}

/** "altair-2026-12-31-0214", no horário de Brasília. */
export function nomeArquivo(agora: Date): string {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: "America/Sao_Paulo",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(agora)
      .map((x) => [x.type, x.value]),
  );
  return `altair-${p.year}-${p.month}-${p.day}-${p.hour}${p.minute}`;
}
