import { Fragment, Suspense, lazy, useEffect } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { MODULOS_REGISTRO } from "./services/registros";
import { Login } from "./pages/Login";

// cada tela vira um arquivo proprio, baixado so quando for usada
const Animais = lazy(() => import("./pages/Animais").then((m) => ({ default: m.Animais })));
const AnimaisCadastrados = lazy(() => import("./pages/AnimaisCadastrados").then((m) => ({ default: m.AnimaisCadastrados })));
const AnimalDetalhes = lazy(() => import("./pages/AnimalDetalhes").then((m) => ({ default: m.AnimalDetalhes })));
const Castracao = lazy(() => import("./pages/Castracao").then((m) => ({ default: m.Castracao })));
const Cirurgia = lazy(() => import("./pages/Cirurgia").then((m) => ({ default: m.Cirurgia })));
const Eutanasia = lazy(() => import("./pages/Eutanasia").then((m) => ({ default: m.Eutanasia })));
const Hipossuficiencia = lazy(() => import("./pages/Hipossuficiencia").then((m) => ({ default: m.Hipossuficiencia })));
const Home = lazy(() => import("./pages/Home").then((m) => ({ default: m.Home })));
const MinhaAssinatura = lazy(() => import("./pages/MinhaAssinatura").then((m) => ({ default: m.MinhaAssinatura })));
const Modulos = lazy(() => import("./pages/Modulos").then((m) => ({ default: m.Modulos })));
const Relatorios = lazy(() => import("./pages/Relatorios").then((m) => ({ default: m.Relatorios })));
const UsuarioForm = lazy(() => import("./pages/UsuarioForm").then((m) => ({ default: m.UsuarioForm })));
const Usuarios = lazy(() => import("./pages/Usuarios").then((m) => ({ default: m.Usuarios })));
const Supatas = lazy(() => import("./pages/Supatas").then((m) => ({ default: m.Supatas })));
const ListaRegistros = lazy(() => import("./pages/ListaRegistros").then((m) => ({ default: m.ListaRegistros })));
const RegistroDetalhes = lazy(() => import("./pages/RegistroDetalhes").then((m) => ({ default: m.RegistroDetalhes })));
const Adocao = lazy(() => import("./pages/Adocao").then((m) => ({ default: m.Adocao })));
const AdocaoDetalhes = lazy(() => import("./pages/AdocaoDetalhes").then((m) => ({ default: m.AdocaoDetalhes })));
const AdocoesRegistradas = lazy(() => import("./pages/AdocoesRegistradas").then((m) => ({ default: m.AdocoesRegistradas })));
const PrioridadeDivulgacao = lazy(() => import("./pages/PrioridadeDivulgacao").then((m) => ({ default: m.PrioridadeDivulgacao })));
const SobreModelo = lazy(() => import("./pages/SobreModelo").then((m) => ({ default: m.SobreModelo })));

const TELAS = [
  () => import("./pages/Animais"),
  () => import("./pages/AnimaisCadastrados"),
  () => import("./pages/AnimalDetalhes"),
  () => import("./pages/Castracao"),
  () => import("./pages/Cirurgia"),
  () => import("./pages/Eutanasia"),
  () => import("./pages/Hipossuficiencia"),
  () => import("./pages/Home"),
  () => import("./pages/MinhaAssinatura"),
  () => import("./pages/Modulos"),
  () => import("./pages/Relatorios"),
  () => import("./pages/UsuarioForm"),
  () => import("./pages/Usuarios"),
  () => import("./pages/Supatas"),
  () => import("./pages/ListaRegistros"),
  () => import("./pages/RegistroDetalhes"),
  () => import("./pages/Adocao"),
  () => import("./pages/AdocaoDetalhes"),
  () => import("./pages/AdocoesRegistradas"),
  () => import("./pages/PrioridadeDivulgacao"),
  () => import("./pages/SobreModelo"),
];

/** Depois que a tela atual carrega, baixa as outras em segundo plano: trocar de tela fica instantaneo. */
function PreCarregarTelas() {
  useEffect(() => {
    const ocioso = (cb: () => void) =>
      typeof window.requestIdleCallback === "function" ? window.requestIdleCallback(cb, { timeout: 3000 }) : setTimeout(cb, 1500);
    ocioso(() => {
      for (const carregar of TELAS) void carregar().catch(() => undefined);
    });
  }, []);
  return null;
}

function Carregando() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-pagina">
      <span className="h-8 w-8 animate-spin rounded-full border-[3px] border-gray-300 border-t-[#FFD900]"></span>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <PreCarregarTelas />
        <Suspense fallback={<Carregando />}>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route
            path="/home"
            element={
              <ProtectedRoute>
                <Home />
              </ProtectedRoute>
            }
          />
          <Route
            path="/animais"
            element={
              <ProtectedRoute>
                <Animais key="novo" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/animais/cadastrados"
            element={
              <ProtectedRoute>
                <AnimaisCadastrados />
              </ProtectedRoute>
            }
          />
          <Route
            path="/animais/:id"
            element={
              <ProtectedRoute>
                <AnimalDetalhes />
              </ProtectedRoute>
            }
          />
          <Route
            path="/castracoes"
            element={
              <ProtectedRoute>
                <Castracao key="novo" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/cirurgias"
            element={
              <ProtectedRoute>
                <Cirurgia key="novo" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/hipossuficiencias"
            element={
              <ProtectedRoute>
                <Hipossuficiencia key="novo" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/ia/prioridade"
            element={
              <ProtectedRoute>
                <PrioridadeDivulgacao />
              </ProtectedRoute>
            }
          />
          <Route
            path="/ia/sobre"
            element={
              <ProtectedRoute>
                <SobreModelo />
              </ProtectedRoute>
            }
          />
          <Route
            path="/minha-assinatura"
            element={
              <ProtectedRoute>
                <MinhaAssinatura />
              </ProtectedRoute>
            }
          />
          <Route
            path="/modulos"
            element={
              <ProtectedRoute>
                <Modulos />
              </ProtectedRoute>
            }
          />
          <Route
            path="/relatorios"
            element={
              <ProtectedRoute>
                <Relatorios />
              </ProtectedRoute>
            }
          />
          <Route
            path="/eutanasias"
            element={
              <ProtectedRoute>
                <Eutanasia key="novo" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/usuarios"
            element={
              <ProtectedRoute role="admin">
                <Usuarios />
              </ProtectedRoute>
            }
          />
          <Route
            path="/usuarios/novo"
            element={
              <ProtectedRoute role="admin">
                <UsuarioForm key="novo" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/usuarios/:id/editar"
            element={
              <ProtectedRoute role="admin">
                <UsuarioForm key="editar" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/supatas"
            element={
              <ProtectedRoute>
                <Supatas key="novo" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/adocoes"
            element={
              <ProtectedRoute>
                <Adocao key="novo" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/adocoes/registradas"
            element={
              <ProtectedRoute>
                <AdocoesRegistradas />
              </ProtectedRoute>
            }
          />
          <Route
            path="/adocoes/:id"
            element={
              <ProtectedRoute>
                <AdocaoDetalhes />
              </ProtectedRoute>
            }
          />
          {MODULOS_REGISTRO.map((modulo) => (
            <Fragment key={modulo.rota}>
              <Route
                path={`/${modulo.rota}/registros`}
                element={
                  <ProtectedRoute>
                    <ListaRegistros key={modulo.rota} modulo={modulo} />
                  </ProtectedRoute>
                }
              />
              <Route
                path={`/${modulo.rota}/:id`}
                element={
                  <ProtectedRoute>
                    <RegistroDetalhes key={modulo.rota} modulo={modulo} />
                  </ProtectedRoute>
                }
              />
            </Fragment>
          ))}
          <Route
            path="/animais/:id/editar"
            element={
              <ProtectedRoute>
                <Animais key="editar" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/supatas/:id/editar"
            element={
              <ProtectedRoute>
                <Supatas key="editar" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/castracoes/:id/editar"
            element={
              <ProtectedRoute>
                <Castracao key="editar" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/cirurgias/:id/editar"
            element={
              <ProtectedRoute>
                <Cirurgia key="editar" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/adocoes/:id/editar"
            element={
              <ProtectedRoute>
                <Adocao key="editar" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/hipossuficiencias/:id/editar"
            element={
              <ProtectedRoute>
                <Hipossuficiencia key="editar" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/eutanasias/:id/editar"
            element={
              <ProtectedRoute>
                <Eutanasia key="editar" />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<Navigate to="/home" replace />} />
        </Routes>
        </Suspense>
      </BrowserRouter>
    </AuthProvider>
  );
}
