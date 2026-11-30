import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";

export interface Opcao {
  valor: string;
  rotulo: string;
}

function semAcento(texto: string) {
  return texto.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

/**
 * Select padrao do sistema (no lugar do <select> nativo, cuja lista nao
 * aceita estilo e fica branca no tema escuro). Segue o padrao WAI-ARIA de
 * combobox so de escolha: o foco fica no botao e as setas movem a opcao ativa.
 *
 * Uma opcao com valor "" (ex.: "Selecione...") aparece apagada quando escolhida.
 */
export function Selecao({
  valor,
  onChange,
  opcoes,
  id,
  rotulo,
  invalido = false,
  disabled = false,
  compacto = false,
  placeholder = "Selecione...",
  className = "",
}: {
  valor: string;
  onChange: (valor: string) => void;
  opcoes: Opcao[];
  /** id do botao, para o <label htmlFor> */
  id?: string;
  /** nome acessivel quando nao ha <label> visivel */
  rotulo?: string;
  invalido?: boolean;
  disabled?: boolean;
  /** versao baixa e de largura automatica, para barras de filtro */
  compacto?: boolean;
  /** texto quando nada esta escolhido e nao ha opcao com valor "" */
  placeholder?: string;
  className?: string;
}) {
  const base = useId();
  const idBotao = id ?? `${base}-botao`;
  const idLista = `${base}-lista`;
  const raiz = useRef<HTMLDivElement>(null);
  const lista = useRef<HTMLUListElement>(null);
  const [aberto, setAberto] = useState(false);
  const [ativo, setAtivo] = useState(0);
  const [paraCima, setParaCima] = useState(false);
  const busca = useRef({ texto: "", ate: 0 });

  const indiceAtual = opcoes.findIndex((o) => o.valor === valor);
  const atual = indiceAtual >= 0 ? opcoes[indiceAtual] : null;
  // em filtros (compacto) o valor "" e uma escolha de verdade, ex.: "Todas"
  const vazio = !valor && !compacto;

  useEffect(() => {
    if (!aberto) return;
    function fora(e: MouseEvent) {
      if (!raiz.current?.contains(e.target as Node)) setAberto(false);
    }
    document.addEventListener("mousedown", fora);
    return () => document.removeEventListener("mousedown", fora);
  }, [aberto]);

  useEffect(() => {
    if (!aberto) return;
    lista.current
      ?.querySelector<HTMLElement>(`[data-indice="${ativo}"]`)
      ?.scrollIntoView({ block: "nearest" });
  }, [aberto, ativo]);

  function abrir(indice = indiceAtual >= 0 ? indiceAtual : 0) {
    if (disabled || opcoes.length === 0) return;
    const caixa = raiz.current?.getBoundingClientRect();
    if (caixa) {
      const alturaLista = Math.min(opcoes.length * 40 + 12, 280);
      setParaCima(caixa.bottom + alturaLista > window.innerHeight && caixa.top > alturaLista);
    }
    setAtivo(Math.max(0, indice));
    setAberto(true);
  }

  function escolher(indice: number) {
    const opcao = opcoes[indice];
    if (opcao && opcao.valor !== valor) onChange(opcao.valor);
    setAberto(false);
  }

  /** Digitar letras pula para a opcao que comeca com elas. */
  function buscarPorTexto(tecla: string) {
    const agora = Date.now();
    const texto = (agora < busca.current.ate ? busca.current.texto : "") + semAcento(tecla);
    busca.current = { texto, ate: agora + 700 };
    const inicio = aberto ? ativo : Math.max(indiceAtual, 0);
    const ordem = [...opcoes.keys()].map((i) => (inicio + (texto.length === 1 ? 1 : 0) + i) % opcoes.length);
    const achado = ordem.find((i) => semAcento(opcoes[i].rotulo).startsWith(texto));
    if (achado === undefined) return;
    if (aberto) setAtivo(achado);
    else escolher(achado);
  }

  function aoTeclar(e: KeyboardEvent<HTMLButtonElement>) {
    if (disabled) return;
    const ultimo = opcoes.length - 1;
    if (!aberto) {
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) {
        e.preventDefault();
        abrir(e.key === "ArrowUp" ? Math.max(indiceAtual - 1, 0) : undefined);
      } else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
        buscarPorTexto(e.key);
      }
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setAtivo((i) => Math.min(i + 1, ultimo));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setAtivo((i) => Math.max(i - 1, 0));
    } else if (e.key === "Home") {
      e.preventDefault();
      setAtivo(0);
    } else if (e.key === "End") {
      e.preventDefault();
      setAtivo(ultimo);
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      escolher(ativo);
    } else if (e.key === "Escape") {
      e.preventDefault();
      setAberto(false);
    } else if (e.key === "Tab") {
      setAberto(false);
    } else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
      buscarPorTexto(e.key);
    }
  }

  const borda = invalido
    ? "border-red-400 bg-red-50 focus:border-red-500 focus:ring-red-200"
    : "border-gray-200 bg-superficie hover:border-gray-300 focus:border-tinta focus:ring-[#FFD900]";

  return (
    <div ref={raiz} className={`relative ${compacto ? "inline-block min-w-[9rem]" : "w-full"} ${className}`}>
      <button
        id={idBotao}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={aberto}
        aria-controls={idLista}
        aria-activedescendant={aberto ? `${base}-${ativo}` : undefined}
        aria-invalid={invalido || undefined}
        aria-label={rotulo}
        disabled={disabled}
        onClick={() => (aberto ? setAberto(false) : abrir())}
        onKeyDown={aoTeclar}
        className={`flex w-full cursor-pointer items-center gap-2 rounded-lg border text-left text-sm transition-colors focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:border-gray-200 disabled:bg-gray-100 disabled:text-gray-500 ${
          compacto ? "h-9 px-3" : "h-[42px] px-3.5"
        } ${borda} ${aberto && !invalido ? "border-tinta ring-2 ring-[#FFD900]" : ""}`}
      >
        <span className={`min-w-0 flex-1 truncate ${vazio ? "text-gray-400" : "font-medium text-tinta"}`}>
          {atual?.rotulo ?? (valor || placeholder)}
        </span>
        <i
          aria-hidden="true"
          className={`bi bi-chevron-down shrink-0 text-gray-400 transition-transform duration-200 ${aberto ? "rotate-180 text-tinta" : ""}`}
        ></i>
      </button>

      {aberto && (
        <ul
          ref={lista}
          id={idLista}
          role="listbox"
          aria-labelledby={idBotao}
          className={`absolute left-0 z-30 max-h-[280px] min-w-full overflow-y-auto rounded-xl border border-gray-200 bg-superficie p-1.5 shadow-xl ring-1 ring-black/5 ${
            paraCima ? "bottom-full mb-1.5" : "top-full mt-1.5"
          }`}
        >
          {opcoes.map((opcao, indice) => {
            // "Selecione..." (valor "") nunca aparece como escolhido
            const selecionada = opcao.valor === valor && opcao.valor !== "";
            const destacada = indice === ativo;
            return (
              <li
                key={`${opcao.valor}-${indice}`}
                id={`${base}-${indice}`}
                data-indice={indice}
                role="option"
                aria-selected={selecionada}
                onMouseDown={(e) => e.preventDefault()}
                onMouseEnter={() => setAtivo(indice)}
                onClick={() => escolher(indice)}
                className={`flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-lg px-3 py-2 text-sm transition-colors ${
                  selecionada
                    ? `font-semibold text-tinta ${destacada ? "bg-[#FFD900]/35 dark:bg-gray-200" : "bg-[#FFD900]/20 dark:bg-gray-100"}`
                    : destacada
                      ? `bg-gray-100 ${opcao.valor === "" ? "text-gray-500" : "text-tinta"}`
                      : opcao.valor === ""
                        ? "text-gray-500"
                        : "text-tinta"
                }`}
              >
                <span className="min-w-0 flex-1 truncate">{opcao.rotulo}</span>
                <i
                  aria-hidden="true"
                  className={`bi bi-check-lg shrink-0 ${selecionada ? "text-tinta dark:text-ouro" : "invisible"}`}
                ></i>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
