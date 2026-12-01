/**
 * Dados do relatorio de atividades: os mesmos do painel da tela inicial
 * (GET /relatorios/atividades devolve o painel sem dados pessoais).
 *
 * Daqui saem o documento em PDF e a planilha do Google Sheets, para os dois
 * mostrarem sempre os mesmos numeros.
 */
import {
  ESPECIES,
  MODULO,
  dataLonga,
  descricaoBalde,
  numero,
  type ChaveModulo,
  type Especie,
  type ItemRanking,
  type Painel,
} from "../painel/dados";

export type Relatorio = Omit<Painel, "procedimentos"> & {
  procedimentos: Omit<Painel["procedimentos"], "ultimos" | "tutoresUnicos">;
  emitidoPor: string;
};

/** Cores do tema claro (tema.css): o PDF e a planilha sao sempre claros. */
export const COR: Record<ChaveModulo, string> = {
  animais: "#257de0",
  supatas: "#f47230",
  adocoes: "#00b894",
  castracoes: "#4f46e5",
  cirurgias: "#9f1239",
  hipossuficiencia: "#008a17",
  eutanasia: "#f2a600",
};

export const COR_ESPECIE: Record<Especie, string> = {
  cao: "#257de0",
  gato: "#f47230",
  outro: "#00b894",
};

export const SEM_INFO_COR = "#c2c2c2";
export const OURO = "#FFD900";

export const ORDEM: ChaveModulo[] = [
  "animais", "supatas", "adocoes", "castracoes", "cirurgias", "hipossuficiencia", "eutanasia",
];

/** Hipossuficiencia fica de fora por padrao: e a parte mais sensivel. */
export const MODULOS_PADRAO: ChaveModulo[] = ORDEM.filter((m) => m !== "hipossuficiencia");

export const MODULOS_COM_ANIMAL = ORDEM.filter(
  (m): m is Exclude<ChaveModulo, "hipossuficiencia"> => m !== "hipossuficiencia",
);

const FRASES: Record<ChaveModulo, [string, string]> = {
  animais: ["animal cadastrado", "animais cadastrados"],
  supatas: ["resgate do SUPATAS", "resgates do SUPATAS"],
  adocoes: ["adoção", "adoções"],
  castracoes: ["castração", "castrações"],
  cirurgias: ["cirurgia", "cirurgias"],
  hipossuficiencia: ["declaração de hipossuficiência", "declarações de hipossuficiência"],
  eutanasia: ["eutanásia", "eutanásias"],
};

export function frase(chave: ChaveModulo, total: number) {
  return `${numero(total)} ${FRASES[chave][total === 1 ? 0 : 1]}`;
}

export function porcento(parte: number, total: number) {
  return total ? Math.round((parte / total) * 100) : 0;
}

/** "+12%", "−3%", "igual", "+4 (antes: 0)" ou, quando zerou, "antes: 7" (sem o feio −100%). */
export function variacao(atual: number, anterior: number | undefined): { texto: string; sentido: number; zerou?: boolean } | null {
  if (anterior === undefined) return null;
  const d = atual - anterior;
  if (d === 0) return { texto: "igual", sentido: 0 };
  if (atual === 0) return { texto: `antes: ${numero(anterior)}`, sentido: 0, zerou: true };
  if (anterior === 0) return { texto: `+${numero(d)} (antes: 0)`, sentido: 1 };
  const pct = Math.round((d / anterior) * 100);
  return { texto: `${pct > 0 ? "+" : "−"}${Math.abs(pct)}%`, sentido: Math.sign(d) };
}

/** Especies da legenda: "Outros" so aparece se houver registro antigo com ela. */
export function especiesDoRelatorio(r: Relatorio) {
  if (r.filtro.especie) return ESPECIES.filter((e) => e.chave === r.filtro.especie);
  const temOutro = Object.values(r.especiePorModulo).some((m) => m.outro > 0);
  return ESPECIES.filter((e) => e.chave !== "outro" || temOutro);
}

export function nomeEspecie(especie: Especie | null) {
  return ESPECIES.find((e) => e.chave === especie)?.plural ?? null;
}

// ---------------------------------------------------------------------------
// Destaques do periodo (texto gerado a partir dos numeros)

export type Parte = string | { forte: string };
export interface Destaque {
  icone: string;
  partes: Parte[];
}

export function textoDe(partes: Parte[]) {
  return partes.map((p) => (typeof p === "string" ? p : p.forte)).join("");
}

function listar(itens: string[]) {
  if (itens.length < 2) return itens.join("");
  return `${itens.slice(0, -1).join(", ")} e ${itens[itens.length - 1]}`;
}

export function destaques(r: Relatorio, modulos: ChaveModulo[], periodo: string): Destaque[] {
  const lista: Destaque[] = [];
  const ativos = modulos.filter((m) => r.totais[m] > 0);
  const total = modulos.reduce((s, m) => s + r.totais[m], 0);
  const anterior = r.totaisAnteriores ? modulos.reduce((s, m) => s + (r.totaisAnteriores?.[m] ?? 0), 0) : undefined;

  if (total === 0) {
    return [{ icone: "bi-info-circle", partes: ["Nenhuma atividade foi registrada neste período."] }];
  }

  const v = variacao(total, anterior);
  lista.push({
    icone: "bi-activity",
    partes: [
      `Em ${periodo}, a ARDAP registrou `,
      { forte: `${numero(total)} ${total === 1 ? "atividade" : "atividades"}` },
      v && v.sentido !== 0 ? `, ${v.texto} em relação ao período anterior (${numero(anterior ?? 0)}).` : ".",
    ],
  });

  if (ativos.length > 1) {
    lista.push({ icone: "bi-list-check", partes: ["Foram ", { forte: listar(ativos.map((m) => frase(m, r.totais[m]))) }, "."] });
  }

  if (modulos.includes("animais") && modulos.includes("adocoes") && r.totais.animais + r.totais.adocoes > 0) {
    const saldo = r.totais.animais - r.totais.adocoes;
    lista.push({
      icone: "bi-arrow-left-right",
      partes: [
        "Entraram ", { forte: numero(r.totais.animais) }, " e saíram por adoção ", { forte: numero(r.totais.adocoes) },
        saldo === 0
          ? ": as adoções acompanharam as entradas."
          : saldo > 0
            ? `: o abrigo recebeu ${numero(saldo)} a mais do que encaminhou.`
            : `: ${numero(-saldo)} adoções a mais do que entradas.`,
      ],
    });
  }

  // maior crescimento entre os modulos com base de comparacao
  if (r.totaisAnteriores) {
    const crescimentos = modulos
      .map((m) => ({ m, atual: r.totais[m], antes: r.totaisAnteriores?.[m] ?? 0 }))
      .filter((x) => x.antes >= 3 && x.atual > x.antes)
      .map((x) => ({ ...x, pct: Math.round(((x.atual - x.antes) / x.antes) * 100) }))
      .sort((a, b) => b.pct - a.pct);
    if (crescimentos[0]) {
      const c = crescimentos[0];
      lista.push({
        icone: "bi-graph-up-arrow",
        partes: ["Maior crescimento: ", { forte: MODULO[c.m].rotulo }, `, de ${numero(c.antes)} para ${numero(c.atual)} (+${c.pct}%).`],
      });
    }
  }

  const pico = r.serie
    .map((p) => ({ p, total: modulos.reduce((s, m) => s + p[m], 0) }))
    .reduce<{ p: Relatorio["serie"][number]; total: number } | null>((maior, x) => (x.total > (maior?.total ?? 0) ? x : maior), null);
  if (pico && r.serie.length > 1) {
    lista.push({
      icone: "bi-lightning-charge",
      partes: ["O pico de movimento foi em ", { forte: descricaoBalde(pico.p.inicio, pico.p.fim, r.filtro.granularidade) }, `, com ${numero(pico.total)} registros.`],
    });
  }

  if (modulos.includes("animais") && r.abrigo.total > 0) {
    lista.push({
      icone: "bi-house-heart",
      partes: [
        "Hoje há ", { forte: `${numero(r.abrigo.total)} ${r.abrigo.total === 1 ? "animal" : "animais"} no abrigo` },
        `: ${porcento(r.abrigo.castrados, r.abrigo.total)}% castrados e ${porcento(r.abrigo.vacinados, r.abrigo.total)}% vacinados.`,
      ],
    });
  }

  const bairro = r.procedimentos.porBairro.find((b) => !["Outros locais", "Não informado"].includes(b.rotulo));
  if ((modulos.includes("castracoes") || modulos.includes("cirurgias")) && bairro) {
    lista.push({
      icone: "bi-geo-alt",
      partes: ["O bairro com mais castrações e cirurgias foi ", { forte: bairro.rotulo }, ` (${numero(bairro.total)}).`],
    });
  }

  return lista;
}

// ---------------------------------------------------------------------------
// Tabelas da planilha (uma aba por assunto)

export type Celula = string | number | { pct: number };

export interface Bloco {
  titulo: string;
  colunas: string[];
  linhas: Celula[][];
}

export interface GraficoAba {
  tipo: "COLUMN" | "LINE" | "BAR";
  titulo: string;
  /** indice do bloco da aba e colunas (a partir de 1) que viram series */
  bloco: number;
  series: Array<{ coluna: number; cor: string }>;
  empilhado?: boolean;
}

export interface Aba {
  nome: string;
  cor: string;
  blocos: Bloco[];
  graficos?: GraficoAba[];
}

function ranking(titulo: string, itens: ItemRanking[]): Bloco {
  const total = itens.reduce((s, i) => s + i.total, 0);
  return {
    titulo,
    colunas: [titulo, "Total", "%"],
    linhas: itens.map((i) => [i.rotulo, i.total, { pct: total ? i.total / total : 0 }]),
  };
}

export function abas(r: Relatorio, modulos: ChaveModulo[], periodo: string): Aba[] {
  const grao = r.filtro.granularidade;
  const especie = nomeEspecie(r.filtro.especie);
  const lista: Aba[] = [];

  lista.push({
    nome: "Resumo",
    cor: OURO,
    blocos: [
      {
        titulo: "ARDAP · Relatório de atividades",
        colunas: ["Informação", "Valor"],
        linhas: [
          ["Período", periodo],
          ["Espécie", especie ?? "Todas"],
          ...(r.anterior ? [["Comparado com", `${dataLonga(r.anterior.inicio)} a ${dataLonga(r.anterior.fim)}`]] : []),
          ["Emitido por", r.emitidoPor],
          ["Emitido em", new Date(r.geradoEm).toLocaleString("pt-BR")],
        ],
      },
      {
        titulo: "Números do período",
        colunas: ["Atividade", "No período", "Período anterior", "Diferença", "Variação"],
        linhas: modulos.map((m) => {
          const antes = r.totaisAnteriores?.[m] ?? 0;
          return [MODULO[m].rotulo, r.totais[m], antes, r.totais[m] - antes, { pct: antes ? (r.totais[m] - antes) / antes : 0 }];
        }),
      },
      ...(modulos.includes("animais")
        ? [{
            titulo: "Situação do abrigo hoje",
            colunas: ["Indicador", "Animais", "% do abrigo"],
            linhas: (
              [
                ["No abrigo", r.abrigo.total],
                ["Castrados", r.abrigo.castrados],
                ["Vacinados", r.abrigo.vacinados],
                ["Vermifugados", r.abrigo.vermifugados],
                ["Precisam de medicação", r.abrigo.medicacao],
              ] as Array<[string, number]>
            ).map(([rotulo, valor]) => [rotulo, valor, { pct: r.abrigo.total ? valor / r.abrigo.total : 0 }]),
          }]
        : []),
      {
        titulo: "Destaques",
        colunas: ["Destaque"],
        linhas: destaques(r, modulos, periodo).map((d) => [textoDe(d.partes)]),
      },
    ],
  });

  const comEntradaSaida = modulos.includes("animais") || modulos.includes("adocoes");
  lista.push({
    nome: "Evolução",
    cor: COR.animais,
    blocos: [
      ...(comEntradaSaida
        ? [{
            titulo: "Entradas e saídas",
            colunas: ["Período", "Entradas", "Adoções", "Saldo"],
            linhas: r.serie.map((p) => [descricaoBalde(p.inicio, p.fim, grao), p.animais, p.adocoes, p.animais - p.adocoes]),
          }]
        : []),
      {
        titulo: "Movimentação por módulo",
        colunas: ["Período", ...modulos.map((m) => MODULO[m].curto)],
        linhas: r.serie.map((p) => [descricaoBalde(p.inicio, p.fim, grao), ...modulos.map((m) => p[m])]),
      },
    ],
    graficos: [
      ...(comEntradaSaida
        ? [{
            tipo: "COLUMN" as const,
            titulo: "Entradas e saídas de animais",
            bloco: 0,
            series: [{ coluna: 1, cor: COR.animais }, { coluna: 2, cor: COR.adocoes }],
          }]
        : []),
      {
        tipo: "LINE" as const,
        titulo: "Movimentação por módulo",
        bloco: comEntradaSaida ? 1 : 0,
        series: modulos.map((m, i) => ({ coluna: i + 1, cor: COR[m] })),
      },
    ],
  });

  const comAnimal = MODULOS_COM_ANIMAL.filter((m) => modulos.includes(m));
  if (comAnimal.length) {
    const especies = especiesDoRelatorio(r);
    lista.push({
      nome: "Espécies",
      cor: COR_ESPECIE.gato,
      blocos: [{
        titulo: "Espécies atendidas",
        colunas: ["Módulo", ...especies.map((e) => e.plural), "Sem informação"],
        linhas: comAnimal.map((m) => [
          MODULO[m].rotulo,
          ...especies.map((e) => r.especiePorModulo[m][e.chave]),
          r.especiePorModulo[m].naoInformado,
        ]),
      }],
      graficos: [{
        tipo: "BAR",
        titulo: "Espécies atendidas por módulo",
        bloco: 0,
        empilhado: true,
        series: [...especies.map((e, i) => ({ coluna: i + 1, cor: COR_ESPECIE[e.chave] })), { coluna: especies.length + 1, cor: SEM_INFO_COR }],
      }],
    });
  }

  if (modulos.includes("animais")) {
    lista.push({
      nome: "Animais",
      cor: COR.animais,
      blocos: [
        ranking("Sexo", r.animais.porSexo),
        ranking("Porte", r.animais.porPorte),
        ranking("Temperamento", r.animais.porTemperamento),
      ],
    });
  }
  if (modulos.includes("supatas")) {
    lista.push({
      nome: "SUPATAS",
      cor: COR.supatas,
      blocos: [ranking("Situação do animal", r.supatas.porSituacao), ranking("Sexo", r.supatas.porSexo)],
    });
  }
  if (modulos.includes("adocoes")) {
    lista.push({
      nome: "Adoções",
      cor: COR.adocoes,
      blocos: [ranking("Cidade", r.adocoes.porCidade), ranking("Sexo do animal", r.adocoes.porSexo)],
    });
  }
  const castracoes = modulos.includes("castracoes");
  const cirurgias = modulos.includes("cirurgias");
  if (castracoes || cirurgias) {
    const procedimentos = r.procedimentos.porProcedimento.filter(
      (p) => (castracoes && p.tipo === "Castração") || (cirurgias && p.tipo === "Cirurgia"),
    );
    lista.push({
      nome: "Procedimentos",
      cor: COR.castracoes,
      blocos: [
        {
          titulo: "Procedimentos realizados",
          colunas: ["Procedimento", "Tipo", "Total"],
          linhas: procedimentos.map((p) => [p.rotulo, p.tipo, p.total]),
        },
        {
          titulo: "Bairros atendidos",
          colunas: ["Bairro", ...(castracoes ? ["Castrações"] : []), ...(cirurgias ? ["Cirurgias"] : []), "Total"],
          linhas: r.procedimentos.porBairro.map((b) => [
            b.rotulo,
            ...(castracoes ? [b.castracoes] : []),
            ...(cirurgias ? [b.cirurgias] : []),
            (castracoes ? b.castracoes : 0) + (cirurgias ? b.cirurgias : 0),
          ]),
        },
      ],
    });
  }
  if (modulos.includes("hipossuficiencia")) {
    lista.push({
      nome: "Hipossuficiência",
      cor: COR.hipossuficiencia,
      blocos: [
        ranking("Motivo declarado", r.hipossuficiencia.motivos),
        ranking("Documento do representante", r.hipossuficiencia.porTipoDocumento),
      ],
    });
  }
  if (modulos.includes("eutanasia")) {
    lista.push({
      nome: "Eutanásias",
      cor: COR.eutanasia,
      blocos: [
        ranking("Cidade", r.eutanasia.porCidade),
        ranking("Bairro", r.eutanasia.porBairro),
        ranking("Sexo", r.eutanasia.porSexo),
      ],
    });
  }
  return lista;
}
