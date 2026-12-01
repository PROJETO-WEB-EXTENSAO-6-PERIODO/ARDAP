import { useEffect, useMemo, useState } from "react";
import { isAxiosError } from "axios";
import { Aviso } from "../components/Avisos";
import { Header } from "../components/Header";
import { ESPECIES, MODULO, numero, type ChaveModulo, type Especie } from "../components/painel/dados";
import { Documento } from "../components/relatorio/Documento";
import {
  COR,
  MODULOS_PADRAO,
  ORDEM,
  abas,
  destaques,
  nomeEspecie,
  textoDe,
  type Relatorio,
} from "../components/relatorio/modelo";
import { api } from "../services/api";
import { hojeISO } from "../services/datas";
import {
  exportarParaSheets,
  prepararSheets,
  sheetsConectado,
  tabelasEmTexto,
} from "../services/googleSheets";
import { periodoDe, rotuloPeriodo, type Periodo, type TipoPeriodo } from "../services/periodo";

const TIPOS: Array<{ valor: TipoPeriodo; rotulo: string }> = [
  { valor: "mes", rotulo: "Mês" },
  { valor: "trimestre", rotulo: "Trimestre" },
  { valor: "ano", rotulo: "Ano" },
  { valor: "datas", rotulo: "Datas" },
];

const campoCls =
  "w-full rounded-lg border border-borda-leve bg-superficie px-3 py-2 text-sm text-tinta focus:border-tinta focus:outline-none focus:ring-2 focus:ring-[#FFD900]";

const chip =
  "inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors";

type Saida =
  | { tipo: "sheets"; url: string }
  | { tipo: "colado" }
  | { tipo: "resumo" }
  | { tipo: "erro"; mensagem: string };

function mensagemDeErro(e: unknown) {
  const detalhe = isAxiosError(e) ? e.response?.data?.detail : null;
  return typeof detalhe === "string" ? detalhe : "Não foi possível gerar o relatório.";
}

function Etapa({ icone, titulo, children }: { icone: string; titulo: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2.5">
      <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-suave">
        <i aria-hidden="true" className={`bi ${icone}`}></i>
        {titulo}
      </p>
      {children}
    </div>
  );
}

export function Relatorios() {
  const [tipo, setTipo] = useState<TipoPeriodo>("mes");
  const [periodo, setPeriodo] = useState<Periodo>(() => periodoDe("mes"));
  const [especie, setEspecie] = useState<Especie | null>(null);
  const [modulos, setModulos] = useState<ChaveModulo[]>(MODULOS_PADRAO);
  const [observacoes, setObservacoes] = useState("");
  const [relatorio, setRelatorio] = useState<Relatorio | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [tentativa, setTentativa] = useState(0);
  const [exportando, setExportando] = useState(false);
  const [saida, setSaida] = useState<Saida | null>(null);

  const datasInvalidas = !periodo.inicio || !periodo.fim || periodo.inicio > periodo.fim;
  const semModulos = modulos.length === 0;
  const chamada = useMemo(() => {
    const params = new URLSearchParams({ inicio: periodo.inicio, fim: periodo.fim });
    if (especie) params.set("especie", especie);
    return params.toString();
  }, [periodo, especie]);

  useEffect(() => prepararSheets(), []);

  useEffect(() => {
    if (datasInvalidas) return;
    const controle = new AbortController();
    setCarregando(true);
    setErro("");
    const espera = setTimeout(() => {
      api
        .get<Relatorio>(`/relatorios/atividades?${chamada}`, { signal: controle.signal })
        .then(({ data }) => setRelatorio(data))
        .catch((e) => {
          if (controle.signal.aborted) return;
          setRelatorio(null);
          setErro(mensagemDeErro(e));
        })
        .finally(() => {
          if (!controle.signal.aborted) setCarregando(false);
        });
    }, 250);
    return () => {
      controle.abort();
      clearTimeout(espera);
    };
  }, [chamada, datasInvalidas, tentativa]);

  function escolherTipo(novo: TipoPeriodo) {
    setTipo(novo);
    if (novo !== "datas") setPeriodo(periodoDe(novo, periodo.inicio || hojeISO()));
  }

  function mover(passo: number) {
    if (tipo !== "datas") setPeriodo(periodoDe(tipo, periodo.inicio, passo));
  }

  function alternar(chave: ChaveModulo) {
    setModulos((atuais) =>
      atuais.includes(chave) ? atuais.filter((c) => c !== chave) : ORDEM.filter((c) => c === chave || atuais.includes(c)),
    );
  }

  const rotulo = rotuloPeriodo(tipo, periodo);
  const especieNome = nomeEspecie(especie);
  const nomeArquivo = `relatorio-ardap-${periodo.inicio}-a-${periodo.fim}${especie ? `-${especie}` : ""}`;
  const pronto = !datasInvalidas && !semModulos && !carregando && !erro && relatorio !== null;
  const noFuturo = tipo !== "datas" && periodoDe(tipo, periodo.inicio, 1).inicio > hojeISO();
  const total = relatorio ? modulos.reduce((s, m) => s + relatorio.totais[m], 0) : 0;

  function imprimir() {
    const titulo = document.title;
    document.title = nomeArquivo;
    window.addEventListener("afterprint", () => (document.title = titulo), { once: true });
    window.print();
  }

  async function paraSheets() {
    if (!relatorio) return;
    const tabelas = abas(relatorio, modulos, rotulo);
    setSaida(null);
    if (!sheetsConectado) {
      try {
        await navigator.clipboard.writeText(tabelasEmTexto(tabelas));
        window.open("https://sheets.new", "_blank", "noopener");
        setSaida({ tipo: "colado" });
      } catch {
        setSaida({ tipo: "erro", mensagem: "O navegador não deixou copiar as tabelas." });
      }
      return;
    }
    setExportando(true);
    try {
      const titulo = `ARDAP · Relatório de atividades · ${rotulo}${especieNome ? ` · ${especieNome}` : ""}`;
      const url = await exportarParaSheets(titulo, tabelas);
      setSaida({ tipo: "sheets", url });
      window.open(url, "_blank", "noopener");
    } catch (e) {
      setSaida({ tipo: "erro", mensagem: e instanceof Error ? e.message : "Não foi possível criar a planilha." });
    } finally {
      setExportando(false);
    }
  }

  async function copiarResumo() {
    if (!relatorio) return;
    const linhas = destaques(relatorio, modulos, rotulo).map((d) => `• ${textoDe(d.partes)}`);
    try {
      await navigator.clipboard.writeText(`ARDAP · Relatório de atividades · ${rotulo}\n\n${linhas.join("\n")}`);
      setSaida({ tipo: "resumo" });
    } catch {
      setSaida({ tipo: "erro", mensagem: "O navegador não deixou copiar o resumo." });
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-pagina print:min-h-0 print:bg-[#fff]">
      <div className="contents print:hidden">
        <Header />
      </div>

      <main className="mx-auto flex w-full max-w-[1400px] flex-grow flex-col gap-6 px-4 py-6 md:px-8 md:py-8 print:block print:max-w-none print:p-0">
        {/* topo */}
        <section className="relative overflow-hidden rounded-3xl bg-superficie-alta p-6 text-white shadow-xl dark:border dark:border-borda md:p-7 print:hidden">
          <div className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full bg-[#FFD900]/10 blur-3xl"></div>
          <div className="relative flex flex-wrap items-end justify-between gap-6">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFD900] px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-sobre-ouro">
                <i aria-hidden="true" className="bi bi-file-earmark-bar-graph"></i>
                Relatórios
              </span>
              <h1 className="mt-4 text-3xl font-bold tracking-tight">Relatório de atividades</h1>
              <p className="mt-1 max-w-xl text-sm text-gray-400">
                Prestação de contas com os mesmos números do painel, sem dados pessoais. Monte ao lado e veja o
                documento pronto.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void copiarResumo()}
                disabled={!pronto}
                className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-xl px-4 text-sm font-semibold text-white/75 transition-colors hover:bg-white/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
                title="Copia os destaques em texto, para mandar por mensagem ou e-mail"
              >
                <i aria-hidden="true" className="bi bi-chat-square-quote"></i>
                Copiar resumo
              </button>
              <button
                type="button"
                onClick={() => void paraSheets()}
                disabled={!pronto || exportando}
                className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-xl bg-white px-5 text-sm font-bold text-[#1A1A1A] transition-all hover:bg-gray-100 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {exportando ? (
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-gray-300 border-t-[#0F9D58]"></span>
                ) : (
                  <i aria-hidden="true" className="bi bi-file-earmark-spreadsheet text-[#0F9D58]"></i>
                )}
                {exportando ? "Criando planilha..." : "Google Sheets"}
              </button>
              <button
                type="button"
                onClick={imprimir}
                disabled={!pronto}
                className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-xl bg-[#FFD900] px-5 text-sm font-bold text-sobre-ouro transition-all hover:opacity-90 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <i aria-hidden="true" className="bi bi-file-earmark-pdf"></i>
                Exportar PDF
              </button>
            </div>
          </div>
        </section>

        {saida && (
          <div className="print:hidden">
            {saida.tipo === "sheets" && (
              <Aviso tipo="sucesso" titulo="Planilha criada no seu Google Drive" onFechar={() => setSaida(null)}>
                Se ela não abriu sozinha,{" "}
                <a href={saida.url} target="_blank" rel="noopener noreferrer" className="font-semibold underline">
                  abra a planilha aqui
                </a>
                .
              </Aviso>
            )}
            {saida.tipo === "colado" && (
              <Aviso tipo="info" titulo="Tabelas copiadas" onFechar={() => setSaida(null)}>
                Na planilha em branco que abriu, clique na célula A1 e cole (Ctrl+V).
              </Aviso>
            )}
            {saida.tipo === "resumo" && (
              <Aviso tipo="sucesso" titulo="Resumo copiado" onFechar={() => setSaida(null)}>
                Cole onde quiser: mensagem, e-mail ou documento.
              </Aviso>
            )}
            {saida.tipo === "erro" && (
              <Aviso tipo="erro" titulo="Não foi possível exportar" onFechar={() => setSaida(null)}>
                {saida.mensagem}
              </Aviso>
            )}
          </div>
        )}

        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[340px_minmax(0,1fr)] print:block">
          {/* montagem */}
          <aside className="flex flex-col gap-6 rounded-3xl border border-borda-leve bg-superficie p-5 shadow-sm lg:sticky lg:top-6 print:hidden">
            <Etapa icone="bi-calendar3" titulo="Período">
              <div role="group" aria-label="Tipo de período" className="grid grid-cols-4 gap-1 rounded-xl bg-[#F6F6F3] p-1">
                {TIPOS.map((t) => (
                  <button
                    key={t.valor}
                    type="button"
                    aria-pressed={tipo === t.valor}
                    onClick={() => escolherTipo(t.valor)}
                    className={`cursor-pointer rounded-lg py-1.5 text-xs font-semibold transition-colors ${
                      tipo === t.valor ? "bg-solido text-sobre-solido shadow-sm" : "text-suave hover:text-tinta"
                    }`}
                  >
                    {t.rotulo}
                  </button>
                ))}
              </div>
              {tipo === "datas" ? (
                <div className="grid grid-cols-2 gap-2 text-xs text-suave">
                  <label className="flex flex-col gap-1">
                    De
                    <input type="date" value={periodo.inicio} onChange={(e) => setPeriodo({ ...periodo, inicio: e.target.value })} className={campoCls} />
                  </label>
                  <label className="flex flex-col gap-1">
                    Até
                    <input type="date" value={periodo.fim} onChange={(e) => setPeriodo({ ...periodo, fim: e.target.value })} className={campoCls} />
                  </label>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => mover(-1)}
                    aria-label="Período anterior"
                    className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-borda-leve hover:bg-[#F6F6F3]"
                  >
                    <i aria-hidden="true" className="bi bi-chevron-left"></i>
                  </button>
                  <p aria-live="polite" className="flex-1 text-center text-sm font-bold text-tinta first-letter:uppercase">
                    {rotulo}
                  </p>
                  <button
                    type="button"
                    onClick={() => mover(1)}
                    disabled={noFuturo}
                    aria-label="Próximo período"
                    className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-borda-leve hover:bg-[#F6F6F3] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <i aria-hidden="true" className="bi bi-chevron-right"></i>
                  </button>
                </div>
              )}
            </Etapa>

            <Etapa icone="bi-funnel" titulo="Espécie">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  aria-pressed={especie === null}
                  onClick={() => setEspecie(null)}
                  className={`${chip} ${especie === null ? "border-transparent bg-solido text-sobre-solido" : "border-borda-leve text-suave hover:text-tinta"}`}
                >
                  Todas
                </button>
                {ESPECIES.filter((e) => e.chave !== "outro").map((e) => (
                  <button
                    key={e.chave}
                    type="button"
                    aria-pressed={especie === e.chave}
                    onClick={() => setEspecie(especie === e.chave ? null : e.chave)}
                    className={`${chip} ${especie === e.chave ? "border-transparent bg-solido text-sobre-solido" : "border-borda-leve text-suave hover:text-tinta"}`}
                  >
                    <span className="h-2 w-2 rounded-full" style={{ backgroundColor: e.cor }}></span>
                    {e.plural}
                  </button>
                ))}
              </div>
            </Etapa>

            <Etapa icone="bi-grid-1x2" titulo="O que entra no relatório">
              <ul className="flex flex-col gap-1.5">
                {ORDEM.map((m) => {
                  const ligado = modulos.includes(m);
                  return (
                    <li key={m}>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={ligado}
                        onClick={() => alternar(m)}
                        className={`flex w-full cursor-pointer items-center gap-3 rounded-xl border px-3 py-2 text-left text-sm transition-all ${
                          ligado ? "border-transparent bg-[#F6F6F3]" : "border-dashed border-borda-leve opacity-60 hover:opacity-100"
                        }`}
                      >
                        <span
                          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs text-white"
                          style={{ backgroundColor: ligado ? COR[m] : "#a3a3a3" }}
                        >
                          <i aria-hidden="true" className={`bi ${MODULO[m].icone}`}></i>
                        </span>
                        <span className="flex-1 font-medium text-tinta">{MODULO[m].rotulo}</span>
                        <span className="text-xs font-bold tabular-nums text-suave">
                          {relatorio ? numero(relatorio.totais[m]) : "–"}
                        </span>
                        <i aria-hidden="true" className={`bi ${ligado ? "bi-check-circle-fill text-tinta" : "bi-circle text-gray-300"}`}></i>
                      </button>
                    </li>
                  );
                })}
              </ul>
              <div className="flex gap-3 text-xs">
                <button type="button" onClick={() => setModulos(ORDEM)} className="cursor-pointer font-semibold text-suave hover:text-tinta">
                  Marcar todos
                </button>
                <button type="button" onClick={() => setModulos(MODULOS_PADRAO)} className="cursor-pointer font-semibold text-suave hover:text-tinta">
                  Padrão
                </button>
              </div>
            </Etapa>

            <Etapa icone="bi-pencil" titulo="Observações">
              <textarea
                rows={4}
                maxLength={3000}
                value={observacoes}
                onChange={(e) => setObservacoes(e.target.value)}
                placeholder="Texto livre que sai no fim do PDF. Não é salvo."
                className={campoCls}
              />
            </Etapa>

            <p className="flex gap-2 rounded-xl bg-[#F6F6F3] p-3 text-[11px] leading-relaxed text-suave">
              <i aria-hidden="true" className="bi bi-shield-check text-sm text-tinta"></i>
              Sem nomes, documentos ou contatos. Cidades e bairros com menos de 3 registros são somados.
            </p>
          </aside>

          {/* documento */}
          <section className="flex min-w-0 flex-col gap-3 print:block">
            <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-suave print:hidden">
              <span className="flex items-center gap-2">
                <i aria-hidden="true" className="bi bi-file-earmark-richtext"></i>
                Pré-visualização · A4
                {relatorio && !carregando && (
                  <span className="rounded-full bg-superficie px-2 py-0.5 font-semibold text-tinta">
                    {numero(total)} {total === 1 ? "atividade" : "atividades"}
                  </span>
                )}
              </span>
              {carregando && !datasInvalidas && (
                <span role="status" className="flex items-center gap-2">
                  <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-gray-300 border-t-[#1A1A1A]"></span>
                  Atualizando...
                </span>
              )}
            </div>

            {(datasInvalidas || semModulos) && (
              <Aviso tipo="atencao" titulo="Ajuste a montagem" className="print:hidden">
                {semModulos ? "Escolha ao menos um módulo." : "A data inicial precisa vir antes da final."}
              </Aviso>
            )}

            {!datasInvalidas && erro && (
              <Aviso
                tipo="erro"
                titulo="Não foi possível gerar o relatório"
                acao={{ rotulo: "Tentar novamente", onClick: () => setTentativa((n) => n + 1) }}
                className="print:hidden"
              >
                {erro}
              </Aviso>
            )}

            {!datasInvalidas && !semModulos && !relatorio && carregando && (
              <div className="mx-auto aspect-[210/297] w-full max-w-[210mm] animate-pulse rounded-sm bg-superficie shadow-sm print:hidden">
                <div className="h-48 bg-[#e9e9e4]"></div>
              </div>
            )}

            {!datasInvalidas && !semModulos && relatorio && (
              <div className={`transition-opacity duration-200 ${carregando ? "opacity-50" : ""}`}>
                <Documento relatorio={relatorio} modulos={modulos} periodo={rotulo} observacoes={observacoes} />
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
