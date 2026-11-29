import { FotoAnimal } from "./FotoAnimal";
import { grupoEspecie, type ModuloRegistro, type Registro } from "../services/registros";

const EMOJIS: Record<string, string> = { cao: "🐶", gato: "🐱", outro: "🐾" };

export function FotoRegistro({
  modulo,
  registro,
}: {
  modulo: ModuloRegistro;
  registro: Registro;
}) {
  if (!modulo.temAnimal) {
    return <i aria-hidden="true" className={`bi ${modulo.icone}`}></i>;
  }
  const emoji = <span aria-hidden="true">{EMOJIS[grupoEspecie(registro)]}</span>;
  return registro.animal?.tem_foto ? (
    <FotoAnimal
      src={registro.animal.foto_mini_url}
      alt=""
      className="h-full w-full object-cover"
      fallback={emoji}
    />
  ) : (
    emoji
  );
}
