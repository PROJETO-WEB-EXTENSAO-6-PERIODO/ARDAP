import { hojeISO } from "../../services/datas";

export type ChaveModulo =
  | "animais"
  | "supatas"
  | "adocoes"
  | "castracoes"
  | "cirurgias"
  | "hipossuficiencia"
  | "eutanasia";

export type Especie = "cao" | "gato" | "outro";
export type Granularidade = "dia" | "semana" | "mes" | "ano";

export interface ItemRanking {
  rotulo: string;
  total: number;
}

export type PontoSerie = { inicio: string; fim: string } & Record<ChaveModulo, number>;

export interface Painel {
  geradoEm: string;
  filtro: { inicio: string; fim: string; especie: Especie | null; granularidade: Granularidade };
  anterior: { inicio: string; fim: string } | null;
  totais: Record<ChaveModulo, number>;
  totaisAnteriores: Record<ChaveModulo, number> | null;
  serie: PontoSerie[];
  especiePorModulo: Record<
    Exclude<ChaveModulo, "hipossuficiencia">,
    Record<Especie | "naoInformado", number>
  >;
  abrigo: {
    total: number;
    castrados: number;
    vacinados: number;
    vermifugados: number;
    medicacao: number;
  };
  animais: { porSexo: ItemRanking[]; porPorte: ItemRanking[]; porTemperamento: ItemRanking[] };
  supatas: { porSituacao: ItemRanking[]; porSexo: ItemRanking[] };
  adocoes: { porSexo: ItemRanking[]; porCidade: ItemRanking[]; cidadesDistintas: number };
  procedimentos: {
    porProcedimento: Array<ItemRanking & { tipo: "Castração" | "Cirurgia" }>;
    porBairro: Array<ItemRanking & { castracoes: number; cirurgias: number }>;
    bairrosDistintos: number;
    tutoresUnicos: number;
    ultimos: Array<{
      rota: "castracoes" | "cirurgias";
      id: number;
      tipo: string;
      animal: string;
      tutor: string;
      bairro: string;
      procedimento: string;
      data: string;
    }>;
  };
  hipossuficiencia: {
    motivos: ItemRanking[];
    porTipoDocumento: ItemRanking[];
    comAnexos: number;
  };
  eutanasia: { porSexo: ItemRanking[]; porCidade: ItemRanking[]; porBairro: ItemRanking[] };
}

/**
 * Uma cor fixa por modulo em todo o painel (valores claro e escuro em tema.css). Conjunto e ordem passam no
 * validador de paleta (dataviz): daltonismo entre vizinhas, croma e claridade.
 * Castracao indigo e cirurgia vinho; eutanasia ambar para nao encostar no indigo.
 * `subirEBom` decide a cor da variacao em relacao ao periodo anterior.
 */
export const MODULOS: Array<{
  chave: ChaveModulo;
  rotulo: string;
  curto: string;
  cor: string;
  rota: string;
  icone: string;
  subirEBom?: boolean;
}> = [
  { chave: "animais", rotulo: "Animais cadastrados", curto: "Animais", cor: "var(--mod-animais)", rota: "/animais/cadastrados", icone: "bi-clipboard2-heart" },
  { chave: "supatas", rotulo: "Resgates SUPATAS", curto: "SUPATAS", cor: "var(--mod-supatas)", rota: "/supatas/registros", icone: "bi-truck" },
  { chave: "adocoes", rotulo: "Adoções", curto: "Adoções", cor: "var(--mod-adocoes)", rota: "/adocoes/registradas", icone: "bi-house-heart", subirEBom: true },
  { chave: "castracoes", rotulo: "Castrações", curto: "Castrações", cor: "var(--mod-castracoes)", rota: "/castracoes/registros", icone: "bi-scissors", subirEBom: true },
  { chave: "cirurgias", rotulo: "Cirurgias", curto: "Cirurgias", cor: "var(--mod-cirurgias)", rota: "/cirurgias/registros", icone: "bi-bandaid" },
  { chave: "hipossuficiencia", rotulo: "Hipossuficiência", curto: "Hipossuf.", cor: "var(--mod-hipossuficiencia)", rota: "/hipossuficiencias/registros", icone: "bi-file-earmark-person" },
  { chave: "eutanasia", rotulo: "Eutanásias", curto: "Eutanásias", cor: "var(--mod-eutanasia)", rota: "/eutanasias/registros", icone: "bi-shield-plus" },
];

export const MODULO = Object.fromEntries(MODULOS.map((m) => [m.chave, m])) as Record<
  ChaveModulo,
  (typeof MODULOS)[number]
>;

/** Tres primeiras cores da paleta: validadas para todos os pares. */
export const ESPECIES: Array<{ chave: Especie; rotulo: string; plural: string; cor: string }> = [
  { chave: "cao", rotulo: "Cão", plural: "Cães", cor: "var(--esp-cao)" },
  { chave: "gato", rotulo: "Gato", plural: "Gatos", cor: "var(--esp-gato)" },
  { chave: "outro", rotulo: "Outro", plural: "Outros", cor: "var(--esp-outro)" },
];

export const TINTA = {
  cursor: "var(--t-cursor)",
  neutro: "var(--t-neutro-dado)",
  superficie: "var(--t-superficie)",
  primaria: "var(--t-tinta)",
  secundaria: "var(--t-suave)",
  grade: "var(--t-grade)",
  eixo: "var(--t-eixo)",
  sobeBem: "var(--t-sobe-bem)",
  desceMal: "var(--t-desce-mal)",
};

// ---------- formatos ----------

const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
const MESES_LONGOS = [
  "janeiro", "fevereiro", "março", "abril", "maio", "junho",
  "julho", "agosto", "setembro", "outubro", "novembro", "dezembro",
];

export function numero(valor: number) {
  return new Intl.NumberFormat("pt-BR").format(valor);
}

export function dataCurta(iso: string) {
  return `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;
}

export function dataLonga(iso: string) {
  return `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`;
}

/** Rotulo do eixo para um intervalo do grafico. */
export function rotuloBalde(inicio: string, grao: Granularidade) {
  if (grao === "dia" || grao === "semana") return dataCurta(inicio);
  if (grao === "mes") return `${MESES[Number(inicio.slice(5, 7)) - 1]}/${inicio.slice(2, 4)}`;
  return inicio.slice(0, 4);
}

/** Descricao completa do intervalo, para dicas e tabelas. */
export function descricaoBalde(inicio: string, fim: string, grao: Granularidade) {
  if (grao === "dia") return dataLonga(inicio);
  if (grao === "mes") return `${MESES_LONGOS[Number(inicio.slice(5, 7)) - 1]} de ${inicio.slice(0, 4)}`;
  if (grao === "ano" && inicio.slice(5) === "01-01" && fim.slice(5) === "12-31") return inicio.slice(0, 4);
  return `${dataCurta(inicio)} a ${dataLonga(fim)}`;
}

export const NOME_GRAO: Record<Granularidade, string> = {
  dia: "por dia",
  semana: "por semana",
  mes: "por mês",
  ano: "por ano",
};

// ---------- periodo ----------

export type Preset = "30d" | "90d" | "12m" | "mes" | "ano" | "tudo" | "datas";

export const PRESETS: Array<{ valor: Preset; rotulo: string }> = [
  { valor: "30d", rotulo: "30 dias" },
  { valor: "90d", rotulo: "90 dias" },
  { valor: "12m", rotulo: "12 meses" },
  { valor: "mes", rotulo: "Este mês" },
  { valor: "ano", rotulo: "Este ano" },
  { valor: "tudo", rotulo: "Tudo" },
];

export interface Filtro {
  preset: Preset;
  inicio: string;
  fim: string;
  especie: Especie | null;
}

function somarDias(iso: string, dias: number) {
  const [a, m, d] = iso.split("-").map(Number);
  const data = new Date(a, m - 1, d + dias);
  return `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, "0")}-${String(data.getDate()).padStart(2, "0")}`;
}

/** Datas de um atalho; "tudo" nao manda inicio (a API usa o primeiro registro). */
export function datasDoPreset(preset: Exclude<Preset, "datas">, hoje = hojeISO()) {
  const ano = hoje.slice(0, 4);
  switch (preset) {
    case "30d":
      return { inicio: somarDias(hoje, -29), fim: hoje };
    case "90d":
      return { inicio: somarDias(hoje, -89), fim: hoje };
    case "12m": {
      const mes = Number(ano) * 12 + Number(hoje.slice(5, 7)) - 1 - 11;
      const inicio = `${Math.floor(mes / 12)}-${String((mes % 12) + 1).padStart(2, "0")}-01`;
      return { inicio, fim: hoje };
    }
    case "mes":
      return { inicio: `${hoje.slice(0, 7)}-01`, fim: hoje };
    case "ano":
      return { inicio: `${ano}-01-01`, fim: hoje };
    case "tudo":
      return { inicio: "", fim: hoje };
  }
}

const CHAVE_STORAGE = "ardap_painel_filtro";

/** Ponto de partida do painel: ultimos 12 meses, todas as especies. */
export function filtroPadrao(): Filtro {
  return { preset: "12m", ...datasDoPreset("12m"), especie: null };
}

export function ehFiltroPadrao(filtro: Filtro) {
  return filtro.preset === "12m" && filtro.especie === null;
}

export function filtroInicial(): Filtro {
  try {
    const salvo = JSON.parse(localStorage.getItem(CHAVE_STORAGE) ?? "null") as Partial<Filtro> | null;
    const especie = salvo?.especie && ESPECIES.some((e) => e.chave === salvo.especie) ? salvo.especie : null;
    if (salvo?.preset && salvo.preset !== "datas" && PRESETS.some((p) => p.valor === salvo.preset)) {
      return { preset: salvo.preset, ...datasDoPreset(salvo.preset), especie };
    }
    return { ...filtroPadrao(), especie };
  } catch {
    return filtroPadrao();
  }
}

/** Guarda o atalho e a especie; datas livres nao ficam salvas. */
export function salvarFiltro(filtro: Filtro) {
  try {
    localStorage.setItem(
      CHAVE_STORAGE,
      JSON.stringify({ preset: filtro.preset === "datas" ? "12m" : filtro.preset, especie: filtro.especie }),
    );
  } catch {
    // armazenamento indisponivel: o filtro so nao e lembrado
  }
}

export function consultaDoFiltro(filtro: Filtro) {
  const params = new URLSearchParams({ fim: filtro.fim });
  if (filtro.inicio) params.set("inicio", filtro.inicio);
  if (filtro.especie) params.set("especie", filtro.especie);
  return params.toString();
}

export function descricaoPeriodo(painel: Painel, preset: Preset) {
  const { inicio, fim } = painel.filtro;
  if (preset === "tudo") return `Desde ${dataLonga(inicio)}`;
  return `${dataLonga(inicio)} a ${dataLonga(fim)}`;
}
