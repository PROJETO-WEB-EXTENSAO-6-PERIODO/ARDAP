import { isAxiosError } from "axios";
import { api } from "./api";

export type Faixa = "baixa" | "media" | "alta";

export interface Fator {
  fator: string;
  impacto: number;
  /** diferenca na chance real (0 a 1) */
  impacto_chance: number;
}

export interface Previsao {
  /** pontuacao do modelo (0 a 1); nao e a chance real */
  probabilidade: number;
  /** chance real estimada de adocao em 30 dias (0 a 1) */
  chance: number;
  chance_media: number | null;
  faixa: Faixa;
  previsao_adotado: boolean;
  threshold: number;
  janela_dias: number;
  fatores: Fator[];
}

export interface PrevisaoAnimal extends Previsao {
  animal_id: number;
  dias_no_abrigo: number;
}

export interface ItemPrioridade {
  animal_id: number;
  nome: string | null;
  especie: string;
  raca: string | null;
  sexo: string;
  idade_estimada: number | null;
  tem_foto: boolean;
  foto_mini_url: string | null;
  dias_no_abrigo: number;
  probabilidade: number;
  chance: number;
  faixa: Faixa;
  atencao: boolean;
}

interface MetricasResumo {
  f1: number;
  f1_macro: number;
  roc_auc: number;
  pr_auc: number;
  precisao: number;
  recall: number;
  acuracia: number;
}

export interface ResumoModelo {
  algoritmo: string;
  threshold: number;
  janela_dias: number;
  faixas: { baixa: number; alta: number };
  base: {
    linhas: number;
    positivos: number;
    taxa_positivos: number;
    periodo: string;
    divisao: string;
  } | null;
  validacao: Record<string, MetricasResumo>;
  teste: MetricasResumo | null;
  matriz_confusao: number[][] | null;
  importancia: { feature: string; valor: number }[];
  taxa_real_por_faixa: Record<
    Faixa,
    { animais: number; participacao: number; taxa_real: number; prob_media: number }
  > | null;
}

export const FAIXAS: Record<
  Faixa,
  { titulo: string; classe: string; barra: string; dica: string; cor: string; icone: string; acao: string }
> = {
  baixa: {
    titulo: "Chance baixa",
    classe: "bg-red-100 text-red-800",
    barra: "bg-red-500",
    dica: "Precisa de mais divulgação",
    cor: "#dc2626",
    icone: "bi-megaphone-fill",
    acao: "Priorize este animal: feiras de adoção, fotos novas e postagens nas redes sociais fazem diferença.",
  },
  media: {
    titulo: "Chance média",
    classe: "bg-amber-100 text-amber-800",
    barra: "bg-amber-500",
    dica: "Vale incluir na divulgação",
    cor: "#d97706",
    icone: "bi-share-fill",
    acao: "Inclua na divulgação de rotina. Uma boa foto e uma descrição carinhosa podem aumentar a chance.",
  },
  alta: {
    titulo: "Chance alta",
    classe: "bg-green-100 text-green-800",
    barra: "bg-green-600",
    dica: "Perfil procurado por adotantes",
    cor: "#16a34a",
    icone: "bi-heart-fill",
    acao: "Perfil muito procurado. Use nas campanhas para atrair adotantes, que acabam conhecendo os outros animais também.",
  },
};

/** "32%" a partir de 0,32. */
export function chancePct(valor: number) {
  return `${Math.round(valor * 100)}%`;
}

/** Quantos em cada 10 animais com o mesmo perfil costumam ser adotados. */
export function deCada10(valor: number) {
  return Math.max(0, Math.min(10, Math.round(valor * 10)));
}

/** Forca de um fator em palavras (diferenca na chance real). */
export function forca(impactoChance: number) {
  const pontos = Math.abs(impactoChance) * 100;
  if (pontos < 4) return "um pouco";
  if (pontos < 10) return "bastante";
  return "muito";
}

export const FATORES: Record<string, string> = {
  idade: "Idade estimada",
  castracao: "Castração",
  origem: "Origem (rua, tutor ou abandono)",
  saude: "Condição de saúde na entrada",
  raca: "Raça",
  cor: "Cor da pelagem",
};

export const ICONES_FATOR: Record<string, string> = {
  idade: "bi-hourglass-split",
  castracao: "bi-scissors",
  origem: "bi-signpost-split",
  saude: "bi-heart-pulse",
  raca: "bi-award",
  cor: "bi-palette",
};

export const FEATURES: Record<string, string> = {
  idade_dias: "Idade",
  tipo_entrada: "Origem",
  sexo: "Sexo",
  raca_principal: "Raça",
  condicao_entrada: "Condição de saúde",
  especie: "Espécie",
  esterilizado: "Castração",
  cor_principal: "Cor",
  mes_entrada: "Mês de entrada",
  misto: "Sem raça definida",
  idade_ausente: "Idade não informada",
};

export function porcentagem(valor: number, casas = 0) {
  return `${(valor * 100).toLocaleString("pt-BR", {
    minimumFractionDigits: casas,
    maximumFractionDigits: casas,
  })}%`;
}

export function decimal(valor: number, casas = 2) {
  return valor.toLocaleString("pt-BR", {
    minimumFractionDigits: casas,
    maximumFractionDigits: casas,
  });
}

export function impacto(valor: number) {
  const pp = Math.round(valor * 100);
  return `${pp > 0 ? "+" : ""}${pp} p.p.`;
}

export function mensagemErro(e: unknown, padrao: string) {
  if (isAxiosError(e)) {
    if (!e.response) return "Não foi possível conectar ao servidor.";
    const detalhe = e.response.data?.detail;
    if (typeof detalhe === "string") return detalhe;
    if (e.response.status === 422) return "Confira os campos preenchidos.";
  }
  return padrao;
}

let resumo: Promise<ResumoModelo> | null = null;
export function carregarResumo() {
  resumo ??= api.get<ResumoModelo>("/ia/modelo").then(({ data }) => data);
  resumo.catch(() => {
    resumo = null;
  });
  return resumo;
}
