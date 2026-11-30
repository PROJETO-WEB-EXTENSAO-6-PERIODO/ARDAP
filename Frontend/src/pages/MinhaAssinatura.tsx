import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CampoAssinatura } from "../components/CampoAssinatura";
import { Header } from "../components/Header";
import {
  apagarMinhaAssinatura,
  buscarMinhaAssinatura,
  salvarMinhaAssinatura,
} from "../services/assinaturas";

const botaoCls =
  "flex items-center justify-center gap-2 rounded-lg border-2 border-[#1A1A1A] px-6 py-3 text-sm font-medium text-[#1A1A1A] transition-all active:scale-95 disabled:opacity-60";

export function MinhaAssinatura() {
  const [salva, setSalva] = useState<string | null>(null);
  const [valor, setValor] = useState("");
  const [carregado, setCarregado] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [mensagem, setMensagem] = useState<{ tipo: "ok" | "erro"; texto: string } | null>(null);

  useEffect(() => {
    let ativo = true;
    buscarMinhaAssinatura()
      .then((imagem) => {
        if (!ativo) return;
        setSalva(imagem);
        setValor(imagem ?? "");
        setCarregado(true);
      })
      .catch(() => {
        if (!ativo) return;
        setMensagem({ tipo: "erro", texto: "Não foi possível carregar a sua assinatura." });
        setCarregado(true);
      });
    return () => {
      ativo = false;
    };
  }, []);

  async function executar(acao: () => Promise<void>, sucesso: string, novaSalva: string | null) {
    setOcupado(true);
    setMensagem(null);
    try {
      await acao();
      setSalva(novaSalva);
      setValor(novaSalva ?? "");
      setMensagem({ tipo: "ok", texto: sucesso });
    } catch {
      setMensagem({ tipo: "erro", texto: "Não foi possível concluir. Tente de novo." });
    } finally {
      setOcupado(false);
    }
  }

  const alterou = !!valor && valor !== salva;

  return (
    <div className="flex min-h-screen flex-col bg-[#EDF2FB]">
      <Header />
      <main className="mx-auto flex w-full max-w-3xl flex-grow flex-col gap-4 px-4 py-6 md:px-8 md:py-8">
        <nav aria-label="Navegação estrutural" className="flex items-center gap-2 text-sm text-gray-500">
          <Link to="/home" className="flex items-center gap-1 font-medium transition-colors hover:text-[#1A1A1A]">
            <i className="bi bi-house text-[16px]"></i>
            <span>Início</span>
          </Link>
          <span className="font-normal text-gray-400">&gt;</span>
          <span className="font-medium text-[#1A1A1A]">Minha assinatura</span>
        </nav>

        <section className="flex flex-col gap-4 rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
          <div>
            <h1 className="text-2xl font-bold leading-tight tracking-tight text-[#1A1A1A]">
              Minha assinatura
            </h1>
            <p className="mt-1 text-sm text-gray-600">
              Nos termos, o botão “Usar minha assinatura” preenche a assinatura da ARDAP com esta
              imagem. Trocar ou remover a assinatura aqui não altera os termos já assinados.
            </p>
          </div>

          {mensagem && (
            <div
              role={mensagem.tipo === "erro" ? "alert" : "status"}
              className={`rounded-xl border p-3 text-sm font-medium ${
                mensagem.tipo === "erro"
                  ? "border-red-300 bg-red-50 text-[#DC2626]"
                  : "border-green-300 bg-green-100 text-green-800"
              }`}
            >
              {mensagem.texto}
            </div>
          )}

          {!carregado ? (
            <p role="status" className="text-sm text-gray-500">Carregando...</p>
          ) : (
            <>
              <CampoAssinatura
                rotulo={salva ? "Assinatura salva" : "Desenhe a sua assinatura"}
                valor={valor}
                onChange={(v) => {
                  setMensagem(null);
                  setValor(v);
                }}
              />
              <div className="flex flex-col gap-3 sm:flex-row sm:justify-end">
                {salva && (
                  <button
                    type="button"
                    disabled={ocupado}
                    onClick={() => executar(apagarMinhaAssinatura, "Assinatura removida.", null)}
                    className={`${botaoCls} bg-white hover:bg-red-50 hover:text-red-700`}
                  >
                    <i className="bi bi-trash"></i>
                    Remover assinatura
                  </button>
                )}
                <button
                  type="button"
                  disabled={ocupado || !alterou}
                  onClick={() => executar(() => salvarMinhaAssinatura(valor), "Assinatura salva.", valor)}
                  className={`${botaoCls} bg-[#FFD900] font-bold hover:opacity-90`}
                >
                  <i className="bi bi-check2"></i>
                  {ocupado ? "Salvando..." : "Salvar assinatura"}
                </button>
              </div>
            </>
          )}
        </section>
      </main>
    </div>
  );
}
