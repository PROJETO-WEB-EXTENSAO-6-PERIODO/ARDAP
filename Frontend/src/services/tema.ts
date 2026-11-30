import { useSyncExternalStore } from "react";

export type Tema = "claro" | "escuro";

const CHAVE = "ardap_tema";
const sistemaEscuro = window.matchMedia("(prefers-color-scheme: dark)");

function escolhido(): Tema | null {
  try {
    const valor = localStorage.getItem(CHAVE);
    return valor === "claro" || valor === "escuro" ? valor : null;
  } catch {
    return null;
  }
}

/** O index.html ja aplicou o tema antes da pagina aparecer; aqui so se mantem. */
function aplicar(tema: Tema) {
  document.documentElement.classList.toggle("dark", tema === "escuro");
}

function temaAtual(): Tema {
  return document.documentElement.classList.contains("dark") ? "escuro" : "claro";
}

const ouvintes = new Set<() => void>();

function avisar() {
  ouvintes.forEach((ouvir) => ouvir());
}

// sem escolha salva, acompanha o sistema operacional
sistemaEscuro.addEventListener("change", (e) => {
  if (escolhido()) return;
  aplicar(e.matches ? "escuro" : "claro");
  avisar();
});

export function definirTema(tema: Tema) {
  try {
    localStorage.setItem(CHAVE, tema);
  } catch {
    // sem armazenamento: o tema vale so ate fechar a pagina
  }
  aplicar(tema);
  avisar();
}

export function useTema() {
  const tema = useSyncExternalStore(
    (ouvir) => {
      ouvintes.add(ouvir);
      return () => ouvintes.delete(ouvir);
    },
    temaAtual,
  );
  return {
    tema,
    alternar: () => definirTema(tema === "escuro" ? "claro" : "escuro"),
  };
}
