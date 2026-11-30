import { api } from "./api";

/** Assinatura desenhada agora (ainda nao salva): data URL PNG. */
export function ehDesenhoNovo(valor: string) {
  return valor.startsWith("data:image/png;base64,");
}

function paraDataUrl(blob: Blob) {
  return new Promise<string>((resolve, reject) => {
    const leitor = new FileReader();
    leitor.onload = () => resolve(String(leitor.result));
    leitor.onerror = () => reject(leitor.error);
    leitor.readAsDataURL(blob);
  });
}

/** Assinatura salva do funcionario logado, ou null se ele nao tiver. */
export async function buscarMinhaAssinatura(): Promise<string | null> {
  const resposta = await api.get<Blob>("/users/me/assinatura", { responseType: "blob" });
  return resposta.status === 204 ? null : paraDataUrl(resposta.data);
}

export async function salvarMinhaAssinatura(imagem: string) {
  await api.put("/users/me/assinatura", { imagem });
}

export async function apagarMinhaAssinatura() {
  await api.delete("/users/me/assinatura");
}
