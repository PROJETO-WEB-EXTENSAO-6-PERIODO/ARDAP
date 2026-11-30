import { useState, type ReactNode } from "react";

export interface Tabela {
  colunas: string[];
  linhas: Array<Array<string | number>>;
}

/**
 * Cartao de um grafico. O botao de tabela mostra os mesmos numeros sem
 * depender de cor nem do mouse (algumas cores da paleta tem pouco contraste).
 */
export function Cartao({
  titulo,
  subtitulo,
  tabela,
  acoes,
  cor,
  children,
  className = "",
}: {
  titulo: string;
  cor?: string;
  subtitulo?: ReactNode;
  tabela?: Tabela;
  acoes?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  const [verTabela, setVerTabela] = useState(false);

  return (
    <section className={`flex min-w-0 flex-col gap-4 rounded-2xl border border-black/5 bg-white p-5 shadow-sm ${className}`}>
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="flex items-center gap-2 text-[15px] font-bold leading-tight text-[#191919]">
            {cor && <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: cor }}></span>}
            {titulo}
          </h3>
          {subtitulo && <p className="mt-1 text-xs leading-snug text-[#666666]">{subtitulo}</p>}
        </div>
        <div className="flex items-center gap-2">
          {acoes}
          {tabela && (
            <button
              type="button"
              onClick={() => setVerTabela((v) => !v)}
              aria-pressed={verTabela}
              title={verTabela ? "Ver gráfico" : "Ver tabela"}
              className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-gray-200 px-2.5 text-xs font-medium text-[#666666] transition-colors hover:bg-gray-50 hover:text-[#191919]"
            >
              <i className={`bi ${verTabela ? "bi-bar-chart" : "bi-table"}`}></i>
              {verTabela ? "Gráfico" : "Tabela"}
            </button>
          )}
        </div>
      </header>
      {verTabela && tabela ? <TabelaDados tabela={tabela} /> : children}
    </section>
  );
}

function TabelaDados({ tabela }: { tabela: Tabela }) {
  if (tabela.linhas.length === 0) return <Vazio />;
  return (
    <div className="max-h-80 overflow-auto rounded-xl border border-gray-100">
      <table className="w-full text-left text-xs">
        <thead className="sticky top-0 bg-[#fafafa] text-[11px] uppercase tracking-wide text-[#666666]">
          <tr>
            {tabela.colunas.map((c, i) => (
              <th key={c} className={`px-3 py-2 font-semibold ${i > 0 ? "text-right" : ""}`}>
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {tabela.linhas.map((linha, i) => (
            <tr key={i} className="border-t border-gray-100">
              {linha.map((celula, j) => (
                <td
                  key={j}
                  className={`px-3 py-1.5 ${j > 0 ? "text-right font-semibold tabular-nums text-[#191919]" : "text-[#444]"}`}
                >
                  {typeof celula === "number" ? celula.toLocaleString("pt-BR") : celula}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Vazio({ mensagem = "Nenhum registro no período" }: { mensagem?: string }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-2 py-8 text-center">
      <i className="bi bi-inbox text-2xl text-gray-300"></i>
      <p className="text-xs text-[#666666]">{mensagem}</p>
    </div>
  );
}

/** Dica dos graficos: valor em destaque, nome em segundo plano, traco da cor. */
export function Dica({
  titulo,
  itens,
  rodape,
}: {
  titulo: string;
  itens: Array<{ rotulo: string; valor: string; cor?: string }>;
  rodape?: string;
}) {
  return (
    <div className="min-w-[160px] rounded-xl border border-black/10 bg-white px-3 py-2.5 shadow-lg">
      <p className="mb-1.5 text-[11px] font-semibold text-[#666666]">{titulo}</p>
      <ul className="space-y-1">
        {itens.map((item) => (
          <li key={item.rotulo} className="flex items-center gap-2 text-xs">
            {item.cor && (
              <span className="h-0.5 w-3 shrink-0 rounded-full" style={{ backgroundColor: item.cor }}></span>
            )}
            <span className="font-bold tabular-nums text-[#191919]">{item.valor}</span>
            <span className="text-[#666666]">{item.rotulo}</span>
          </li>
        ))}
      </ul>
      {rodape && <p className="mt-1.5 border-t border-gray-100 pt-1.5 text-[11px] text-[#666666]">{rodape}</p>}
    </div>
  );
}

/** Legenda: um botao por serie, que liga e desliga a serie no grafico. */
export function Legenda({
  itens,
  ocultas,
  onAlternar,
  forma = "barra",
}: {
  itens: Array<{ chave: string; rotulo: string; cor: string }>;
  ocultas?: Set<string>;
  onAlternar?: (chave: string) => void;
  forma?: "barra" | "linha";
}) {
  return (
    <div className="flex flex-wrap items-center gap-x-1 gap-y-1">
      {itens.map((item) => {
        const oculta = ocultas?.has(item.chave) ?? false;
        const marca = (
          <span
            className={forma === "linha" ? "h-0.5 w-3.5 rounded-full" : "h-2.5 w-2.5 rounded-[3px]"}
            style={{ backgroundColor: oculta ? "#d4d4d4" : item.cor }}
          ></span>
        );
        if (!onAlternar) {
          return (
            <span key={item.chave} className="inline-flex items-center gap-1.5 px-1.5 py-1 text-xs text-[#666666]">
              {marca}
              {item.rotulo}
            </span>
          );
        }
        return (
          <button
            key={item.chave}
            type="button"
            onClick={() => onAlternar(item.chave)}
            aria-pressed={!oculta}
            title={oculta ? `Mostrar ${item.rotulo}` : `Esconder ${item.rotulo}`}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md px-1.5 py-1 text-xs transition-colors hover:bg-gray-100 ${
              oculta ? "text-gray-400 line-through" : "text-[#444]"
            }`}
          >
            {marca}
            {item.rotulo}
          </button>
        );
      })}
    </div>
  );
}
