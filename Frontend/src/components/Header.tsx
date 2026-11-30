import { useNavigate } from "react-router-dom";
import { MenuRegistros } from "./MenuRegistros";
import { useAuth } from "../context/AuthContext";
import { useTema } from "../services/tema";

export function Header() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { tema, alternar } = useTema();

  function handleLogout() {
    logout();
    navigate("/login", { replace: true });
  }

  const initials = (user?.firstName ?? "U").slice(0, 2).toUpperCase();

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-superficie shadow-sm dark:border-borda">
      <div className="flex w-full items-center px-4 py-3 md:px-6">
        <button
          onClick={() => navigate("/home")}
          className="flex shrink-0 items-center"
        >
          <img
            src="/logo-ardap.png"
            alt="ARDAP"
            className="h-10 w-10 rounded-lg object-cover"
          />
          {/* <span className="text-left">
            <span className="block text-lg font-bold tracking-tight">
              ARDAP | Gestão Interna
            </span>
            <span className="-mt-1 hidden text-xs text-gray-500 sm:block">
              Recanto dos Animais em Perigo • Paulo Afonso/BA
            </span>
          </span> */}
        </button>

        <div className="flex flex-1 justify-center gap-4">
          <button
            onClick={() => navigate("/home")}
            className="cursor-pointer text-sm font-semibold text-tinta transition-colors hover:text-gray-600 "
          >
            Início
          </button>

          <button
            onClick={() => navigate("/modulos")}
            className="cursor-pointer text-sm font-semibold text-tinta transition-colors hover:text-gray-600 "
          >
            Módulos
          </button>

          <button
            onClick={() => navigate("/animais/cadastrados")}
            className="cursor-pointer text-sm font-semibold text-tinta transition-colors hover:text-gray-600 "
          >
            Animais
          </button>

          <button
            onClick={() => navigate("/adocoes/registradas")}
            className="cursor-pointer text-sm font-semibold text-tinta transition-colors hover:text-gray-600 "
          >
            Adoções
          </button>

          <MenuRegistros />

          {user?.role === "admin" && (
            <button
              onClick={() => navigate("/usuarios")}
              className="cursor-pointer text-sm font-semibold text-tinta transition-colors hover:text-gray-600 "
            >
              Usuários
            </button>
          )}

          <button
            onClick={() => navigate("/ia/prioridade")}
            className="inline-flex cursor-pointer items-center gap-1 text-sm font-semibold text-tinta transition-colors hover:text-gray-600 "
          >
            <i aria-hidden="true" className="bi bi-stars"></i>
            Divulgação
          </button>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            onClick={() => navigate("/minha-assinatura")}
            title="Minha assinatura"
            className="flex cursor-pointer items-center gap-2 border-l border-gray-200 pl-3 text-left transition-opacity hover:opacity-80"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-solido text-xs font-bold text-sobre-solido">
              {initials}
            </span>
            <span className="hidden flex-col items-start leading-tight lg:flex">
              <span className="text-sm font-medium">{user?.firstName}</span>
              <span className="mt-0.5 rounded-full bg-[#FFD900] px-2 py-0.5 text-[11px] font-semibold text-sobre-ouro">
                {user?.role === "admin" ? "Admin" : "Funcionário"}
              </span>
            </span>
          </button>
          <button
            onClick={alternar}
            title={tema === "escuro" ? "Usar tema claro" : "Usar tema escuro"}
            aria-label={tema === "escuro" ? "Usar tema claro" : "Usar tema escuro"}
            className="rounded-lg p-2 text-gray-500 transition-colors hover:bg-gray-100 hover:text-tinta"
          >
            <i className={`bi ${tema === "escuro" ? "bi-sun" : "bi-moon-stars"} text-[20px]`}></i>
          </button>
          <button
            onClick={handleLogout}
            title="Encerrar sessão"
            className="rounded-lg p-2 text-gray-500 transition-colors hover:bg-red-50 hover:text-red-700"
          >
            <i className="bi bi-box-arrow-right text-[22px]"></i>
          </button>
        </div>
      </div>
    </header>
  );
}
