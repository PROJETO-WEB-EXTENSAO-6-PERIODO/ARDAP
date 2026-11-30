import { useMemo, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Cartao, Dica, Legenda, Vazio } from "./Cartao";
import {
  ESPECIES,
  MODULO,
  NOME_GRAO,
  TINTA,
  dataLonga,
  descricaoBalde,
  numero,
  rotuloBalde,
  type Painel,
} from "./dados";
import { Variacao } from "./Destaques";
import { Ranking } from "./Listas";

const TIPOS = [
  { chave: "castracoes", rotulo: "Castração", plural: "Castrações", cor: MODULO.castracoes.cor, tinta: "#ffffff" },
  { chave: "cirurgias", rotulo: "Cirurgia", plural: "Cirurgias", cor: MODULO.cirurgias.cor, tinta: "#ffffff" },
] as const;

const EIXO = { fontSize: 11, fill: TINTA.secundaria };

/** Fundo suave na cor do tipo; funciona com cor em variavel CSS. */
function tom(cor: string, porcento: number) {
  return `color-mix(in srgb, ${cor} ${porcento}%, transparent)`;
}

function Bloco({ titulo, subtitulo, children }: { titulo: string; subtitulo?: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-3 rounded-xl border border-borda-leve bg-[#FBFBF9] p-4">
      <div>
        <p className="text-[13px] font-bold text-tinta">{titulo}</p>
        {subtitulo && <p className="mt-0.5 text-[11px] text-suave">{subtitulo}</p>}
      </div>
      {children}
    </div>
  );
}

function Indicador({
  rotulo,
  valor,
  cor,
  icone,
  variacao,
}: {
  rotulo: string;
  valor: number;
  cor?: string;
  icone: string;
  variacao?: ReactNode;
}) {
  return (
    <div className="flex items-start gap-3 rounded-xl border border-borda-leve bg-superficie p-3.5 shadow-sm">
      <span
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[17px]"
        style={{ backgroundColor: cor ? tom(cor, 15) : "var(--color-gray-100)", color: cor ? TINTA.primaria : TINTA.secundaria }}
      >
        <i className={`bi ${icone}`}></i>
      </span>
      <div className="min-w-0">
        <p className="text-2xl font-bold leading-none text-tinta">{numero(valor)}</p>
        <p className="mt-1 text-[11px] text-suave">{rotulo}</p>
        {variacao && <div className="mt-1">{variacao}</div>}
      </div>
    </div>
  );
}

/** Barra alta dividida em partes, com a porcentagem impressa quando cabe. */
function Divisao({ castracoes, cirurgias }: { castracoes: number; cirurgias: number }) {
  const total = castracoes + cirurgias;
  if (total === 0) return null;
  const partes = TIPOS.map((t) => {
    const valor = t.chave === "castracoes" ? castracoes : cirurgias;
    return { ...t, valor, pct: Math.round((valor / total) * 100) };
  }).filter((p) => p.valor > 0);

  return (
    <div className="flex flex-col gap-2">
      <div
        className="flex h-7 w-full gap-0.5"
        role="img"
        aria-label={partes.map((p) => `${p.plural}: ${p.valor} (${p.pct}%)`).join(", ")}
      >
        {partes.map((p) => (
          <div
            key={p.chave}
            className="flex h-full items-center rounded px-2.5 text-xs font-bold transition-[width] duration-700"
            style={{ width: `${(p.valor / total) * 100}%`, backgroundColor: p.cor, color: p.tinta }}
            title={`${p.plural}: ${numero(p.valor)} (${p.pct}%)`}
          >
            {p.pct >= 12 ? `${p.pct}%` : ""}
          </div>
        ))}
      </div>
      <Legenda itens={TIPOS.map((t) => ({ chave: t.chave, rotulo: t.plural, cor: t.cor }))} />
    </div>
  );
}

function Ritmo({ painel, onAproximar }: { painel: Painel; onAproximar: (inicio: string, fim: string) => void }) {
  const grao = painel.filtro.granularidade;
  const dados = useMemo(
    () => painel.serie.map((p) => ({ ...p, rotulo: rotuloBalde(p.inicio, grao) })),
    [painel.serie, grao],
  );
  const podeAproximar = grao !== "dia";
  if (painel.totais.castracoes + painel.totais.cirurgias === 0) return <Vazio />;

  return (
    <div className="h-56">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={dados} barGap={2} barCategoryGap="24%" margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke={TINTA.grade} />
          <XAxis
            dataKey="rotulo"
            tick={EIXO}
            tickLine={false}
            axisLine={{ stroke: TINTA.eixo }}
            interval="preserveStartEnd"
            minTickGap={8}
          />
          <YAxis allowDecimals={false} tick={EIXO} tickLine={false} axisLine={false} width={28} />
          <Tooltip
            cursor={{ fill: TINTA.cursor }}
            content={({ active, payload }) => {
              const p = payload?.[0]?.payload as (typeof dados)[number] | undefined;
              if (!active || !p) return null;
              return (
                <Dica
                  titulo={descricaoBalde(p.inicio, p.fim, grao)}
                  itens={TIPOS.map((t) => ({ rotulo: t.plural.toLowerCase(), valor: numero(p[t.chave]), cor: t.cor }))}
                  rodape={podeAproximar ? "Clique para aproximar" : undefined}
                />
              );
            }}
          />
          {TIPOS.map((t) => (
            <Bar
              key={t.chave}
              dataKey={t.chave}
              name={t.plural}
              fill={t.cor}
              radius={[4, 4, 0, 0]}
              maxBarSize={20}
              cursor={podeAproximar ? "pointer" : undefined}
              onClick={(_, i) => {
                const p = dados[i];
                if (podeAproximar && p) onAproximar(p.inicio, p.fim);
              }}
            />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Uma barra por bairro, dividida na parte de castracoes e na de cirurgias. */
function Bairros({ itens }: { itens: Painel["procedimentos"]["porBairro"] }) {
  const maximo = Math.max(1, ...itens.map((i) => i.total));
  if (itens.length === 0) return <Vazio />;
  return (
    <ul className="flex flex-col gap-2">
      {itens.map((item) => {
        const secundario = item.rotulo === "Demais" || item.rotulo === "Não informado";
        return (
          <li
            key={item.rotulo}
            className="grid grid-cols-[minmax(0,8.5rem)_1fr_2.5rem] items-center gap-3 rounded-md px-1 py-0.5 hover:bg-superficie"
            title={`${item.rotulo}: ${item.castracoes} castrações e ${item.cirurgias} cirurgias`}
          >
            <span className={`truncate text-xs ${secundario ? "italic text-suave" : "text-media"}`}>
              {item.rotulo}
            </span>
            <span className="flex h-2.5 gap-0.5" style={{ width: `${(item.total / maximo) * 100}%` }}>
              {TIPOS.map((t) =>
                item[t.chave] > 0 ? (
                  <span
                    key={t.chave}
                    className="h-full first:rounded-l-[2px] last:rounded-r-[4px]"
                    style={{
                      flexGrow: item[t.chave],
                      backgroundColor: secundario ? TINTA.neutro : t.cor,
                      minWidth: 3,
                    }}
                  ></span>
                ) : null,
              )}
            </span>
            <span className="text-right text-xs font-bold tabular-nums text-tinta">{numero(item.total)}</span>
          </li>
        );
      })}
    </ul>
  );
}

/** Para cada tipo, uma barra fina dividida por especie e os numeros ao lado. */
function Especies({ painel }: { painel: Painel }) {
  const filtrada = painel.filtro.especie;
  const especies = filtrada ? ESPECIES.filter((e) => e.chave === filtrada) : ESPECIES;
  return (
    <div className="flex flex-col gap-4">
      {TIPOS.map((t) => {
        const dados = painel.especiePorModulo[t.chave];
        const total = especies.reduce((s, e) => s + dados[e.chave], 0);
        return (
          <div key={t.chave} className="flex flex-col gap-1.5">
            <div className="flex items-baseline justify-between text-xs">
              <span className="flex items-center gap-1.5 font-semibold text-tinta">
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: t.cor }}></span>
                {t.plural}
              </span>
              <span className="text-suave">{numero(total)} no período</span>
            </div>
            {total === 0 ? (
              <span className="h-2 rounded-full bg-[#EDEDEA]"></span>
            ) : (
              <span className="flex h-2 gap-0.5">
                {especies.map((e) =>
                  dados[e.chave] > 0 ? (
                    <span
                      key={e.chave}
                      className="h-full rounded-full"
                      style={{ flexGrow: dados[e.chave], backgroundColor: e.cor }}
                      title={`${e.plural}: ${dados[e.chave]}`}
                    ></span>
                  ) : null,
                )}
              </span>
            )}
            <span className="flex flex-wrap gap-x-3 text-[11px] text-suave">
              {especies.map((e) => (
                <span key={e.chave}>
                  <b className="font-semibold text-tinta">{numero(dados[e.chave])}</b>{" "}
                  {e.plural.toLowerCase()}
                </span>
              ))}
            </span>
          </div>
        );
      })}
      <Legenda itens={especies.map((e) => ({ chave: e.chave, rotulo: e.plural, cor: e.cor }))} />
    </div>
  );
}

function Tabela({ itens }: { itens: Painel["procedimentos"]["ultimos"] }) {
  if (itens.length === 0) return <Vazio />;
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-xs">
        <thead>
          <tr className="text-[11px] uppercase tracking-wide text-suave">
            <th className="pb-2 pr-3 font-semibold">Animal</th>
            <th className="px-3 pb-2 font-semibold">Tipo</th>
            <th className="hidden px-3 pb-2 font-semibold md:table-cell">Procedimento</th>
            <th className="hidden px-3 pb-2 font-semibold sm:table-cell">Tutor</th>
            <th className="hidden px-3 pb-2 font-semibold lg:table-cell">Bairro</th>
            <th className="pb-2 pl-3 text-right font-semibold">Data</th>
          </tr>
        </thead>
        <tbody>
          {itens.map((item) => {
            const tipo = TIPOS.find((t) => t.chave === item.rota) ?? TIPOS[0];
            return (
              <tr key={`${item.rota}-${item.id}`} className="group border-t border-gray-100">
                <td className="py-2 pr-3">
                  <Link
                    to={`/${item.rota}/${item.id}`}
                    className="flex items-center gap-2.5 font-semibold text-tinta"
                  >
                    <span
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] font-bold"
                      style={{ backgroundColor: tom(tipo.cor, 20) }}
                    >
                      {item.animal.slice(0, 1).toUpperCase()}
                    </span>
                    <span className="truncate underline-offset-2 group-hover:underline">{item.animal}</span>
                  </Link>
                </td>
                <td className="px-3 py-2">
                  <span
                    className="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-semibold text-tinta"
                    style={{ backgroundColor: tom(tipo.cor, 15) }}
                  >
                    <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: tipo.cor }}></span>
                    {tipo.rotulo}
                  </span>
                </td>
                <td className="hidden max-w-[200px] truncate px-3 py-2 text-media md:table-cell">{item.procedimento}</td>
                <td className="hidden max-w-[160px] truncate px-3 py-2 text-media sm:table-cell">{item.tutor}</td>
                <td className="hidden max-w-[140px] truncate px-3 py-2 text-media lg:table-cell">{item.bairro}</td>
                <td className="whitespace-nowrap py-2 pl-3 text-right tabular-nums text-suave">
                  {dataLonga(item.data)}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export function Procedimentos({
  painel,
  onAproximar,
}: {
  painel: Painel;
  onAproximar: (inicio: string, fim: string) => void;
}) {
  const { procedimentos, totais, totaisAnteriores } = painel;
  const grao = painel.filtro.granularidade;

  return (
    <Cartao
      titulo="Castrações e cirurgias"
      subtitulo={`${numero(totais.castracoes + totais.cirurgias)} procedimentos no período`}
      tabela={{
        colunas: ["Item", "Castrações", "Cirurgias", "Total"],
        linhas: [
          ...procedimentos.porBairro.map((b) => [`Bairro · ${b.rotulo}`, b.castracoes, b.cirurgias, b.total]),
          ...procedimentos.porProcedimento.map((p) => [
            `Procedimento · ${p.rotulo}`,
            p.tipo === "Castração" ? p.total : 0,
            p.tipo === "Cirurgia" ? p.total : 0,
            p.total,
          ]),
        ],
      }}
    >
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Indicador
          rotulo="Castrações"
          valor={totais.castracoes}
          cor={MODULO.castracoes.cor}
          icone="bi-scissors"
          variacao={<Variacao atual={totais.castracoes} anterior={totaisAnteriores?.castracoes} subirEBom />}
        />
        <Indicador
          rotulo="Cirurgias"
          valor={totais.cirurgias}
          cor={MODULO.cirurgias.cor}
          icone="bi-bandaid"
          variacao={<Variacao atual={totais.cirurgias} anterior={totaisAnteriores?.cirurgias} />}
        />
        <Indicador rotulo="Tutores atendidos" valor={procedimentos.tutoresUnicos} icone="bi-people" />
        <Indicador rotulo="Bairros atendidos" valor={procedimentos.bairrosDistintos} icone="bi-geo-alt" />
      </div>

      <Divisao castracoes={totais.castracoes} cirurgias={totais.cirurgias} />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
        <div className="lg:col-span-3">
          <Bloco
            titulo="Ritmo dos procedimentos"
            subtitulo={`Castrações e cirurgias ${NOME_GRAO[grao]}${grao !== "dia" ? " · clique numa coluna para aproximar" : ""}`}
          >
            <Ritmo painel={painel} onAproximar={onAproximar} />
          </Bloco>
        </div>
        <div className="lg:col-span-2">
          <Bloco titulo="Procedimentos mais feitos" subtitulo="A cor indica o tipo">
            <Ranking
              itens={procedimentos.porProcedimento}
              cor={MODULO.castracoes.cor}
              corDoItem={(item) =>
                (item as (typeof procedimentos.porProcedimento)[number]).tipo === "Cirurgia"
                  ? MODULO.cirurgias.cor
                  : MODULO.castracoes.cor
              }
            />
          </Bloco>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
        <div className="lg:col-span-3">
          <Bloco titulo="Bairros atendidos" subtitulo="Cada barra mostra a parte de castrações e a de cirurgias">
            <Bairros itens={procedimentos.porBairro} />
          </Bloco>
        </div>
        <div className="lg:col-span-2">
          <Bloco titulo="Espécies atendidas" subtitulo="Cães, gatos e outros em cada tipo">
            <Especies painel={painel} />
          </Bloco>
        </div>
      </div>

      <Bloco titulo="Últimos procedimentos do período" subtitulo="Clique no animal para abrir o registro">
        <Tabela itens={procedimentos.ultimos} />
      </Bloco>
    </Cartao>
  );
}
