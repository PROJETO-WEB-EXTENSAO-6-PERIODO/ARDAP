import { useRef, useState } from "react";
import { isAxiosError } from "axios";
import { useNavigate } from "react-router-dom";
import { api } from "../services/api";
import { Aviso } from "./Avisos";
import { Girando, botaoCls } from "./Botoes";

export function BotaoExcluir({
  rota,
  id,
  nome,
  voltarPara,
  descricao,
  aviso = "Registro excluído com sucesso!",
  disabled = false,
}: {
  rota: string;
  id: string;
  nome: string;
  voltarPara: string;
  descricao?: string;
  aviso?: string;
  disabled?: boolean;
}) {
  const navigate = useNavigate();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [excluindo, setExcluindo] = useState(false);
  const [erro, setErro] = useState("");

  function abrir() {
    setErro("");
    dialogRef.current?.showModal();
  }

  async function excluir() {
    setErro("");
    setExcluindo(true);
    try {
      await api.delete(`/${rota}/${id}`);
      navigate(voltarPara, { replace: true, state: { aviso } });
    } catch (e) {
      const detalhe = isAxiosError(e) ? e.response?.data?.detail : null;
      setErro(
        typeof detalhe === "string" ? detalhe : "Não foi possível excluir. Tente novamente.",
      );
      setExcluindo(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={abrir}
        disabled={disabled}
        className={botaoCls("perigo", "w-full sm:w-auto")}
      >
        <i aria-hidden="true" className="bi bi-trash3 transition-transform duration-300 group-hover/botao:-rotate-12"></i>
        Excluir
      </button>

      <dialog
        ref={dialogRef}
        aria-labelledby="titulo-excluir"
        onCancel={(e) => {
          if (excluindo) e.preventDefault();
        }}
        className="m-auto w-[calc(100%-2rem)] max-w-md rounded-3xl bg-superficie p-7 text-tinta shadow-2xl backdrop:bg-black/50 backdrop:backdrop-blur-sm"
      >
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 text-xl text-red-600">
          <i aria-hidden="true" className="bi bi-trash3"></i>
        </span>
        <h2 id="titulo-excluir" className="mt-4 text-lg font-bold">
          Excluir {nome}?
        </h2>
        <p className="mt-1.5 text-sm leading-relaxed text-gray-600">
          {descricao} Esta ação não pode ser desfeita.
        </p>
        {erro && (
          <Aviso tipo="erro" titulo="Não foi possível excluir" className="mt-4">
            {erro}
          </Aviso>
        )}
        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            disabled={excluindo}
            className={botaoCls("secundario")}
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={() => void excluir()}
            disabled={excluindo}
            className={botaoCls("perigoSolido")}
          >
            {excluindo ? (
              <>
                <Girando claro />
                Excluindo...
              </>
            ) : (
              "Sim, excluir"
            )}
          </button>
        </div>
      </dialog>
    </>
  );
}
