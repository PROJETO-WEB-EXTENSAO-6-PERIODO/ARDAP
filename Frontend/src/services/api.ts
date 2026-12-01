import axios from "axios";
import { chaveDe, guardarCache, limparCache } from "./cache";

export const EVENTO_SESSAO_EXPIRADA = "ardap:sessao-expirada";

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://127.0.0.1:8000",
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("ardap_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use((resposta) => {
  const metodo = (resposta.config.method ?? "get").toLowerCase();
  if (metodo === "get") {
    if (resposta.config.responseType !== "blob" && resposta.config.url) {
      guardarCache(chaveDe(resposta.config.url, resposta.config.params), resposta.data);
    }
  } else {
    limparCache();
  }
  return resposta;
}, (erro: unknown) => {
  if (
    axios.isAxiosError(erro) &&
    erro.response?.status === 401 &&
    erro.config?.url !== "/auth/login"
  ) {
    const token = localStorage.getItem("ardap_token");
    if (token && erro.config?.headers.Authorization === `Bearer ${token}`) {
      window.dispatchEvent(new Event(EVENTO_SESSAO_EXPIRADA));
    }
  }
  return Promise.reject(erro);
});
