import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { grupoEspecie, rotulo } from "../components/AnimalCard";
import { Aviso } from "../components/Avisos";
import { FotoAnimal } from "../components/FotoAnimal";
import { Header } from "../components/Header";
import { Selecao } from "../components/Selecao";
import { api } from "../services/api";
import {
  chancePct,
  deCada10,
  FAIXAS,
  mensagemErro,
  type Faixa,
  type ItemPrioridade,
} from "../services/ia";
import { formatarIdade } from "../services/idade";
import { lerCache } from "../services/cache";

const ORDENS = [
  { valor: "menor", rotulo: "Menor chance primeiro" },
  { valor: "tempo", rotulo: "Mais tempo no abrigo" },
  { valor: "maior", rotulo: "Maior chance primeiro" },
] as const;
type Ordem = (typeof ORDENS)[number]["valor"];

const ESPECIES = [
  { valor: "", rotulo: "Todas" },
  { valor: "cao", rotulo: "Cães" },
  { valor: "gato", rotulo: "Gatos" },
];

const EMOJI: Record<string, string> = { cao: "🐶", gato: "🐱", outro: "🐾" };

type Filtro = "" | Faixa | "atencao";

function Resumo({
  itens,
  filtro,
  onFiltro,
}: {
  itens: ItemPrioridade[];
  filtro: Filtro;
  onFiltro: (f: Filtro) => void;
}) {
  const contar = (f: Faixa) => itens.filter((i) => i.faixa === f).length;
  const cartoes: Array<{ chave: Filtro; titulo: string; valor: number; dica: string; cor: string; icone: string }> = [
    {
      chave: "atencao",
      titulo: "Pedem atenção",
      valor: itens.filter((i) => i.atencao).length,
      dica: "Chance baixa e há mais de 30 dias no abrigo",
      cor: "#b91c1c",
      icone: "bi-exclamation-triangle-fill",
    },
    ...(["baixa", "media", "alta"] as Faixa[]).map((f) => ({
      chave: f as Filtro,
      titulo: FAIXAS[f].titulo,
      valor: contar(f),
      dica: FAIXAS[f].dica,
      cor: FAIXAS[f].cor,
      icone: FAIXAS[f].icone,
    })),
  ];
  return (
    <ul className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {cartoes.map((c) => {
        const ativo = filtro === c.chave;
        return (
          <li key={c.titulo}>
            <button
              type="button"
              aria-pressed={ativo}
              onClick={() => onFiltro(ativo ? "" : c.chave)}
              className={`flex h-full w-full cursor-pointer flex-col gap-1 rounded-2xl border-2 bg-superficie p-4 text-left shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md ${
                ativo ? "" : "border-transparent"
              }`}
              style={ativo ? { borderColor: c.cor } : undefined}
            >
              <span className="flex items-center justify-between gap-2 text-xs font-semibold text-gray-500">
                {c.titulo}
                <span
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-sm text-white"
                  style={{ backgroundColor: c.cor }}
                >
                  <i aria-hidden="true" className={`bi ${c.icone}`}></i>
                </span>
              </span>
              <span className="text-3xl font-bold text-tinta">{c.valor}</span>
              <span className="text-xs text-gray-500">{c.dica}</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

function Linha({ item, posicao }: { item: ItemPrioridade; posicao: number }) {
  const faixa = FAIXAS[item.faixa];
  const grupo = grupoEspecie(item.especie);
  const nome = item.nome || "Animal sem nome";
  return (
    <li>
      <Link
        to={`/animais/${item.animal_id}`}
        className="grid grid-cols-[auto_1fr_auto] items-center gap-4 rounded-2xl border border-gray-100 bg-superficie p-4 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-2 focus-visible:outline-tinta md:grid-cols-[2rem_auto_1fr_minmax(15rem,20rem)]"
      >
        <span className="hidden text-center text-sm font-bold text-gray-400 md:block">{posicao}</span>
        <span
          aria-hidden="true"
          className="relative flex h-16 w-16 items-center justify-center overflow-hidden rounded-2xl bg-gray-100 text-3xl"
        >
          {item.tem_foto ? (
            <FotoAnimal src={item.foto_mini_url} alt="" className="h-full w-full object-cover" fallback={EMOJI[grupo]} />
          ) : (
            EMOJI[grupo]
          )}
        </span>
        <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-2 font-bold text-tinta">
            <span className="truncate">{nome}</span>
            {item.atencao && (
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-red-600 px-2 py-0.5 text-[11px] font-semibold text-white">
                <i aria-hidden="true" className="bi bi-exclamation-triangle-fill"></i>
                Atenção
              </span>
            )}
          </p>
          <p className="truncate text-sm text-gray-500">
            {[rotulo(item.especie), item.raca, rotulo(item.sexo), formatarIdade(item.idade_estimada)]
              .filter(Boolean)
              .join(" • ")}
          </p>
          <p className="mt-0.5 text-xs text-gray-500">
            <i aria-hidden="true" className="bi bi-calendar3 mr-1"></i>
            {item.dias_no_abrigo} {item.dias_no_abrigo === 1 ? "dia" : "dias"} no abrigo
          </p>
        </div>
        <div className="col-span-3 flex items-center gap-3 md:col-span-1">
          <span className="w-14 shrink-0 text-right text-2xl font-extrabold tabular-nums" style={{ color: faixa.cor }}>
            {chancePct(item.chance)}
          </span>
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <div className="h-2.5 overflow-hidden rounded-full bg-gray-100">
              <div
                className="h-full rounded-full"
                style={{ width: `${Math.max(3, item.chance * 100)}%`, backgroundColor: faixa.cor }}
              ></div>
            </div>
            <span className="text-xs text-gray-500">
              cerca de <strong className="text-tinta">{deCada10(item.chance)} em cada 10</strong>{" "}
              {deCada10(item.chance) === 1 ? "é adotado" : "são adotados"}
            </span>
          </div>
          <i aria-hidden="true" className="bi bi-chevron-right hidden text-gray-300 md:block"></i>
        </div>
      </Link>
    </li>
  );
}

export function PrioridadeDivulgacao() {
  const [itens, setItens] = useState<ItemPrioridade[] | null>(() => lerCache<ItemPrioridade[]>("/ia/prioridade") ?? null);
  const [erro, setErro] = useState("");
  const [ordem, setOrdem] = useState<Ordem>("menor");
  const [especie, setEspecie] = useState("");
  const [faixa, setFaixa] = useState<Filtro>("");

  const carregar = useCallback(async () => {
    setErro("");
    try {
      const { data } = await api.get<ItemPrioridade[]>("/ia/prioridade");
      setItens(data);
    } catch (e) {
      setErro(mensagemErro(e, "Não foi possível carregar a lista de prioridade."));
    }
  }, []);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  const visiveis = useMemo(() => {
    const lista = (itens ?? []).filter(
      (i) =>
        (!especie || grupoEspecie(i.especie) === especie) &&
        (!faixa || (faixa === "atencao" ? i.atencao : i.faixa === faixa)),
    );
    const comparar: Record<Ordem, (a: ItemPrioridade, b: ItemPrioridade) => number> = {
      menor: (a, b) => a.probabilidade - b.probabilidade || b.dias_no_abrigo - a.dias_no_abrigo,
      maior: (a, b) => b.probabilidade - a.probabilidade || a.dias_no_abrigo - b.dias_no_abrigo,
      tempo: (a, b) => b.dias_no_abrigo - a.dias_no_abrigo,
    };
    return lista.sort(comparar[ordem]);
  }, [itens, especie, faixa, ordem]);

  return (
    <div className="flex min-h-screen flex-col bg-pagina">
      <Header />

      <main className="mx-auto flex w-full max-w-7xl flex-grow flex-col gap-6 px-4 py-6 md:px-8 md:py-8">
        <section className="relative overflow-hidden rounded-3xl bg-superficie-alta p-6 text-white shadow-xl dark:border dark:border-borda md:p-7">
          <div className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full bg-[#FFD900]/10 blur-3xl"></div>
          <div className="relative flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFD900] px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-sobre-ouro">
                <i aria-hidden="true" className="bi bi-stars"></i>
                Divulgação
              </span>
              <h1 className="mt-4 text-3xl font-bold tracking-tight">Quem precisa mais de divulgação</h1>
              <p className="mt-1 max-w-2xl text-sm text-white/60">
                A IA estima a chance de cada animal ser adotado nos próximos 30 dias. Quem tem menos chance aparece
                primeiro: são eles que mais precisam de feiras, redes sociais e contato com adotantes.
              </p>
            </div>
            <Link
              to="/ia/sobre"
              className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-5 text-sm font-bold text-[#1A1A1A] transition-all hover:bg-gray-100 active:scale-95"
            >
              <i aria-hidden="true" className="bi bi-info-circle"></i>
              Como a IA funciona
            </Link>
          </div>
        </section>

        <section className="flex flex-col gap-5 rounded-2xl border border-gray-100 bg-superficie p-5 shadow-sm">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div role="group" aria-label="Filtrar por espécie" className="flex flex-wrap gap-2">
              {ESPECIES.map((e) => (
                <button
                  key={e.valor}
                  type="button"
                  aria-pressed={especie === e.valor}
                  onClick={() => setEspecie(e.valor)}
                  className={`cursor-pointer rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
                    especie === e.valor
                      ? "bg-solido text-sobre-solido"
                      : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                  }`}
                >
                  {e.rotulo}
                </button>
              ))}
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <label htmlFor="filtro_faixa">Faixa</label>
                <Selecao
                  id="filtro_faixa"
                  compacto
                  valor={faixa}
                  onChange={(v) => setFaixa(v as Filtro)}
                  opcoes={[
                    { valor: "", rotulo: "Todas" },
                    { valor: "atencao", rotulo: "Pedem atenção" },
                    { valor: "baixa", rotulo: "Baixa" },
                    { valor: "media", rotulo: "Média" },
                    { valor: "alta", rotulo: "Alta" },
                  ]}
                />
              </div>
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <label htmlFor="filtro_ordem">Ordenar</label>
                <Selecao
                  id="filtro_ordem"
                  compacto
                  className="min-w-[13rem]"
                  valor={ordem}
                  onChange={(v) => setOrdem(v as Ordem)}
                  opcoes={ORDENS.map((o) => ({ valor: o.valor, rotulo: o.rotulo }))}
                />
              </div>
            </div>
          </div>
        </section>

        {erro && (
          <Aviso
            tipo="erro"
            titulo={erro}
            acao={{ rotulo: "Tentar novamente", onClick: () => void carregar() }}
          >
            Verifique a conexão com o servidor e tente de novo.
          </Aviso>
        )}

        {!itens && !erro && (
          <div role="status" className="flex items-center justify-center gap-3 py-16 text-gray-500">
            <div className="h-6 w-6 animate-spin rounded-full border-2 border-gray-300 border-t-[#1A1A1A]"></div>
            <span>Calculando a chance de cada animal...</span>
          </div>
        )}

        {itens && <Resumo itens={itens} filtro={faixa} onFiltro={setFaixa} />}

        {itens && visiveis.length === 0 && (
          <div className="rounded-2xl border border-dashed border-gray-300 bg-superficie p-12 text-center">
            <span aria-hidden="true" className="text-4xl">🐾</span>
            <p className="mt-3 font-bold text-tinta">
              {itens.length === 0
                ? "Nenhum animal disponível para adoção"
                : "Nenhum animal com esses filtros"}
            </p>
          </div>
        )}

        {visiveis.length > 0 && (
          <ol aria-label="Animais por prioridade" className="flex flex-col gap-3">
            {visiveis.map((item, i) => (
              <Linha key={item.animal_id} item={item} posicao={i + 1} />
            ))}
          </ol>
        )}

        <p className="text-center text-xs text-gray-500">
          A chance é uma estimativa aprendida com dados de outro abrigo e serve
          para apoiar a decisão da equipe. Ela não decide sozinha.
        </p>
      </main>
    </div>
  );
}
