import type { ReactNode } from "react";

export type TipoAviso = "erro" | "sucesso" | "atencao" | "info";

const ESTILO: Record<TipoAviso, { caixa: string; icone: string; bolha: string; texto: string; titulo: string }> = {
  erro: {
    caixa: "border-red-200 bg-red-50",
    bolha: "bg-red-100 text-red-600 dark:text-[#fca5a5]",
    icone: "bi-exclamation-octagon-fill",
    titulo: "text-red-900",
    texto: "text-red-800",
  },
  sucesso: {
    caixa: "border-green-200 bg-green-50",
    bolha: "bg-green-100 text-green-600 dark:text-[#86efac]",
    icone: "bi-check-circle-fill",
    titulo: "text-green-900",
    texto: "text-green-800",
  },
  atencao: {
    caixa: "border-amber-200 bg-amber-50",
    bolha: "bg-amber-100 text-amber-600 dark:text-[#fcd34d]",
    icone: "bi-exclamation-triangle-fill",
    titulo: "text-amber-900",
    texto: "text-amber-800",
  },
  info: {
    caixa: "border-blue-200 bg-blue-50",
    bolha: "bg-blue-100 text-blue-600 dark:text-[#93c5fd]",
    icone: "bi-info-circle-fill",
    titulo: "text-blue-900",
    texto: "text-blue-800",
  },
};

const TITULO_PADRAO: Record<TipoAviso, string> = {
  erro: "Não foi possível concluir",
  sucesso: "Tudo certo!",
  atencao: "Atenção",
  info: "Informação",
};

/**
 * Aviso padrao do sistema: erro, sucesso, atencao ou informacao.
 * Erros e atencao sao anunciados na hora pelo leitor de tela (role="alert").
 */
export function Aviso({
  tipo,
  titulo,
  children,
  itens,
  onFechar,
  acao,
  className = "",
}: {
  tipo: TipoAviso;
  /** sem titulo, usa o padrao do tipo; titulo={null} esconde */
  titulo?: string | null;
  children?: ReactNode;
  /** lista de pendencias, ex.: campos obrigatorios que faltam */
  itens?: string[];
  onFechar?: () => void;
  acao?: { rotulo: string; icone?: string; onClick: () => void };
  className?: string;
}) {
  const estilo = ESTILO[tipo];
  const textoTitulo = titulo === undefined ? TITULO_PADRAO[tipo] : titulo;

  return (
    <div
      role={tipo === "erro" || tipo === "atencao" ? "alert" : "status"}
      className={`aviso-entrada flex items-start gap-3 rounded-xl border p-4 shadow-sm ${estilo.caixa} ${className}`}
    >
      <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-base ${estilo.bolha}`}>
        <i aria-hidden="true" className={`bi ${estilo.icone}`}></i>
      </span>
      <div className="min-w-0 flex-1 pt-0.5">
        {textoTitulo && <p className={`text-sm font-bold ${estilo.titulo}`}>{textoTitulo}</p>}
        {children && (
          <div className={`text-sm leading-relaxed ${estilo.texto} ${textoTitulo ? "mt-0.5" : ""}`}>{children}</div>
        )}
        {itens && itens.length > 0 && (
          <ul className={`mt-2 grid gap-x-6 gap-y-1 text-xs sm:grid-cols-2 ${estilo.texto}`}>
            {itens.map((item) => (
              <li key={item} className="flex items-center gap-1.5">
                <i aria-hidden="true" className="bi bi-dot -ml-1 text-base"></i>
                {item}
              </li>
            ))}
          </ul>
        )}
        {acao && (
          <button
            type="button"
            onClick={acao.onClick}
            className="mt-3 inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-solido px-3.5 py-2 text-xs font-semibold text-sobre-solido transition-all hover:opacity-90 active:scale-95"
          >
            <i aria-hidden="true" className={`bi ${acao.icone ?? "bi-arrow-clockwise"}`}></i>
            {acao.rotulo}
          </button>
        )}
      </div>
      {onFechar && (
        <button
          type="button"
          onClick={onFechar}
          aria-label="Fechar aviso"
          className={`-mr-1 -mt-1 shrink-0 cursor-pointer rounded-lg p-1.5 opacity-70 transition hover:bg-black/5 hover:opacity-100 dark:hover:bg-white/10 ${estilo.texto}`}
        >
          <i aria-hidden="true" className="bi bi-x-lg text-sm"></i>
        </button>
      )}
    </div>
  );
}

/** Mensagem curta embaixo de um campo (ex.: "Campo obrigatório"). */
export function ErroCampo({ children = "Campo obrigatório", id }: { children?: ReactNode; id?: string }) {
  return (
    <span id={id} role="alert" className="mt-1 flex items-center gap-1 text-xs font-medium text-erro">
      <i aria-hidden="true" className="bi bi-exclamation-circle-fill text-[11px]"></i>
      {children}
    </span>
  );
}

/** Formato basico de e-mail, para campos que nao usam a validacao do navegador. */
export function emailValido(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}
