import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Header } from "../components/Header";
import { datasDoPreset, type ChaveModulo, type Painel } from "../components/painel/dados";
import { api } from "../services/api";

interface Modulo {
  titulo: string;
  descricao: string;
  icone: string;
  etiqueta: string;
  novo?: { rota: string; rotulo: string };
  lista?: { rota: string; rotulo: string };
  chave?: ChaveModulo;
  urgente?: boolean;
}

const MODULOS: Modulo[] = [
  {
    titulo: "Animais",
    descricao: "Cadastro, fotos e histórico dos animais abrigados.",
    icone: "bi-clipboard2-heart",
    etiqueta: "Cadastro e histórico",
    chave: "animais",
    novo: { rota: "/animais", rotulo: "Cadastrar" },
    lista: { rota: "/animais/cadastrados", rotulo: "Ver animais" },
  },
  {
    titulo: "SUPATAS",
    descricao: "Resgates encaminhados pela prefeitura e entrada no abrigo.",
    icone: "bi-truck",
    etiqueta: "Resgate e entrada",
    chave: "supatas",
    urgente: true,
    novo: { rota: "/supatas", rotulo: "Novo resgate" },
    lista: { rota: "/supatas/registros", rotulo: "Ver resgates" },
  },
  {
    titulo: "Adoções",
    descricao: "Questionário, termo de adoção responsável e assinaturas.",
    icone: "bi-house-heart",
    etiqueta: "Guarda responsável",
    chave: "adocoes",
    novo: { rota: "/adocoes", rotulo: "Nova adoção" },
    lista: { rota: "/adocoes/registradas", rotulo: "Ver adoções" },
  },
  {
    titulo: "Castração",
    descricao: "Termos de castração e controle populacional.",
    icone: "bi-scissors",
    etiqueta: "Controle populacional",
    chave: "castracoes",
    novo: { rota: "/castracoes", rotulo: "Nova castração" },
    lista: { rota: "/castracoes/registros", rotulo: "Ver termos" },
  },
  {
    titulo: "Cirurgias",
    descricao: "Autorização e registro de procedimentos cirúrgicos.",
    icone: "bi-bandaid",
    etiqueta: "Procedimentos clínicos",
    chave: "cirurgias",
    novo: { rota: "/cirurgias", rotulo: "Nova cirurgia" },
    lista: { rota: "/cirurgias/registros", rotulo: "Ver termos" },
  },
  {
    titulo: "Hipossuficiência",
    descricao: "Declarações de hipossuficiência econômica com anexos.",
    icone: "bi-file-earmark-person",
    etiqueta: "Socioeconômico",
    chave: "hipossuficiencia",
    novo: { rota: "/hipossuficiencias", rotulo: "Nova declaração" },
    lista: { rota: "/hipossuficiencias/registros", rotulo: "Ver declarações" },
  },
  {
    titulo: "Eutanásia",
    descricao: "Termos de consentimento para eutanásia.",
    icone: "bi-shield-plus",
    etiqueta: "Consentimento",
    chave: "eutanasia",
    novo: { rota: "/eutanasias", rotulo: "Novo termo" },
    lista: { rota: "/eutanasias/registros", rotulo: "Ver termos" },
  },
  {
    titulo: "Relatórios",
    descricao: "Prestação de contas por período, em PDF e Google Sheets.",
    icone: "bi-file-earmark-bar-graph",
    etiqueta: "Prestação de contas",
    lista: { rota: "/relatorios", rotulo: "Gerar relatório" },
  },
];

function numero(valor: number) {
  return new Intl.NumberFormat("pt-BR").format(valor);
}

function semAcento(texto: string) {
  return texto.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

interface Numeros {
  total: Painel["totais"] | null;
  recentes: Painel["totais"] | null;
  abrigo: number | null;
}

function CartaoModulo({ modulo, numeros, carregando }: { modulo: Modulo; numeros: Numeros; carregando: boolean }) {
  const total = modulo.chave ? numeros.total?.[modulo.chave] : undefined;
  const recentes = modulo.chave ? numeros.recentes?.[modulo.chave] : undefined;
  const principal = modulo.novo ?? modulo.lista;

  return (
    <article className="group relative flex flex-col overflow-hidden rounded-2xl border border-gray-100 bg-superficie p-5 shadow-sm transition-all duration-200 hover:-translate-y-1 hover:border-[#FFD900] hover:shadow-lg">
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-[#FFD900]/20 opacity-0 blur-2xl transition-opacity duration-300 group-hover:opacity-100"
      ></span>

      <div className="relative flex items-start justify-between gap-3">
        <span
          className="flex h-12 w-12 items-center justify-center rounded-xl border border-gray-200 bg-gray-100 text-[22px] text-tinta transition-all duration-200 group-hover:scale-105 group-hover:border-[#FFD900] group-hover:bg-[#FFD900] group-hover:text-[#1A1A1A] group-hover:shadow-md"
        >
          <i className={`bi ${modulo.icone}`}></i>
        </span>
        <span className="rounded-full bg-[#FFD900] px-2.5 py-1 text-[11px] font-semibold text-sobre-ouro">
          {modulo.etiqueta}
        </span>
      </div>

      <div className="relative mt-4 flex-1">
        <h3 className="flex items-center gap-2 text-lg font-bold text-tinta">
          {modulo.titulo}
          {modulo.urgente && (
            <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-red-700">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-red-500"></span>
              Urgente
            </span>
          )}
        </h3>
        <p className="mt-1 text-sm leading-snug text-gray-500">{modulo.descricao}</p>
      </div>

      {modulo.chave && (
        <div className="relative mt-4 flex items-end justify-between gap-3 border-t border-gray-100 pt-4">
          <div>
            <p className="text-3xl font-bold leading-none text-tinta">
              {carregando ? <span className="inline-block h-7 w-10 animate-pulse rounded bg-gray-100 align-middle"></span> : total === undefined ? "—" : numero(total)}
            </p>
            <p className="mt-1 text-xs text-gray-500">
              {modulo.chave === "animais" ? "animais cadastrados" : "registros no total"}
            </p>
          </div>
          {!carregando && (
            <div className="text-right text-xs">
              {modulo.chave === "animais" && numeros.abrigo !== null ? (
                <p className="font-semibold text-tinta">{numero(numeros.abrigo)} no abrigo agora</p>
              ) : null}
              {recentes !== undefined && (
                <p className={recentes > 0 ? "font-semibold text-tinta" : "text-gray-400"}>
                  {recentes > 0 ? `+${numero(recentes)}` : "Nenhum"} nos últimos 30 dias
                </p>
              )}
            </div>
          )}
        </div>
      )}

      <div className="relative mt-4 flex flex-col gap-2">
        {principal && (
          <Link
            to={principal.rota}
            className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-solido px-3 py-2.5 text-sm font-semibold text-sobre-solido transition-all hover:opacity-90 active:scale-[0.98]"
          >
            <i className={`bi ${modulo.novo ? "bi-plus-lg" : "bi-arrow-right"}`}></i>
            {principal.rotulo}
          </Link>
        )}
        {modulo.novo && modulo.lista && (
          <Link
            to={modulo.lista.rota}
            className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-gray-200 px-3 py-2 text-sm font-semibold text-tinta transition-colors hover:bg-gray-50"
          >
            {modulo.lista.rotulo}
            <i className="bi bi-arrow-right transition-transform group-hover:translate-x-0.5"></i>
          </Link>
        )}
      </div>
    </article>
  );
}

export function Modulos() {
  const [numeros, setNumeros] = useState<Numeros>({ total: null, recentes: null, abrigo: null });
  const [carregando, setCarregando] = useState(true);
  const [busca, setBusca] = useState("");

  useEffect(() => {
    const { inicio, fim } = datasDoPreset("30d");
    Promise.allSettled([
      api.get<Painel>("/relatorios/painel"),
      api.get<Painel>(`/relatorios/painel?inicio=${inicio}&fim=${fim}`),
    ]).then(([tudo, mes]) => {
      setNumeros({
        total: tudo.status === "fulfilled" ? tudo.value.data.totais : null,
        abrigo: tudo.status === "fulfilled" ? tudo.value.data.abrigo.total : null,
        recentes: mes.status === "fulfilled" ? mes.value.data.totais : null,
      });
      setCarregando(false);
    });
  }, []);

  const visiveis = useMemo(() => {
    const termo = semAcento(busca.trim());
    if (!termo) return MODULOS;
    return MODULOS.filter((m) => semAcento(`${m.titulo} ${m.descricao} ${m.etiqueta}`).includes(termo));
  }, [busca]);

  const totalGeral = numeros.total ? Object.values(numeros.total).reduce((s, v) => s + v, 0) : null;
  const totalRecente = numeros.recentes ? Object.values(numeros.recentes).reduce((s, v) => s + v, 0) : null;

  return (
    <div className="flex min-h-screen flex-col bg-pagina">
      <Header />

      <main className="flex w-full flex-1 flex-col gap-6 px-4 py-6 md:px-6">
        <section className="relative overflow-hidden rounded-3xl bg-superficie-alta p-6 shadow-xl md:p-8 dark:border dark:border-borda">
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -right-20 -top-28 h-72 w-72 rounded-full bg-[#FFD900]/15 blur-3xl"
          ></span>
          <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-xl">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFD900] px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[#1A1A1A]">
                <i className="bi bi-grid-1x2"></i>
                Módulos
              </span>
              <h1 className="mt-3 text-3xl font-bold leading-tight tracking-tight text-white">
                O que vamos registrar hoje?
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-white/60">
                Abra um formulário novo ou consulte os registros de cada módulo de atendimento.
              </p>
            </div>
            <div className="flex gap-8">
              <div>
                <p className="text-3xl font-bold text-[#FFD900]">{totalGeral === null ? "—" : numero(totalGeral)}</p>
                <p className="text-xs text-white/60">registros no total</p>
              </div>
              <div>
                <p className="text-3xl font-bold text-[#FFD900]">{totalRecente === null ? "—" : numero(totalRecente)}</p>
                <p className="text-xs text-white/60">nos últimos 30 dias</p>
              </div>
            </div>
          </div>

          <label className="relative mt-6 block">
            <span className="sr-only">Buscar módulo</span>
            <i className="bi bi-search pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-white/50"></i>
            <input
              type="search"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Buscar módulo: adoção, castração, relatório..."
              className="w-full rounded-xl border border-white/10 bg-white/10 py-3 pl-11 pr-4 text-sm text-white placeholder:text-white/40 focus:border-[#FFD900] focus:outline-none focus:ring-2 focus:ring-[#FFD900]/40"
            />
          </label>
        </section>

        {visiveis.length === 0 && (
          <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-gray-300 bg-superficie p-12 text-center">
            <i className="bi bi-search text-2xl text-gray-400"></i>
            <p className="text-sm text-gray-500">Nenhum módulo encontrado para “{busca}”.</p>
            <button
              type="button"
              onClick={() => setBusca("")}
              className="mt-1 cursor-pointer text-sm font-semibold text-tinta underline-offset-2 hover:underline"
            >
              Limpar busca
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
          {visiveis.map((m) => (
            <CartaoModulo key={m.titulo} modulo={m} numeros={numeros} carregando={carregando} />
          ))}
        </div>
      </main>
    </div>
  );
}
