/**
 * Pecas visuais compartilhadas pelos formularios dos modulos: cabecalho,
 * secoes numeradas com indice de progresso, termo, aceite, cuidados,
 * interruptor e escolhas em cartoes.
 */
import { useEffect, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { ErroCampo } from "./Avisos";

export const inputCls =
  "w-full rounded-xl border border-borda-leve bg-superficie px-3.5 py-2.5 text-sm text-tinta transition-colors placeholder:text-gray-400 hover:border-gray-300 focus:border-tinta focus:outline-none focus:ring-2 focus:ring-[#FFD900]";

// ---------------------------------------------------------------------------
// Cabecalho

export function CabecalhoFormulario({
  selo,
  icone,
  titulo,
  subtitulo,
  editando,
  voltarPara = "/modulos",
}: {
  selo: string;
  icone: string;
  titulo: string;
  subtitulo?: string;
  editando?: string | number | null;
  voltarPara?: string;
}) {
  return (
    <section className="relative overflow-hidden rounded-3xl bg-superficie-alta p-6 text-white shadow-xl dark:border dark:border-borda md:p-7">
      <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full bg-[#FFD900]/10 blur-3xl"></div>
      <div className="relative flex flex-col gap-4">
        <Link to={voltarPara} className="inline-flex w-fit items-center gap-1.5 text-xs font-semibold text-white/55 transition-colors hover:text-white">
          <i aria-hidden="true" className="bi bi-arrow-left"></i>
          Voltar
        </Link>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex items-center gap-4">
            <span className="hidden h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#FFD900] text-2xl text-sobre-ouro shadow-[0_8px_24px_-8px_rgba(255,217,0,0.6)] sm:flex">
              <i aria-hidden="true" className={`bi ${icone}`}></i>
            </span>
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#FFD900]">
                {selo}
              </span>
              <h1 className="mt-1.5 text-2xl font-bold leading-tight tracking-tight md:text-3xl">{titulo}</h1>
              {subtitulo && <p className="mt-1 text-sm text-white/55">{subtitulo}</p>}
            </div>
          </div>
          {editando && (
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold text-white">
              <i aria-hidden="true" className="bi bi-pencil-square text-[#FFD900]"></i>
              Editando o registro nº {editando}
            </span>
          )}
        </div>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// Secoes e indice

export interface InfoSecao {
  id: string;
  titulo: string;
  icone: string;
  completo: boolean;
  /** sem campo obrigatorio: fica de fora da porcentagem e so fica verde se algo for preenchido */
  opcional?: boolean;
}

export function Secao({
  id,
  numero,
  icone,
  titulo,
  subtitulo,
  completo,
  opcional = false,
  children,
}: {
  id: string;
  numero: number;
  icone: string;
  titulo: string;
  subtitulo?: string;
  completo?: boolean;
  opcional?: boolean;
  children: ReactNode;
}) {
  return (
    <article id={id} className="scroll-mt-24 rounded-2xl border border-borda-leve bg-superficie shadow-sm">
      <header className="flex items-center gap-3 border-b border-borda-leve px-5 py-4 md:px-6">
        <span
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-lg transition-colors ${
            completo ? "bg-green-100 text-green-700" : "bg-[#FFF6BF] text-sobre-ouro"
          }`}
        >
          <i aria-hidden="true" className={`bi ${completo ? "bi-check-lg" : icone}`}></i>
        </span>
        <div className="min-w-0">
          <p className="text-[10px] font-bold uppercase tracking-wider text-suave">
            Etapa {numero}
            {opcional && <span className="ml-1.5 rounded-full bg-[#F1F1EE] px-1.5 py-px normal-case tracking-normal">opcional</span>}
          </p>
          <h2 className="text-base font-bold leading-tight text-tinta md:text-lg">{titulo}</h2>
        </div>
        {subtitulo && <p className="ml-auto hidden text-right text-xs text-suave md:block">{subtitulo}</p>}
      </header>
      <div className="flex flex-col gap-5 p-5 md:p-6">{children}</div>
    </article>
  );
}

export function IndiceSecoes({ secoes }: { secoes: InfoSecao[] }) {
  const [ativa, setAtiva] = useState(secoes[0]?.id);
  const obrigatorias = secoes.filter((s) => !s.opcional);
  const feitas = obrigatorias.filter((s) => s.completo).length;
  const pct = obrigatorias.length ? Math.round((feitas / obrigatorias.length) * 100) : 0;

  const chave = secoes.map((s) => s.id).join();
  useEffect(() => {
    const alvos = secoes.map((s) => document.getElementById(s.id)).filter(Boolean) as HTMLElement[];
    const observador = new IntersectionObserver(
      (entradas) => {
        const visivel = entradas.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (visivel) setAtiva(visivel.target.id);
      },
      { rootMargin: "-90px 0px -55% 0px" },
    );
    alvos.forEach((a) => observador.observe(a));
    return () => observador.disconnect();
  }, [chave]); // eslint-disable-line react-hooks/exhaustive-deps

  function ir(id: string) {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <>
      {/* celular e tablet: barra de progresso */}
      <div className="sticky top-16 z-20 -mx-1 rounded-2xl border border-borda-leve bg-superficie/95 px-4 py-3 shadow-sm backdrop-blur lg:hidden">
        <div className="flex items-center justify-between text-xs font-semibold text-tinta">
          <span>{feitas} de {obrigatorias.length} etapas obrigatórias completas</span>
          <span className="text-suave">{pct}%</span>
        </div>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#F1F1EE]">
          <div className="h-full rounded-full bg-[#FFD900] transition-all duration-500" style={{ width: `${pct}%` }}></div>
        </div>
      </div>

      {/* computador: indice lateral */}
      <nav aria-label="Etapas do formulário" className="sticky top-24 hidden self-start lg:block">
        <div className="rounded-2xl border border-borda-leve bg-superficie p-4 shadow-sm">
          <p className="text-[10px] font-bold uppercase tracking-wider text-suave">Progresso</p>
          <div className="mt-2 flex items-end justify-between">
            <span className="text-2xl font-bold text-tinta">{pct}%</span>
            <span className="text-xs text-suave">{feitas}/{obrigatorias.length} obrigatórias</span>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#F1F1EE]">
            <div className="h-full rounded-full bg-[#FFD900] transition-all duration-500" style={{ width: `${pct}%` }}></div>
          </div>
          <ol className="relative mt-5 flex flex-col gap-1">
            <span aria-hidden="true" className="absolute bottom-4 left-[19px] top-4 w-px bg-borda-leve"></span>
            {secoes.map((s, i) => (
              <li key={s.id} className="relative">
                <button
                  type="button"
                  onClick={() => ir(s.id)}
                  aria-current={ativa === s.id ? "step" : undefined}
                  className={`flex w-full cursor-pointer items-center gap-3 rounded-xl px-1.5 py-2 text-left text-sm transition-colors ${
                    ativa === s.id ? "bg-[#F6F6F3] font-semibold text-tinta" : "text-suave hover:text-tinta"
                  }`}
                >
                  <span
                    className={`relative z-10 flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded-full text-[11px] font-bold ring-4 ring-superficie transition-colors ${
                      s.completo ? "bg-green-600 text-white" : ativa === s.id ? "bg-[#FFD900] text-sobre-ouro" : s.opcional ? "border border-dashed border-gray-300 bg-superficie text-suave" : "bg-[#F1F1EE] text-suave"
                    }`}
                  >
                    {s.completo ? <i aria-hidden="true" className="bi bi-check-lg"></i> : i + 1}
                  </span>
                  <span className="min-w-0 leading-tight">
                    {s.titulo}
                    {s.opcional && <span className="block text-[10px] font-normal text-suave">opcional</span>}
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </div>
      </nav>
    </>
  );
}

/** Indice ao lado e secoes a direita. */
export function LayoutFormulario({ secoes, children }: { secoes: InfoSecao[]; children: ReactNode }) {
  return (
    <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[230px_minmax(0,1fr)]">
      <IndiceSecoes secoes={secoes} />
      <div className="flex min-w-0 flex-col gap-6">{children}</div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Termo, aceite e cuidados

export function CaixaTermo({ titulo, icone = "bi-file-earmark-text", children }: { titulo: string; icone?: string; children: ReactNode }) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-borda-leve bg-[#FBFBF8] dark:bg-white/[0.03]">
      <div aria-hidden="true" className="absolute inset-y-0 left-0 w-1 bg-[#FFD900]"></div>
      <div className="flex items-center gap-2 border-b border-dashed border-borda-leve px-5 py-3 text-sm font-bold text-tinta">
        <i aria-hidden="true" className={`bi ${icone} text-ouro`}></i>
        {titulo}
      </div>
      <div className="max-h-72 overflow-y-auto px-5 py-4 text-[13px] leading-relaxed text-media [&_strong]:text-tinta">{children}</div>
    </div>
  );
}

export function Aceite({
  marcado,
  onChange,
  titulo,
  descricao,
  invalido = false,
}: {
  marcado: boolean;
  onChange: (v: boolean) => void;
  titulo: string;
  descricao?: string;
  invalido?: boolean;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <button
        type="button"
        role="checkbox"
        aria-checked={marcado}
        onClick={() => onChange(!marcado)}
        className={`flex w-full cursor-pointer items-center gap-4 rounded-2xl border-2 p-4 text-left transition-all ${
          marcado
            ? "border-green-500 bg-green-50 dark:bg-green-500/10"
            : invalido
              ? "border-red-300 bg-red-50/60 dark:bg-red-500/10"
              : "border-dashed border-borda bg-superficie hover:border-tinta/40 hover:bg-[#F6F6F3]"
        }`}
      >
        <span
          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border-2 text-base transition-all ${
            marcado ? "scale-110 border-green-600 bg-green-600 text-white" : "border-gray-300 bg-superficie text-transparent"
          }`}
        >
          <i aria-hidden="true" className="bi bi-check-lg"></i>
        </span>
        <span className="min-w-0">
          <span className={`block text-sm font-bold ${marcado ? "text-green-800 dark:text-green-400" : "text-tinta"}`}>{titulo}</span>
          {descricao && <span className="mt-0.5 block text-xs text-suave">{descricao}</span>}
        </span>
        {marcado && (
          <span className="ml-auto hidden shrink-0 rounded-full bg-green-600 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white sm:inline">
            Aceito
          </span>
        )}
      </button>
      {invalido && !marcado && <ErroCampo>É preciso aceitar para continuar</ErroCampo>}
    </div>
  );
}

export function ListaCuidados({ titulo, itens }: { titulo: string; itens: Array<{ icone: string; texto: ReactNode }> }) {
  return (
    <div className="rounded-2xl border border-borda-leve p-5">
      <p className="mb-3 flex items-center gap-2 text-sm font-bold text-tinta">
        <i aria-hidden="true" className="bi bi-heart-pulse text-ouro"></i>
        {titulo}
      </p>
      <ol className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {itens.map((item, i) => (
          <li key={i} className="flex gap-3 rounded-xl bg-[#F6F6F3] p-3 text-[13px] leading-relaxed text-media">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-superficie text-ouro shadow-sm">
              <i aria-hidden="true" className={`bi ${item.icone}`}></i>
            </span>
            <span>
              <strong className="mr-1 text-tinta">{i + 1}.</strong>
              {item.texto}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Interruptor sim/nao e escolhas em cartoes

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`flex w-full cursor-pointer items-center justify-between gap-4 rounded-xl border px-4 py-3 text-left transition-colors ${
        checked ? "border-[#FFD900] bg-[#FFFBE6] dark:bg-[#FFD900]/10" : "border-borda-leve bg-superficie hover:bg-[#F6F6F3]"
      }`}
    >
      <span className="text-sm font-medium text-tinta">{label}</span>
      <span className="flex shrink-0 items-center gap-2">
        <span className={`text-xs font-bold ${checked ? "text-tinta" : "text-suave"}`}>{checked ? "Sim" : "Não"}</span>
        <span className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${checked ? "bg-solido" : "bg-gray-200"}`}>
          <span
            className={`absolute left-[3px] h-[18px] w-[18px] rounded-full bg-superficie shadow transition-transform ${checked ? "translate-x-5 bg-[#FFD900]" : ""}`}
          ></span>
        </span>
      </span>
    </button>
  );
}

export function OpcoesCartao<T extends string>({
  nome,
  valor,
  onChange,
  opcoes,
  colunas = 3,
  invalido = false,
}: {
  nome: string;
  valor: T | "";
  onChange: (v: T) => void;
  opcoes: Array<{ valor: T; rotulo: string; icone: string }>;
  colunas?: 2 | 3 | 4;
  invalido?: boolean;
}) {
  const grade = { 2: "grid-cols-2", 3: "grid-cols-2 sm:grid-cols-3", 4: "grid-cols-2 sm:grid-cols-4" }[colunas];
  return (
    <div role="radiogroup" className={`grid gap-2.5 ${grade}`}>
      {opcoes.map((o) => {
        const ativo = valor === o.valor;
        return (
          <label
            key={o.valor}
            className={`relative flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border-2 px-3 py-3.5 text-center transition-all ${
              ativo
                ? "border-[#FFD900] bg-[#FFFBE6] shadow-[0_6px_16px_-8px_rgba(230,180,0,0.6)] dark:bg-[#FFD900]/10"
                : invalido
                  ? "border-red-200 bg-superficie hover:bg-[#F6F6F3]"
                  : "border-borda-leve bg-superficie hover:border-gray-300 hover:bg-[#F6F6F3]"
            }`}
          >
            <input type="radio" name={nome} value={o.valor} checked={ativo} onChange={() => onChange(o.valor)} className="sr-only" />
            {ativo && (
              <span className="absolute right-2 top-2 flex h-4 w-4 items-center justify-center rounded-full bg-solido text-[9px] text-sobre-solido">
                <i aria-hidden="true" className="bi bi-check-lg"></i>
              </span>
            )}
            <i aria-hidden="true" className={`bi ${o.icone} text-2xl ${ativo ? "text-tinta" : "text-suave"}`}></i>
            <span className={`text-sm ${ativo ? "font-bold text-tinta" : "font-medium text-media"}`}>{o.rotulo}</span>
          </label>
        );
      })}
    </div>
  );
}
