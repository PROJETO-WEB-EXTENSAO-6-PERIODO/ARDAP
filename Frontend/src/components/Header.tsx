import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Gaveta, MenuRegistros, useMenu } from "./MenuRegistros";
import { useAuth } from "../context/AuthContext";
import { MODULOS_REGISTRO } from "../services/registros";
import { useTema } from "../services/tema";

interface ItemMenu {
  rotulo: string;
  icone: string;
  para: string;
  /** a pagina atual pertence a este item */
  ativo: (caminho: string) => boolean;
  admin?: boolean;
}

const FORMULARIOS = ["/supatas", "/castracoes", "/cirurgias", "/eutanasias", "/hipossuficiencias", "/relatorios"];

const ehRegistro = (c: string) =>
  MODULOS_REGISTRO.some((m) => c.startsWith(`/${m.rota}/`) && m.rota !== "adocoes");

const ITENS: ItemMenu[] = [
  { rotulo: "Início", icone: "bi-house-door", para: "/home", ativo: (c) => c === "/home" },
  {
    rotulo: "Módulos",
    icone: "bi-grid",
    para: "/modulos",
    ativo: (c) => c === "/modulos" || (FORMULARIOS.some((f) => c === f) && !ehRegistro(c)),
  },
  { rotulo: "Animais", icone: "bi-clipboard2-heart", para: "/animais/cadastrados", ativo: (c) => c.startsWith("/animais") },
  { rotulo: "Adoções", icone: "bi-house-heart", para: "/adocoes/registradas", ativo: (c) => c.startsWith("/adocoes") },
  { rotulo: "Usuários", icone: "bi-people", para: "/usuarios", ativo: (c) => c.startsWith("/usuarios"), admin: true },
  { rotulo: "Divulgação", icone: "bi-stars", para: "/ia/prioridade", ativo: (c) => c.startsWith("/ia") },
];

const link =
  "inline-flex cursor-pointer items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-tinta";
const linkInativo = "text-suave hover:bg-[#F6F6F3] hover:text-tinta";
const linkAtivo = "bg-[#FFD900] text-sobre-ouro shadow-sm";

function MenuUsuario() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { aberto, setAberto, raiz, botao, aoTeclar } = useMenu<HTMLButtonElement>();
  const iniciais = (user?.firstName ?? "U").slice(0, 2).toUpperCase();
  const papel = user?.role === "admin" ? "Administrador" : "Funcionário";

  function sair() {
    logout();
    navigate("/login", { replace: true });
  }

  return (
    <div ref={raiz} className="relative" onKeyDown={aoTeclar}>
      <button
        ref={botao}
        type="button"
        aria-expanded={aberto}
        aria-label="Menu da conta"
        onClick={() => setAberto(!aberto)}
        className="flex cursor-pointer items-center gap-2.5 rounded-full py-1 pl-1 pr-2 transition-colors hover:bg-[#F6F6F3] lg:pr-3"
      >
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-solido text-xs font-bold text-sobre-solido ring-2 ring-[#FFD900] ring-offset-2 ring-offset-superficie">
          {iniciais}
        </span>
        <span className="hidden flex-col items-start leading-tight lg:flex">
          <span className="text-sm font-semibold text-tinta">{user?.firstName}</span>
          <span className="text-[11px] text-suave">{papel}</span>
        </span>
        <i aria-hidden="true" className={`bi bi-chevron-down hidden text-[10px] text-suave transition-transform lg:block ${aberto ? "rotate-180" : ""}`}></i>
      </button>

      {aberto && (
        <Gaveta largura="w-60" alinhar="right-0">
          <div className="flex items-center gap-3 px-3 py-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-solido text-xs font-bold text-sobre-solido">
              {iniciais}
            </span>
            <span className="min-w-0 leading-tight">
              <span className="block truncate text-sm font-bold text-tinta">{user?.firstName}</span>
              <span className="mt-0.5 inline-block rounded-full bg-[#FFD900] px-2 py-0.5 text-[10px] font-bold text-sobre-ouro">{papel}</span>
            </span>
          </div>
          <div className="my-1 h-px bg-borda-leve"></div>
          <Link
            to="/minha-assinatura"
            onClick={() => setAberto(false)}
            className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-tinta hover:bg-[#F6F6F3]"
          >
            <i aria-hidden="true" className="bi bi-pen text-suave"></i>
            Minha assinatura
          </Link>
          <button
            type="button"
            onClick={sair}
            className="flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2 text-left text-sm font-medium text-red-700 hover:bg-red-50"
          >
            <i aria-hidden="true" className="bi bi-box-arrow-right"></i>
            Sair
          </button>
        </Gaveta>
      )}
    </div>
  );
}

export function Header() {
  const { user } = useAuth();
  const { tema, alternar } = useTema();
  const { pathname } = useLocation();
  const [menuMovel, setMenuMovel] = useState(false);

  // troca de pagina fecha o menu do celular
  useEffect(() => setMenuMovel(false), [pathname]);

  const itens = ITENS.filter((i) => !i.admin || user?.role === "admin");
  const registrosAtivo = ehRegistro(pathname);
  const classe = (ativo: boolean) => `${link} ${ativo ? linkAtivo : linkInativo}`;

  return (
    <header className="sticky top-0 z-50 w-full border-b border-borda-leve bg-superficie/90 backdrop-blur-md print:hidden">
      <div className="mx-auto flex h-16 w-full max-w-[1400px] items-center gap-4 px-4 md:px-8">
        <Link to="/home" className="flex shrink-0 items-center gap-2.5" aria-label="ARDAP, ir para o início">
          <img src="/logo-ardap.png" alt="" className="h-10 w-10 rounded-xl object-cover shadow-sm" />
          <span className="hidden leading-tight sm:block">
            <span className="block text-base font-extrabold tracking-tight text-tinta">ARDAP</span>
            <span className="block text-[11px] text-suave">Gestão interna</span>
          </span>
        </Link>

        <nav aria-label="Principal" className="hidden flex-1 items-center justify-center gap-1.5 lg:flex">
          {itens.slice(0, 4).map((i) => (
            <Link key={i.para} to={i.para} aria-current={i.ativo(pathname) ? "page" : undefined} className={classe(i.ativo(pathname))}>
              <i aria-hidden="true" className={`bi ${i.icone}`}></i>
              {i.rotulo}
            </Link>
          ))}
          <MenuRegistros classe={classe(registrosAtivo)} ativo={registrosAtivo} />
          {itens.slice(4).map((i) => (
            <Link key={i.para} to={i.para} aria-current={i.ativo(pathname) ? "page" : undefined} className={classe(i.ativo(pathname))}>
              <i aria-hidden="true" className={`bi ${i.icone}`}></i>
              {i.rotulo}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex shrink-0 items-center gap-1.5 lg:ml-0">
          <button
            type="button"
            onClick={alternar}
            title={tema === "escuro" ? "Usar tema claro" : "Usar tema escuro"}
            aria-label={tema === "escuro" ? "Usar tema claro" : "Usar tema escuro"}
            className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl text-suave transition-colors hover:bg-[#F6F6F3] hover:text-tinta"
          >
            <i className={`bi ${tema === "escuro" ? "bi-sun" : "bi-moon-stars"} text-lg`}></i>
          </button>
          <span aria-hidden="true" className="mx-1 hidden h-7 w-px bg-borda-leve lg:block"></span>
          <MenuUsuario />
          <button
            type="button"
            onClick={() => setMenuMovel(!menuMovel)}
            aria-expanded={menuMovel}
            aria-label="Abrir menu"
            className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl text-tinta transition-colors hover:bg-[#F6F6F3] lg:hidden"
          >
            <i aria-hidden="true" className={`bi ${menuMovel ? "bi-x-lg" : "bi-list"} text-xl`}></i>
          </button>
        </div>
      </div>

      {menuMovel && (
        <nav aria-label="Principal" className="border-t border-borda-leve bg-superficie px-4 pb-4 pt-2 lg:hidden">
          <ul className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
            {itens.map((i) => (
              <li key={i.para}>
                <Link to={i.para} className={`${classe(i.ativo(pathname))} w-full`}>
                  <i aria-hidden="true" className={`bi ${i.icone}`}></i>
                  {i.rotulo}
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-3 px-1 text-[10px] font-bold uppercase tracking-wider text-suave">Registros</p>
          <ul className="mt-1 grid grid-cols-2 gap-1.5 sm:grid-cols-3">
            {MODULOS_REGISTRO.map((m) => (
              <li key={m.rota}>
                <Link to={`/${m.rota}/registros`} className={`${classe(pathname.startsWith(`/${m.rota}/`))} w-full`}>
                  <i aria-hidden="true" className={`bi ${m.icone}`}></i>
                  {m.titulo}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </header>
  );
}
