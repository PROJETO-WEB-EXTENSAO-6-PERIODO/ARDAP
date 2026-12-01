import { useEffect, useRef, type ReactNode } from "react";
import { Link } from "react-router-dom";

/**
 * Botoes padrao do sistema.
 *  - primario: acao principal (salvar, cadastrar)
 *  - secundario: cancelar, voltar
 *  - perigo: abre a confirmacao de exclusao
 *  - perigoSolido: confirma a exclusao
 */
export type Variante = "primario" | "secundario" | "perigo" | "perigoSolido";

const BASE =
  "group/botao relative isolate inline-flex h-11 cursor-pointer select-none items-center justify-center gap-2 overflow-hidden rounded-xl px-5 text-sm font-semibold transition-all duration-200 ease-out active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tinta disabled:pointer-events-none disabled:opacity-55 motion-reduce:transition-none";

const VARIANTES: Record<Variante, string> = {
  primario:
    "brilho bg-gradient-to-b from-[#FFE34D] to-[#FFD000] font-bold text-sobre-ouro shadow-[inset_0_1px_0_rgba(255,255,255,0.55),0_1px_2px_rgba(0,0,0,0.12),0_6px_16px_-6px_rgba(230,180,0,0.65)] ring-1 ring-black/10 hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.6),0_2px_4px_rgba(0,0,0,0.12),0_12px_24px_-8px_rgba(230,180,0,0.75)]",
  secundario:
    "bg-superficie text-tinta shadow-[0_1px_2px_rgba(0,0,0,0.06)] ring-1 ring-borda-leve hover:bg-[#F6F6F3] hover:shadow-[0_6px_14px_-8px_rgba(0,0,0,0.25)]",
  perigo:
    "bg-red-50/60 text-red-700 ring-1 ring-red-200 hover:bg-red-50 hover:ring-red-300 hover:shadow-[0_8px_18px_-10px_rgba(220,38,38,0.55)] dark:bg-red-500/10 dark:text-red-400 dark:ring-red-500/30",
  perigoSolido:
    "brilho bg-gradient-to-b from-[#EF4444] to-[#DC2626] font-bold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.25),0_1px_2px_rgba(0,0,0,0.15),0_8px_18px_-8px_rgba(220,38,38,0.7)] ring-1 ring-black/10 hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.3),0_2px_4px_rgba(0,0,0,0.15),0_14px_26px_-10px_rgba(220,38,38,0.8)]",
};

export function botaoCls(variante: Variante, extra = "") {
  return `${BASE} ${VARIANTES[variante]} ${extra}`;
}

export function Girando({ claro = false }: { claro?: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={`h-4 w-4 animate-spin rounded-full border-2 ${claro ? "border-white/30 border-t-white" : "border-[#1A1A1A]/25 border-t-[#1A1A1A]"}`}
    ></span>
  );
}

const MAC = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform);

/**
 * Barra de acoes no fim dos formularios: excluir a esquerda (so na edicao),
 * cancelar e salvar a direita. Ctrl+S (Cmd+S no Mac) salva o formulario de
 * qualquer ponto da pagina.
 */
export function AcoesFormulario({
  cancelarPara,
  onCancelar,
  excluir,
  salvando,
  rotulo,
  icone = "bi-check2-circle",
}: {
  cancelarPara?: string;
  onCancelar?: () => void;
  excluir?: ReactNode;
  salvando: boolean;
  rotulo: string;
  icone?: string;
}) {
  const barra = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function atalho(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        if (salvando) return;
        barra.current?.closest("form")?.requestSubmit();
      }
    }
    window.addEventListener("keydown", atalho);
    return () => window.removeEventListener("keydown", atalho);
  }, [salvando]);

  const cancelar = cancelarPara ? (
    <Link to={cancelarPara} className={botaoCls("secundario", "w-full sm:w-auto")}>
      Cancelar
    </Link>
  ) : (
    <button type="button" onClick={onCancelar} disabled={salvando} className={botaoCls("secundario", "w-full sm:w-auto")}>
      Cancelar
    </button>
  );

  return (
    <div
      ref={barra}
      className="flex flex-col-reverse gap-4 rounded-2xl border border-borda-leve bg-superficie p-4 shadow-sm sm:flex-row sm:items-center sm:px-5"
    >
      <div className="flex items-center gap-4 sm:mr-auto">
        {excluir}
        <p className="hidden items-center gap-2 text-xs text-suave md:flex">
          <i aria-hidden="true" className="bi bi-info-circle"></i>
          Campos com <span className="font-bold text-erro">*</span> são obrigatórios
          <span aria-hidden="true" className="text-borda">·</span>
          <kbd className="rounded-md border border-borda-leve bg-[#F6F6F3] px-1.5 py-0.5 font-sans text-[10px] font-semibold text-suave">
            {MAC ? "⌘ S" : "Ctrl S"}
          </kbd>
          salva
        </p>
      </div>
      <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:items-center">
        {cancelar}
        <button type="submit" disabled={salvando} className={botaoCls("primario", "w-full sm:min-w-56 sm:w-auto")}>
          {salvando ? (
            <>
              <Girando />
              Salvando...
            </>
          ) : (
            <>
              <i aria-hidden="true" className={`bi ${icone} text-base transition-transform duration-300 group-hover/botao:scale-110 group-hover/botao:-rotate-6`}></i>
              {rotulo}
            </>
          )}
        </button>
      </div>
    </div>
  );
}
