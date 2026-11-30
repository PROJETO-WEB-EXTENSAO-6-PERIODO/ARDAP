import { useState } from "react";
import { useLocation } from "react-router-dom";
import { Aviso } from "./Avisos";

/** Mostra o aviso que a tela anterior mandou ao navegar (ex.: depois de excluir). */
export function AvisoSucesso() {
  const location = useLocation();
  const [aviso, setAviso] = useState<string>(location.state?.aviso ?? "");

  if (!aviso) return null;
  return <Aviso tipo="sucesso" titulo={aviso} onFechar={() => setAviso("")} />;
}
