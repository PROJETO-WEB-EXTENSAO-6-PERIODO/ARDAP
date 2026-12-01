import { Link } from "react-router-dom";
import { Line, LineChart, ResponsiveContainer } from "recharts";
import {
  ESPECIES,
  MODULOS,
  dataLonga,
  descricaoPeriodo,
  numero,
  type ChaveModulo,
  type Painel,
  type Preset,
} from "./dados";

export function Variacao({
  atual,
  anterior,
  subirEBom,
  claro = false,
}: {
  atual: number;
  anterior: number | undefined;
  subirEBom?: boolean;
  claro?: boolean;
}) {
  if (anterior === undefined) return null;
  const diferenca = atual - anterior;
  let texto: string;
  let icone = "bi-dash";
  if (diferenca === 0) texto = "igual ao anterior";
  else if (atual === 0) texto = claro ? "nenhum" : `nenhum (antes: ${numero(anterior)})`;
  else if (anterior === 0) {
    texto = `+${numero(diferenca)} (antes: 0)`;
    icone = "bi-arrow-up-right";
  } else {
    const pct = Math.round((diferenca / anterior) * 100);
    texto = `${pct > 0 ? "+" : ""}${pct}%`;
    icone = diferenca > 0 ? "bi-arrow-up-right" : "bi-arrow-down-right";
  }
  // a cor so aparece quando subir/descer tem um sentido claro (ex.: adocoes)
  let cor = claro ? "text-white/60" : "text-suave";
  if (subirEBom && diferenca !== 0 && atual !== 0 && !claro) {
    cor = diferenca > 0 ? "text-[var(--t-sobe-bem)]" : "text-[var(--t-desce-mal)]";
  }
  return (
    <span className={`inline-flex items-center gap-0.5 text-[11px] font-semibold ${cor}`}>
      <i className={`bi ${icone}`} aria-hidden="true"></i>
      {texto}
    </span>
  );
}

function Tendencia({ dados, chave, cor }: { dados: Painel["serie"]; chave: ChaveModulo; cor: string }) {
  if (dados.length < 2) return <div className="h-9" />;
  return (
    <div className="h-9" aria-hidden="true">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={dados} margin={{ top: 4, right: 4, bottom: 4, left: 4 }}>
          <Line
            type="linear"
            dataKey={chave}
            stroke={cor}
            strokeWidth={2}
            dot={false}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export function Destaques({ painel, preset }: { painel: Painel; preset: Preset }) {
  const total = MODULOS.reduce((s, m) => s + painel.totais[m.chave], 0);
  const totalAnterior = painel.totaisAnteriores
    ? MODULOS.reduce((s, m) => s + (painel.totaisAnteriores?.[m.chave] ?? 0), 0)
    : undefined;
  const especie = ESPECIES.find((e) => e.chave === painel.filtro.especie);
  const cartoes = MODULOS.filter((m) => m.chave !== "hipossuficiencia");

  return (
    <section className="flex flex-col gap-4">
      <div className="relative overflow-hidden rounded-3xl bg-superficie-alta p-6 shadow-xl dark:border dark:border-borda md:p-7">
        <div className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full bg-[#FFD900]/10 blur-3xl"></div>
        <div className="relative flex flex-wrap items-end justify-between gap-6">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFD900] px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-sobre-ouro">
              <i className="bi bi-graph-up-arrow"></i>
              Painel ARDAP
            </span>
            <p className="mt-4 text-[13px] text-gray-400">
              Registros no período{especie ? ` · só ${especie.plural.toLowerCase()}` : ""}
            </p>
            <p className="mt-1 text-6xl font-bold leading-none tracking-tight text-white">{numero(total)}</p>
            <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-gray-400">
              <span className="inline-flex items-center gap-1.5">
                <i className="bi bi-calendar3"></i>
                {descricaoPeriodo(painel, preset)}
              </span>
              {painel.anterior && totalAnterior !== undefined && (
                <span className="inline-flex items-center gap-1.5">
                  <Variacao atual={total} anterior={totalAnterior} claro />
                  <span>
                    vs {dataLonga(painel.anterior.inicio)} a {dataLonga(painel.anterior.fim)} ({numero(totalAnterior)})
                  </span>
                </span>
              )}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-x-8 gap-y-3 sm:grid-cols-3">
            <Resumo valor={painel.abrigo.total} rotulo="Animais no abrigo hoje" />
            <Resumo
              valor={painel.totais.adocoes}
              rotulo="Adoções no período"
            />
            <Resumo
              valor={painel.totais.castracoes + painel.totais.cirurgias}
              rotulo="Procedimentos no período"
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {cartoes.map((m) => (
          <Link
            key={m.chave}
            to={m.rota}
            title={`Abrir a lista de ${m.rotulo.toLowerCase()}`}
            className="group flex flex-col gap-1 rounded-2xl border border-borda-leve bg-superficie p-4 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-tinta"
          >
            <span className="flex items-center justify-between gap-2 text-xs font-medium text-suave">
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: m.cor }}></span>
                {m.rotulo}
              </span>
              <i className="bi bi-arrow-up-right text-gray-300 transition-colors group-hover:text-tinta"></i>
            </span>
            <span className="text-3xl font-bold leading-tight text-tinta">
              {numero(painel.totais[m.chave])}
            </span>
            <Variacao
              atual={painel.totais[m.chave]}
              anterior={painel.totaisAnteriores?.[m.chave]}
              subirEBom={m.subirEBom}
            />
            <Tendencia dados={painel.serie} chave={m.chave} cor={m.cor} />
          </Link>
        ))}
      </div>
    </section>
  );
}

function Resumo({ valor, rotulo }: { valor: number; rotulo: string }) {
  return (
    <div>
      <p className="text-2xl font-bold" style={{ color: "#FFD900" }}>
        {numero(valor)}
      </p>
      <p className="text-[11px] text-gray-400">{rotulo}</p>
    </div>
  );
}

