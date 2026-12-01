import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { Link } from "react-router-dom";
import { MODULOS_REGISTRO } from "../services/registros";

/** Listas de registros do menu: adocoes primeiro, depois os termos dos modulos. */
export const LINKS_REGISTROS = [
  { para: "/adocoes/registradas", titulo: "Adoções", icone: "bi-house-heart", prefixo: "/adocoes" },
  ...MODULOS_REGISTRO.map((m) => ({ para: `/${m.rota}/registros`, titulo: m.titulo, icone: m.icone, prefixo: `/${m.rota}/` })),
];

/** Fecha o menu ao clicar ou focar fora dele, e com Esc. */
export function useMenu<T extends HTMLElement>(): {
  aberto: boolean;
  setAberto: (v: boolean) => void;
  raiz: RefObject<HTMLDivElement | null>;
  botao: RefObject<T | null>;
  aoTeclar: (e: React.KeyboardEvent) => void;
} {
  const [aberto, setAberto] = useState(false);
  const raiz = useRef<HTMLDivElement>(null);
  const botao = useRef<T>(null);

  useEffect(() => {
    if (!aberto) return;
    function aoSair(e: Event) {
      if (!raiz.current?.contains(e.target as Node)) setAberto(false);
    }
    document.addEventListener("mousedown", aoSair);
    document.addEventListener("focusin", aoSair);
    return () => {
      document.removeEventListener("mousedown", aoSair);
      document.removeEventListener("focusin", aoSair);
    };
  }, [aberto]);

  function aoTeclar(e: React.KeyboardEvent) {
    if (e.key === "Escape" && aberto) {
      setAberto(false);
      botao.current?.focus();
    }
  }

  return { aberto, setAberto, raiz, botao, aoTeclar };
}

export function Gaveta({ children, largura = "w-64", alinhar = "left-0" }: { children: ReactNode; largura?: string; alinhar?: string }) {
  return (
    <div
      className={`absolute top-full z-50 mt-2.5 ${alinhar} ${largura} overflow-hidden rounded-2xl border border-borda-leve bg-superficie p-1.5 shadow-[0_18px_40px_-12px_rgba(0,0,0,0.25)]`}
    >
      {children}
    </div>
  );
}

export function MenuRegistros({ classe, ativo }: { classe: string; ativo: boolean }) {
  const { aberto, setAberto, raiz, botao, aoTeclar } = useMenu<HTMLButtonElement>();

  return (
    <div ref={raiz} className="relative" onKeyDown={aoTeclar}>
      <button
        ref={botao}
        type="button"
        aria-expanded={aberto}
        aria-current={ativo ? "page" : undefined}
        onClick={() => setAberto(!aberto)}
        className={classe}
      >
        <i aria-hidden="true" className="bi bi-folder2-open"></i>
        Registros
        <i aria-hidden="true" className={`bi bi-chevron-down text-[10px] transition-transform ${aberto ? "rotate-180" : ""}`}></i>
      </button>

      {aberto && (
        <Gaveta>
          <p className="px-3 pb-1 pt-2 text-[10px] font-bold uppercase tracking-wider text-suave">Registros por módulo</p>
          <ul>
            {LINKS_REGISTROS.map((modulo) => (
              <li key={modulo.para}>
                <Link
                  to={modulo.para}
                  onClick={() => setAberto(false)}
                  className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-tinta transition-colors hover:bg-[#F6F6F3]"
                >
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#F6F6F3] text-suave">
                    <i aria-hidden="true" className={`bi ${modulo.icone}`}></i>
                  </span>
                  {modulo.titulo}
                </Link>
              </li>
            ))}
          </ul>
        </Gaveta>
      )}
    </div>
  );
}
