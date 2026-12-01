/**
 * Ultima resposta de cada consulta (GET), para a tela voltar a abrir na hora
 * com os dados da visita anterior enquanto busca a versao nova por tras.
 *
 * Qualquer gravacao (POST, PUT, DELETE) apaga tudo: depois de salvar, a
 * proxima tela nunca mostra um dado velho.
 */

const guardados = new Map<string, unknown>();

export function chaveDe(url: string, params?: Record<string, unknown>) {
  if (!params) return url;
  const busca = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null) busca.set(k, String(v));
  const texto = busca.toString();
  return texto ? `${url}${url.includes("?") ? "&" : "?"}${texto}` : url;
}

export function lerCache<T>(url: string, params?: Record<string, unknown>): T | undefined {
  return guardados.get(chaveDe(url, params)) as T | undefined;
}

export function guardarCache(chave: string, valor: unknown) {
  if (guardados.size > 200) guardados.clear();
  guardados.set(chave, valor);
}

export function limparCache() {
  guardados.clear();
}
