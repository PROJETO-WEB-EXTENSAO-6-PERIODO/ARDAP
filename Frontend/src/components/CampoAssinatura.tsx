import { useEffect, useState } from "react";
import { ErroCampo } from "./Avisos";
import { FotoAnimal } from "./FotoAnimal";
import { QuadroAssinatura } from "./QuadroAssinatura";
import {
  buscarMinhaAssinatura,
  ehDesenhoNovo,
  salvarMinhaAssinatura,
} from "../services/assinaturas";

const botaoCls =
  "inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-superficie px-3 py-1.5 text-xs font-semibold text-tinta transition-colors hover:bg-gray-50 disabled:opacity-60";

/**
 * Mostra uma assinatura: a imagem (desenhada agora ou ja salva) ou, nos
 * termos antigos, o nome que foi digitado.
 */
export function VerAssinatura({
  valor,
  url,
  descricao,
}: {
  valor: string | null;
  url: string | null;
  descricao: string;
}) {
  const src = valor && ehDesenhoNovo(valor) ? valor : url;
  if (src) {
    return (
      <FotoAnimal
        src={src}
        alt={descricao}
        className="max-h-full max-w-full object-contain"
        fallback={<span className="text-xs text-gray-400">Não foi possível carregar a assinatura.</span>}
      />
    );
  }
  if (!valor) return <span className="text-sm text-gray-400">Não assinado</span>;
  return (
    <span className="flex flex-col items-center gap-1 text-center">
      <span className="text-lg italic text-tinta">{valor}</span>
      <span className="text-xs text-gray-400">Assinatura antiga, digitada no sistema</span>
    </span>
  );
}

/**
 * Campo de assinatura do formulario.
 *
 * `valor` e o que vai para a API: "" (sem assinatura), a data URL de uma
 * assinatura desenhada agora, ou o valor ja salvo no termo (mantido como esta).
 * Com `funcionario`, oferece a assinatura salva do usuario logado.
 */
export function CampoAssinatura({
  rotulo,
  valor,
  onChange,
  urlSalva = null,
  obrigatorio = false,
  invalido = false,
  funcionario = false,
}: {
  rotulo: string;
  valor: string;
  onChange: (valor: string) => void;
  urlSalva?: string | null;
  obrigatorio?: boolean;
  invalido?: boolean;
  funcionario?: boolean;
}) {
  const [doQuadro, setDoQuadro] = useState("");
  const [versaoQuadro, setVersaoQuadro] = useState(0);
  const [valorAnterior, setValorAnterior] = useState(valor);
  const [minha, setMinha] = useState<string | null>(null);
  const [salvandoMinha, setSalvandoMinha] = useState(false);
  const [aviso, setAviso] = useState("");

  // Valor apagado (Limpar, Assinar novamente ou formulario reiniciado): quadro novo.
  if (valor !== valorAnterior) {
    setValorAnterior(valor);
    if (!valor) setVersaoQuadro((v) => v + 1);
  }

  useEffect(() => {
    if (!funcionario) return;
    let ativo = true;
    buscarMinhaAssinatura()
      .then((imagem) => {
        if (ativo) setMinha(imagem);
      })
      .catch(() => {});
    return () => {
      ativo = false;
    };
  }, [funcionario]);

  const mostrandoQuadro = !valor || valor === doQuadro;
  const desenhouAgora = !!valor && valor === doQuadro;

  function desenhou(dataUrl: string) {
    setAviso("");
    setDoQuadro(dataUrl);
    onChange(dataUrl);
  }

  function usarMinha() {
    if (!minha) return;
    setAviso("");
    onChange(minha);
  }

  async function salvarComoMinha() {
    setSalvandoMinha(true);
    setAviso("");
    try {
      await salvarMinhaAssinatura(valor);
      setMinha(valor);
      setAviso("Assinatura salva. Nos próximos termos, use o botão “Usar minha assinatura”.");
    } catch {
      setAviso("Não foi possível salvar a sua assinatura. Tente de novo.");
    } finally {
      setSalvandoMinha(false);
    }
  }

  return (
    <div
      className={`flex flex-col gap-2 rounded-2xl border p-3 transition-colors ${
        valor ? "border-green-200 bg-green-50/40 dark:border-green-500/30 dark:bg-green-500/5" : invalido ? "border-red-200" : "border-borda-leve"
      }`}
    >
      <div className="flex items-center justify-between gap-2 px-1">
        <span className="flex items-center gap-2 text-sm font-semibold text-tinta">
          <i aria-hidden="true" className="bi bi-pen text-suave"></i>
          {rotulo} {obrigatorio && <span className="font-bold text-erro">*</span>}
        </span>
        {valor ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-green-600 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
            <i aria-hidden="true" className="bi bi-patch-check-fill"></i>
            Assinado
          </span>
        ) : (
          <span className="rounded-full bg-[#F1F1EE] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-suave">
            Pendente
          </span>
        )}
      </div>

      {mostrandoQuadro ? (
        <QuadroAssinatura key={versaoQuadro} onChange={desenhou} invalido={invalido} />
      ) : (
        <div className="forcar-claro flex h-48 w-full items-center justify-center rounded-xl border border-gray-300 bg-superficie p-3">
          <VerAssinatura valor={valor} url={urlSalva} descricao={rotulo} />
        </div>
      )}

      <div className="flex flex-wrap items-center justify-end gap-2">
        {funcionario && minha && valor !== minha && (
          <button type="button" onClick={usarMinha} className={botaoCls}>
            <i className="bi bi-person-check text-[14px]"></i>
            Usar minha assinatura
          </button>
        )}
        {funcionario && desenhouAgora && (
          <button type="button" onClick={salvarComoMinha} disabled={salvandoMinha} className={botaoCls}>
            <i className="bi bi-bookmark text-[14px]"></i>
            {salvandoMinha ? "Salvando..." : "Salvar como minha assinatura"}
          </button>
        )}
        {valor && (
          <button type="button" onClick={() => onChange("")} className={botaoCls}>
            <i className={`bi ${mostrandoQuadro ? "bi-eraser" : "bi-pencil"} text-[14px]`}></i>
            {mostrandoQuadro ? "Limpar" : "Assinar novamente"}
          </button>
        )}
      </div>

      {aviso && <p className="text-xs text-gray-600">{aviso}</p>}
      {invalido && <ErroCampo />}
    </div>
  );
}
