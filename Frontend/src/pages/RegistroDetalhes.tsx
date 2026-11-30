import { useEffect, useState } from "react";
import { isAxiosError } from "axios";
import { Link, useParams } from "react-router-dom";
import { AnexosHipossuficiencia } from "../components/AnexosHipossuficiencia";
import { Autorias } from "../components/Autoria";
import { VerAssinatura } from "../components/CampoAssinatura";
import { FotoRegistro } from "../components/FotoRegistro";
import { Header } from "../components/Header";
import { api } from "../services/api";
import { FUNDO_ESPECIE } from "../services/especies";
import {
  detalhesDoAnimal,
  grupoEspecie,
  nomeDoRegistro,
  type Item,
  type ModuloRegistro,
  type Registro,
} from "../services/registros";

function Campo({ item }: { item: Item }) {
  if ("assinatura" in item) {
    return (
      <div className="flex min-w-0 flex-col gap-1 sm:col-span-2">
        <dt className="text-xs font-semibold text-gray-500">{item.label}</dt>
        <dd className="forcar-claro flex h-32 items-center justify-center rounded-xl border border-gray-200 bg-superficie p-2">
          <VerAssinatura valor={item.assinatura} url={item.url} descricao={item.label} />
        </dd>
      </div>
    );
  }
  const resposta = "resposta" in item;
  return (
    <div className="flex min-w-0 flex-col items-start gap-1">
      <dt className="text-xs font-semibold text-gray-500">{item.label}</dt>
      {resposta ? (
        <dd
          className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
            item.resposta ? "bg-solido text-sobre-solido" : "bg-gray-200 text-gray-600"
          }`}
        >
          {item.resposta ? "Sim" : "Não"}
        </dd>
      ) : (
        <dd
          className={`max-w-full whitespace-pre-wrap break-words text-sm ${
            item.texto ? "font-medium text-tinta" : "text-gray-400"
          }`}
        >
          {item.texto || "Não informado"}
        </dd>
      )}
    </div>
  );
}

function Detalhes({ modulo, registro }: { modulo: ModuloRegistro; registro: Registro }) {
  const pessoa = modulo.pessoa(registro);

  return (
    <>
      <section className="flex flex-col gap-5 rounded-2xl border border-gray-100 bg-superficie p-6 shadow-sm sm:flex-row sm:items-center">
        <div className={`flex h-36 w-36 shrink-0 items-center justify-center overflow-hidden rounded-xl text-6xl ${modulo.temAnimal ? FUNDO_ESPECIE[grupoEspecie(registro)] : "fundo-hipossuficiencia"}`}>
          <FotoRegistro modulo={modulo} registro={registro} />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm text-gray-500">
            {modulo.titulo} • Registro nº {registro.id}
          </p>
          <h1 className="mt-1 break-words text-2xl font-bold leading-tight tracking-tight text-tinta">
            {modulo.temAnimal ? nomeDoRegistro(registro) : pessoa.nome}
          </h1>
          {modulo.temAnimal ? (
            <>
              <p className="text-sm text-gray-600">{detalhesDoAnimal(registro)}</p>
              <p className="mt-2 break-words text-sm text-tinta">
                {pessoa.label}: <strong>{pessoa.nome}</strong>
              </p>
            </>
          ) : (
            <p className="text-sm text-gray-600">{pessoa.label}</p>
          )}
          <div className="mt-2">
            <Autorias registro={registro} />
          </div>
        </div>
        <Link
          to={`/${modulo.rota}/${registro.id}/editar`}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-[#FFD900] px-5 py-2.5 text-sm font-bold text-sobre-ouro transition-all hover:opacity-90 active:scale-95"
        >
          <i aria-hidden="true" className="bi bi-pencil"></i>
          Editar
        </Link>
        {registro.animal && (
          <Link
            to={`/animais/${registro.animal.id}`}
            className="inline-flex shrink-0 items-center justify-center rounded-lg bg-solido px-5 py-2.5 text-sm font-semibold text-sobre-solido transition-all active:scale-95"
          >
            Ver ficha do animal
          </Link>
        )}
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {modulo.secoes(registro).map((secao) => (
          <article
            key={secao.titulo}
            className="flex h-full flex-col gap-5 rounded-2xl border border-gray-100 bg-superficie p-6 shadow-sm"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-gray-100 text-[22px] text-gray-600">
                <i aria-hidden="true" className={`bi ${secao.icone}`}></i>
              </div>
              <h2 className="text-lg font-bold text-tinta">{secao.titulo}</h2>
            </div>
            <dl className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              {secao.itens.map((item) => (
                <Campo key={item.label} item={item} />
              ))}
            </dl>
          </article>
        ))}
      </div>

      {modulo.rota === "hipossuficiencias" && <AnexosHipossuficiencia registro={registro} />}
    </>
  );
}

export function RegistroDetalhes({ modulo }: { modulo: ModuloRegistro }) {
  const { id } = useParams();
  const [registro, setRegistro] = useState<Registro | null>(null);
  const [erro, setErro] = useState("");

  useEffect(() => {
    let ativo = true;
    window.scrollTo({ top: 0 });
    api
      .get<Registro>(`/${modulo.rota}/${id}`)
      .then(({ data }) => {
        if (!ativo) return;
        setErro("");
        setRegistro(data);
      })
      .catch((e) => {
        if (!ativo) return;
        setRegistro(null);
        setErro(
          isAxiosError(e) && e.response?.status === 404
            ? "Registro não encontrado."
            : "Não foi possível carregar o registro.",
        );
      });
    return () => {
      ativo = false;
    };
  }, [id, modulo.rota]);

  return (
    <div className="flex min-h-screen flex-col bg-pagina">
      <Header />
      <main className="mx-auto flex w-full max-w-7xl flex-grow flex-col gap-6 px-4 py-6 md:px-8 md:py-8">
        <nav
          aria-label="Navegação estrutural"
          className="flex items-center gap-2 text-sm text-gray-500"
        >
          <Link
            to={`/${modulo.rota}/registros`}
            className="font-medium transition-colors hover:text-tinta"
          >
            <i aria-hidden="true" className="bi bi-arrow-left"></i> {modulo.titulo}
          </Link>
          <span className="text-gray-400">&gt;</span>
          <span className="font-medium text-tinta">Registro</span>
        </nav>

        {erro && (
          <div
            role="alert"
            className="rounded-xl border border-red-300 bg-red-50 p-4 text-sm font-medium text-erro"
          >
            {erro}
          </div>
        )}
        {!registro && !erro && (
          <p role="status" className="text-sm text-gray-500">
            Carregando...
          </p>
        )}
        {registro && <Detalhes modulo={modulo} registro={registro} />}
      </main>
    </div>
  );
}
