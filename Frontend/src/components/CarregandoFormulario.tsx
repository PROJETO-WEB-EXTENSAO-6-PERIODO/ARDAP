import { Link } from "react-router-dom";
import { Aviso } from "./Avisos";
import { Header } from "./Header";

export function CarregandoFormulario({ erro, voltarPara }: { erro: string; voltarPara: string }) {
  return (
    <div className="flex min-h-screen flex-col bg-pagina-azul">
      <Header />
      <main className="mx-auto flex w-full max-w-7xl flex-grow flex-col gap-4 px-4 py-8 md:px-8">
        {erro ? (
          <>
            <Aviso tipo="erro" titulo={null}>{erro}</Aviso>
            <Link to={voltarPara} className="text-sm font-semibold hover:underline">
              Voltar
            </Link>
          </>
        ) : (
          <p role="status" className="text-sm text-gray-500">
            Carregando registro...
          </p>
        )}
      </main>
    </div>
  );
}
