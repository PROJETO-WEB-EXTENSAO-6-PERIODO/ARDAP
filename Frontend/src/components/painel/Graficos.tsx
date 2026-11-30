import { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Cartao, Dica, Legenda, Vazio } from "./Cartao";
import {
  ESPECIES,
  MODULO,
  MODULOS,
  NOME_GRAO,
  TINTA,
  descricaoBalde,
  numero,
  rotuloBalde,
  type ChaveModulo,
  type Especie,
  type Painel,
} from "./dados";

const EIXO = { fontSize: 11, fill: TINTA.secundaria };
const CURSOR_BARRA = { fill: "rgba(25,25,25,0.05)" };

function eixoY() {
  return (
    <YAxis
      allowDecimals={false}
      tick={EIXO}
      tickLine={false}
      axisLine={false}
      width={32}
    />
  );
}

// ---------------------------------------------------------------------------
// Entradas x saidas: colunas lado a lado (clusterizadas)

const ENTRADA_SAIDA = [
  { chave: "animais", rotulo: "Entradas (animais cadastrados)", cor: MODULO.animais.cor },
  { chave: "adocoes", rotulo: "Saídas por adoção", cor: MODULO.adocoes.cor },
] as const;

export function EntradasSaidas({
  painel,
  onAproximar,
}: {
  painel: Painel;
  onAproximar: (inicio: string, fim: string) => void;
}) {
  const grao = painel.filtro.granularidade;
  const dados = useMemo(
    () =>
      painel.serie.map((p) => ({
        ...p,
        rotulo: rotuloBalde(p.inicio, grao),
        saldo: p.animais - p.adocoes,
      })),
    [painel.serie, grao],
  );
  const entradas = painel.totais.animais;
  const saidas = painel.totais.adocoes;
  const podeAproximar = grao !== "dia";

  return (
    <Cartao
      titulo="Entradas e saídas de animais"
      subtitulo={
        <>
          {numero(entradas)} entraram e {numero(saidas)} foram adotados · {NOME_GRAO[grao]}
          {podeAproximar && " · clique numa coluna para ver só aquele período"}
        </>
      }
      tabela={{
        colunas: ["Período", "Entradas", "Adoções", "Saldo"],
        linhas: dados.map((d) => [descricaoBalde(d.inicio, d.fim, grao), d.animais, d.adocoes, d.saldo]),
      }}
    >
      <Legenda itens={ENTRADA_SAIDA.map((s) => ({ ...s }))} />
      {entradas + saidas === 0 ? (
        <Vazio />
      ) : (
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={dados} barGap={2} barCategoryGap="22%" margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid vertical={false} stroke={TINTA.grade} />
              <XAxis
                dataKey="rotulo"
                tick={EIXO}
                tickLine={false}
                axisLine={{ stroke: TINTA.eixo }}
                interval="preserveStartEnd"
                minTickGap={8}
              />
              {eixoY()}
              <Tooltip
                cursor={CURSOR_BARRA}
                content={({ active, payload }) => {
                  const p = payload?.[0]?.payload as (typeof dados)[number] | undefined;
                  if (!active || !p) return null;
                  return (
                    <Dica
                      titulo={descricaoBalde(p.inicio, p.fim, grao)}
                      itens={[
                        { rotulo: "entradas", valor: numero(p.animais), cor: MODULO.animais.cor },
                        { rotulo: "adoções", valor: numero(p.adocoes), cor: MODULO.adocoes.cor },
                      ]}
                      rodape={`Saldo: ${p.saldo > 0 ? "+" : ""}${numero(p.saldo)}${podeAproximar ? " · clique para aproximar" : ""}`}
                    />
                  );
                }}
              />
              {ENTRADA_SAIDA.map((s) => (
                <Bar
                  key={s.chave}
                  dataKey={s.chave}
                  name={s.rotulo}
                  fill={s.cor}
                  radius={[4, 4, 0, 0]}
                  maxBarSize={24}
                  cursor={podeAproximar ? "pointer" : undefined}
                  onClick={(_, indice) => {
                    const p = dados[indice];
                    if (podeAproximar && p) onAproximar(p.inicio, p.fim);
                  }}
                />
              ))}
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </Cartao>
  );
}

// ---------------------------------------------------------------------------
// Movimentacao: uma linha por modulo, a legenda liga e desliga

export function Movimentacao({ painel }: { painel: Painel }) {
  const grao = painel.filtro.granularidade;
  const [ocultas, setOcultas] = useState<Set<string>>(new Set());
  const dados = useMemo(
    () => painel.serie.map((p) => ({ ...p, rotulo: rotuloBalde(p.inicio, grao) })),
    [painel.serie, grao],
  );
  const visiveis = MODULOS.filter((m) => !ocultas.has(m.chave));
  const total = MODULOS.reduce((s, m) => s + painel.totais[m.chave], 0);

  function alternar(chave: string) {
    setOcultas((atual) => {
      const nova = new Set(atual);
      if (nova.has(chave)) nova.delete(chave);
      else nova.add(chave);
      return nova;
    });
  }

  return (
    <Cartao
      titulo="Movimentação por módulo"
      subtitulo={`Registros de cada módulo ${NOME_GRAO[grao]} · clique na legenda para esconder ou mostrar`}
      acoes={
        ocultas.size > 0 ? (
          <button
            type="button"
            onClick={() => setOcultas(new Set())}
            className="h-8 cursor-pointer rounded-lg px-2.5 text-xs font-medium text-[#666666] hover:bg-gray-50 hover:text-[#191919]"
          >
            Mostrar todos
          </button>
        ) : undefined
      }
      tabela={{
        colunas: ["Período", ...MODULOS.map((m) => m.curto)],
        linhas: dados.map((d) => [descricaoBalde(d.inicio, d.fim, grao), ...MODULOS.map((m) => d[m.chave])]),
      }}
    >
      <Legenda
        itens={MODULOS.map((m) => ({ chave: m.chave, rotulo: m.curto, cor: m.cor }))}
        ocultas={ocultas}
        onAlternar={alternar}
        forma="linha"
      />
      {total === 0 ? (
        <Vazio />
      ) : (
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={dados} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
              <CartesianGrid vertical={false} stroke={TINTA.grade} />
              <XAxis
                dataKey="rotulo"
                tick={EIXO}
                tickLine={false}
                axisLine={{ stroke: TINTA.eixo }}
                interval="preserveStartEnd"
                minTickGap={8}
              />
              {eixoY()}
              <Tooltip
                cursor={{ stroke: TINTA.eixo, strokeWidth: 1 }}
                content={({ active, payload }) => {
                  const p = payload?.[0]?.payload as (typeof dados)[number] | undefined;
                  if (!active || !p) return null;
                  return (
                    <Dica
                      titulo={descricaoBalde(p.inicio, p.fim, grao)}
                      itens={visiveis.map((m) => ({ rotulo: m.curto, valor: numero(p[m.chave]), cor: m.cor }))}
                    />
                  );
                }}
              />
              {visiveis.map((m) => (
                <Line
                  key={m.chave}
                  type="linear"
                  dataKey={m.chave}
                  name={m.curto}
                  stroke={m.cor}
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  dot={dados.length <= 14 ? { r: 3, fill: m.cor, strokeWidth: 0 } : false}
                  activeDot={{ r: 5, stroke: "#ffffff", strokeWidth: 2 }}
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </Cartao>
  );
}

// ---------------------------------------------------------------------------
// Especies por modulo: barras agrupadas; clicar numa especie filtra o painel

const MODULOS_COM_ANIMAL: Array<Exclude<ChaveModulo, "hipossuficiencia">> = [
  "animais", "supatas", "adocoes", "castracoes", "cirurgias", "eutanasia",
];

export function EspeciesPorModulo({
  painel,
  onEspecie,
}: {
  painel: Painel;
  onEspecie: (especie: Especie) => void;
}) {
  const dados = MODULOS_COM_ANIMAL.map((chave) => ({
    chave,
    rotulo: MODULO[chave].curto,
    ...painel.especiePorModulo[chave],
  }));
  const filtrada = painel.filtro.especie;
  const especies = filtrada ? ESPECIES.filter((e) => e.chave === filtrada) : ESPECIES;
  const total = dados.reduce((s, d) => s + d.cao + d.gato + d.outro, 0);

  return (
    <Cartao
      titulo="Espécies atendidas"
      subtitulo={
        filtrada
          ? "Mostrando só a espécie filtrada"
          : "Cães, gatos e outros em cada módulo · clique numa barra para filtrar o painel"
      }
      tabela={{
        colunas: ["Módulo", "Cães", "Gatos", "Outros", "Sem informação"],
        linhas: dados.map((d) => [d.rotulo, d.cao, d.gato, d.outro, d.naoInformado]),
      }}
    >
      <Legenda itens={especies.map((e) => ({ chave: e.chave, rotulo: e.plural, cor: e.cor }))} />
      {total === 0 ? (
        <Vazio />
      ) : (
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={dados}
              layout="vertical"
              barGap={2}
              barCategoryGap="20%"
              margin={{ top: 0, right: 16, left: 0, bottom: 0 }}
            >
              <CartesianGrid horizontal={false} stroke={TINTA.grade} />
              <XAxis type="number" allowDecimals={false} tick={EIXO} tickLine={false} axisLine={false} />
              <YAxis
                type="category"
                dataKey="rotulo"
                tick={{ ...EIXO, fill: TINTA.primaria }}
                tickLine={false}
                axisLine={{ stroke: TINTA.eixo }}
                width={84}
              />
              <Tooltip
                cursor={CURSOR_BARRA}
                content={({ active, payload }) => {
                  const p = payload?.[0]?.payload as (typeof dados)[number] | undefined;
                  if (!active || !p) return null;
                  return (
                    <Dica
                      titulo={MODULO[p.chave].rotulo}
                      itens={especies.map((e) => ({ rotulo: e.plural.toLowerCase(), valor: numero(p[e.chave]), cor: e.cor }))}
                      rodape={!filtrada ? "Clique numa barra para filtrar a espécie" : undefined}
                    />
                  );
                }}
              />
              {especies.map((e) => (
                <Bar
                  key={e.chave}
                  dataKey={e.chave}
                  name={e.plural}
                  fill={e.cor}
                  radius={[0, 4, 4, 0]}
                  maxBarSize={14}
                  cursor={filtrada ? undefined : "pointer"}
                  onClick={() => !filtrada && onEspecie(e.chave)}
                />
              ))}
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </Cartao>
  );
}
