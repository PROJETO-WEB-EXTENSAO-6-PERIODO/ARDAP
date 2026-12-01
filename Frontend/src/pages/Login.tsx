import { useState } from "react";
import { isAxiosError } from "axios";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { Aviso, ErroCampo, emailValido } from "../components/Avisos";
import { useTema } from "../services/tema";

const DESTAQUES = [
  { icone: "bi-pen", texto: "Termos com assinatura digital" },
  { icone: "bi-graph-up-arrow", texto: "Painel e relatórios do abrigo" },
  { icone: "bi-stars", texto: "IA que indica quem precisa de divulgação" },
];

function campo(erro: boolean) {
  return `flex h-12 items-center gap-3 rounded-xl border bg-superficie px-4 text-suave transition-all focus-within:border-tinta focus-within:ring-2 focus-within:ring-[#FFD900] ${
    erro ? "border-red-400 bg-red-50" : "border-borda-leve"
  }`;
}

export function Login() {
  const { login, sessaoExpirada } = useAuth();
  const navigate = useNavigate();
  const { tema, alternar } = useTema();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [tentou, setTentou] = useState(false);
  const erroEmail = !email.trim() ? "Informe o e-mail" : !emailValido(email) ? "Informe um e-mail válido" : "";
  const erroSenha = !password ? "Informe a senha" : "";

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setTentou(true);
    if (erroEmail || erroSenha) return;
    setLoading(true);
    try {
      await login(email.trim(), password);
      navigate("/home", { replace: true });
    } catch (e) {
      const status = isAxiosError(e) ? e.response?.status : undefined;
      if (status === 401) {
        setError("E-mail ou senha inválidos.");
      } else if (status === 429) {
        setError("Muitas tentativas de login. Aguarde 15 minutos e tente novamente.");
      } else {
        setError("Não foi possível conectar ao servidor. Tente novamente em instantes.");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen bg-pagina">
      {/* lado da marca */}
      <aside className="relative m-3 hidden w-[46%] max-w-[680px] flex-col justify-between overflow-hidden rounded-3xl bg-superficie-alta p-12 text-white shadow-xl lg:flex dark:border dark:border-borda">
        <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-32 h-96 w-96 rounded-full bg-[#FFD900]/10 blur-3xl"></div>
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-40 -left-24 h-96 w-96 rounded-full bg-[#FFD900]/[0.06] blur-3xl"></div>
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 select-none text-white/[0.03]">
          <i className="bi bi-heart-fill absolute left-[62%] top-[18%] rotate-12 text-[140px]"></i>
          <i className="bi bi-house-heart-fill absolute left-[8%] top-[46%] -rotate-12 text-[110px]"></i>
          <i className="bi bi-heart-fill absolute left-[70%] top-[70%] -rotate-6 text-[90px]"></i>
        </div>

        <div className="relative flex items-center gap-3">
          <img src="/logo-ardap.png" alt="" className="h-12 w-12 rounded-2xl object-cover shadow-sm" />
          <span className="leading-tight">
            <span className="block text-lg font-extrabold tracking-tight">ARDAP</span>
            <span className="block text-xs text-white/60">Recanto dos Animais em Perigo · Paulo Afonso/BA</span>
          </span>
        </div>

        <div className="relative">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFD900] px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-sobre-ouro">
            <i aria-hidden="true" className="bi bi-shield-lock-fill"></i>
            Gestão interna
          </span>
          <h1 className="mt-5 text-[42px] font-bold leading-[1.08] tracking-tight">
            Cada registro ajuda um animal a encontrar um <span className="text-[#FFD900]">lar</span>.
          </h1>
          <p className="mt-4 max-w-md text-[15px] leading-relaxed text-white/60">
            Resgates, castrações, adoções e prestação de contas da ARDAP, tudo em um só lugar.
          </p>
          <ul className="mt-8 flex flex-col gap-3 text-sm">
            {DESTAQUES.map((item) => (
              <li key={item.texto} className="flex items-center gap-3 text-white/85">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/[0.08] text-[#FFD900]">
                  <i aria-hidden="true" className={`bi ${item.icone}`}></i>
                </span>
                {item.texto}
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-xs text-white/40">© 2026 Associação Recanto dos Animais em Perigo (ARDAP)</p>
      </aside>

      {/* formulario */}
      <main className="relative flex flex-1 flex-col">
        <div className="flex items-center justify-between px-6 py-5 lg:justify-end">
          <span className="flex items-center gap-2.5 lg:hidden">
            <img src="/logo-ardap.png" alt="" className="h-10 w-10 rounded-xl object-cover" />
            <span className="text-lg font-extrabold tracking-tight text-tinta">ARDAP</span>
          </span>
          <button
            type="button"
            onClick={alternar}
            aria-label={tema === "escuro" ? "Usar tema claro" : "Usar tema escuro"}
            title={tema === "escuro" ? "Usar tema claro" : "Usar tema escuro"}
            className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl text-suave transition-colors hover:bg-superficie hover:text-tinta"
          >
            <i aria-hidden="true" className={`bi ${tema === "escuro" ? "bi-sun" : "bi-moon-stars"} text-lg`}></i>
          </button>
        </div>

        <div className="flex flex-1 items-center justify-center px-5 pb-12">
          <form noValidate onSubmit={handleSubmit} className="w-full max-w-[420px]">
            <div className="rounded-3xl border border-borda-leve bg-superficie p-8 shadow-sm sm:p-10">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FFD900] text-xl text-sobre-ouro">
                <i aria-hidden="true" className="bi bi-door-open-fill"></i>
              </span>
              <h2 className="mt-5 text-2xl font-bold tracking-tight text-tinta">Bem-vindo de volta!</h2>
              <p className="mt-1 text-sm text-suave">Entre com seu e-mail e senha para continuar.</p>

              {sessaoExpirada && !error && (
                <Aviso tipo="atencao" titulo="Sua sessão expirou" className="mt-5">
                  Entre novamente para continuar.
                </Aviso>
              )}

              {error && (
                <Aviso tipo="erro" titulo="Não foi possível entrar" onFechar={() => setError("")} className="mt-5">
                  {error}
                </Aviso>
              )}

              <label className="mt-6 block text-sm font-semibold text-tinta" htmlFor="email">
                E-mail
              </label>
              <div className={`mt-1.5 ${campo(tentou && !!erroEmail)}`}>
                <i aria-hidden="true" className="bi bi-envelope"></i>
                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  aria-invalid={tentou && !!erroEmail}
                  aria-describedby={tentou && erroEmail ? "erro_email" : undefined}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="seu@email.com"
                  className="h-full w-full bg-transparent text-tinta outline-none placeholder:text-gray-400"
                />
              </div>
              {tentou && erroEmail && <ErroCampo id="erro_email">{erroEmail}</ErroCampo>}

              <label className="mt-4 block text-sm font-semibold text-tinta" htmlFor="password">
                Senha
              </label>
              <div className={`mt-1.5 ${campo(tentou && !!erroSenha)}`}>
                <i aria-hidden="true" className="bi bi-lock"></i>
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  aria-invalid={tentou && !!erroSenha}
                  aria-describedby={tentou && erroSenha ? "erro_senha" : undefined}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Sua senha"
                  className="h-full w-full bg-transparent text-tinta outline-none placeholder:text-gray-400"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="-mr-1 flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-suave hover:bg-[#F6F6F3] hover:text-tinta"
                  aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
                >
                  <i aria-hidden="true" className={showPassword ? "bi bi-eye-slash" : "bi bi-eye"}></i>
                </button>
              </div>
              {tentou && erroSenha && <ErroCampo id="erro_senha">{erroSenha}</ErroCampo>}

              <button
                type="submit"
                disabled={loading}
                className="mt-7 flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#FFD900] font-bold text-sobre-ouro shadow-sm transition-all hover:opacity-90 active:scale-95 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? (
                  <>
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#1A1A1A]/25 border-t-[#1A1A1A]"></span>
                    Entrando...
                  </>
                ) : (
                  <>
                    Entrar no sistema
                    <i aria-hidden="true" className="bi bi-arrow-right"></i>
                  </>
                )}
              </button>
            </div>

            <p className="mt-6 flex items-center justify-center gap-2 text-center text-xs text-suave">
              <i aria-hidden="true" className="bi bi-shield-check"></i>
              Acesso restrito a colaboradores autorizados.
            </p>
          </form>
        </div>
      </main>
    </div>
  );
}
