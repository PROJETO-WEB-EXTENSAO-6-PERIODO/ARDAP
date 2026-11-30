export type GrupoEspecie = "cao" | "gato" | "outro";

/** Cao, gato ou outro, aceitando as grafias usadas nos formularios. */
export function grupoDaEspecie(especie: string | null | undefined): GrupoEspecie {
  const valor = (especie ?? "").trim().toLowerCase();
  if (["cao", "cão", "canino", "cachorro"].includes(valor)) return "cao";
  if (["gato", "felino"].includes(valor)) return "gato";
  return "outro";
}

/** Fundo das telas de animais: cada especie com a sua cor (ver tema.css). */
export const FUNDO_ESPECIE: Record<GrupoEspecie, string> = {
  cao: "fundo-cao",
  gato: "fundo-gato",
  outro: "fundo-outro",
};
