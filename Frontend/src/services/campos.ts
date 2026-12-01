/**
 * Filtros dos campos dos formularios, aplicados enquanto a pessoa digita.
 * O backend recusa os mesmos casos (app/schemas/validacao.py).
 */

/** Nomes, cidades, cor do pelo...: so letras (com acento), espaco, apostrofo, hifen e ponto. */
export function apenasTexto(valor: string) {
  return valor.replace(/[^\p{L}\s'.-]/gu, "").replace(/\s{2,}/g, " ");
}

export function apenasDigitos(valor: string, max: number) {
  return valor.replace(/\D/g, "").slice(0, max);
}

/**
 * Documento conforme o tipo: CPF e CNH so numeros; RG numeros e X (digito
 * verificador); passaporte, RNE e outros aceitam letras e numeros.
 */
export function documento(valor: string, tipo: string) {
  if (tipo === "cpf" || tipo === "cnh") return apenasDigitos(valor, 11);
  if (tipo === "rg") return valor.toUpperCase().replace(/[^0-9X]/g, "").slice(0, 14);
  return valor.toUpperCase().replace(/[^0-9A-Z]/g, "").slice(0, 20);
}
