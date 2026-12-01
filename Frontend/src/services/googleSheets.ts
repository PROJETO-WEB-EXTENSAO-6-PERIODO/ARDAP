/**
 * Exporta o relatorio para o Google Sheets.
 *
 * Com VITE_GOOGLE_CLIENT_ID: pede permissao ao Google (escopo drive.file, so
 * arquivos criados pelo ARDAP) e cria a planilha na conta de quem exportou,
 * com uma aba por assunto, cabecalhos formatados e graficos.
 *
 * Sem o client id: copia as tabelas e abre uma planilha em branco para colar.
 */
import type { Aba, Bloco, Celula } from "../components/relatorio/modelo";

const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined;
const ESCOPO = "https://www.googleapis.com/auth/drive.file";
const API = "https://sheets.googleapis.com/v4/spreadsheets";

export const sheetsConectado = Boolean(CLIENT_ID);

// ---------------------------------------------------------------------------
// login (Google Identity Services, carregado so quando precisa)

interface RespostaToken {
  access_token?: string;
  expires_in?: number;
  error?: string;
}

interface ClienteToken {
  requestAccessToken: (opcoes?: { prompt?: string }) => void;
}

declare global {
  interface Window {
    google?: {
      accounts: {
        oauth2: {
          initTokenClient: (config: {
            client_id: string;
            scope: string;
            callback: (resposta: RespostaToken) => void;
            error_callback?: (erro: { type: string }) => void;
          }) => ClienteToken;
        };
      };
    };
  }
}

let script: Promise<void> | null = null;
let token: { valor: string; expira: number } | null = null;

function carregarGoogle() {
  script ??= new Promise<void>((ok, falha) => {
    const tag = document.createElement("script");
    tag.src = "https://accounts.google.com/gsi/client";
    tag.async = true;
    tag.onload = () => ok();
    tag.onerror = () => {
      script = null;
      falha(new Error("Não foi possível falar com o Google. Verifique a internet."));
    };
    document.head.appendChild(tag);
  });
  return script;
}

/** Ja deixa o script pronto, para o clique abrir o login do Google na hora. */
export function prepararSheets() {
  if (CLIENT_ID) void carregarGoogle().catch(() => undefined);
}

async function pegarToken(): Promise<string> {
  if (token && token.expira > Date.now() + 60_000) return token.valor;
  await carregarGoogle();
  return new Promise((ok, falha) => {
    const cliente = window.google!.accounts.oauth2.initTokenClient({
      client_id: CLIENT_ID!,
      scope: ESCOPO,
      callback: (resposta) => {
        if (resposta.error || !resposta.access_token) {
          falha(new Error("O Google não autorizou a criação da planilha."));
          return;
        }
        token = { valor: resposta.access_token, expira: Date.now() + (resposta.expires_in ?? 3600) * 1000 };
        ok(resposta.access_token);
      },
      error_callback: (erro) =>
        falha(new Error(erro.type === "popup_closed" ? "A janela do Google foi fechada antes de autorizar." : "Não foi possível entrar com o Google.")),
    });
    cliente.requestAccessToken();
  });
}

async function chamar<T>(url: string, corpo: unknown, acesso: string): Promise<T> {
  const r = await fetch(url, {
    method: "POST",
    headers: { Authorization: `Bearer ${acesso}`, "Content-Type": "application/json" },
    body: JSON.stringify(corpo),
  });
  if (r.status === 401) token = null;
  if (!r.ok) throw new Error("O Google Sheets recusou a planilha. Tente de novo.");
  return r.json() as Promise<T>;
}

// ---------------------------------------------------------------------------
// montagem da planilha

function rgb(hex: string) {
  const n = parseInt(hex.replace("#", ""), 16);
  return { red: ((n >> 16) & 255) / 255, green: ((n >> 8) & 255) / 255, blue: (n & 255) / 255 };
}

const OURO = rgb("#FFD900");
const TINTA = rgb("#1A1A1A");

function celula(valor: Celula, formato?: object) {
  if (typeof valor === "number") return { userEnteredValue: { numberValue: valor }, userEnteredFormat: formato };
  if (typeof valor === "object") {
    return {
      userEnteredValue: { numberValue: valor.pct },
      userEnteredFormat: { ...formato, numberFormat: { type: "PERCENT", pattern: "0%" } },
    };
  }
  return { userEnteredValue: { stringValue: valor }, userEnteredFormat: formato };
}

interface Posicao {
  inicio: number; // linha do cabecalho (0-based)
  fim: number; // exclusiva
  colunas: number;
}

function linhasDaAba(aba: Aba) {
  const linhas: object[] = [];
  const posicoes: Posicao[] = [];
  aba.blocos.forEach((bloco: Bloco, i) => {
    if (i > 0) linhas.push({ values: [] });
    linhas.push({ values: [celula(bloco.titulo, { textFormat: { bold: true, fontSize: i === 0 && aba.nome === "Resumo" ? 14 : 11 } })] });
    const inicio = linhas.length;
    linhas.push({
      values: bloco.colunas.map((c) =>
        celula(c, { backgroundColor: OURO, textFormat: { bold: true, foregroundColor: TINTA }, horizontalAlignment: "CENTER" }),
      ),
    });
    bloco.linhas.forEach((l) => linhas.push({ values: l.map((v) => celula(v)) }));
    posicoes.push({ inicio, fim: linhas.length, colunas: bloco.colunas.length });
  });
  return { linhas, posicoes };
}

function grafico(sheetId: number, posicoes: Posicao[], g: NonNullable<Aba["graficos"]>[number], ordem: number) {
  const p = posicoes[g.bloco];
  const largura = Math.max(...posicoes.map((x) => x.colunas));
  const faixa = (coluna: number) => ({
    sourceRange: {
      sources: [{ sheetId, startRowIndex: p.inicio, endRowIndex: p.fim, startColumnIndex: coluna, endColumnIndex: coluna + 1 }],
    },
  });
  return {
    addChart: {
      chart: {
        spec: {
          title: g.titulo,
          fontName: "Arial",
          basicChart: {
            chartType: g.tipo,
            legendPosition: "BOTTOM_LEGEND",
            headerCount: 1,
            stackedType: g.empilhado ? "STACKED" : "NOT_STACKED",
            axis: [{ position: "BOTTOM_AXIS" }, { position: "LEFT_AXIS" }],
            domains: [{ domain: faixa(0) }],
            series: g.series.map((s) => ({
              series: faixa(s.coluna),
              targetAxis: g.tipo === "BAR" ? "BOTTOM_AXIS" : "LEFT_AXIS",
              colorStyle: { rgbColor: rgb(s.cor) },
            })),
          },
        },
        position: {
          overlayPosition: {
            anchorCell: { sheetId, rowIndex: 1 + ordem * 22, columnIndex: largura + 1 },
            widthPixels: 680,
            heightPixels: 380,
          },
        },
      },
    },
  };
}

export async function exportarParaSheets(titulo: string, abas: Aba[]): Promise<string> {
  const acesso = await pegarToken();
  const montadas = abas.map((aba, i) => ({ aba, sheetId: i + 1, ...linhasDaAba(aba) }));

  const criada = await chamar<{ spreadsheetId: string; spreadsheetUrl: string }>(
    API,
    {
      properties: { title: titulo, locale: "pt_BR", timeZone: "America/Bahia" },
      sheets: montadas.map(({ aba, sheetId, linhas }) => ({
        properties: { sheetId, title: aba.nome, tabColorStyle: { rgbColor: rgb(aba.cor) }, gridProperties: { hideGridlines: true } },
        data: [{ startRow: 0, startColumn: 0, rowData: linhas }],
      })),
    },
    acesso,
  );

  const pedidos = montadas.flatMap(({ aba, sheetId, posicoes }) => [
    {
      autoResizeDimensions: {
        dimensions: { sheetId, dimension: "COLUMNS", startIndex: 0, endIndex: Math.max(...posicoes.map((p) => p.colunas)) },
      },
    },
    ...posicoes.map((p) => ({
      updateBorders: {
        range: { sheetId, startRowIndex: p.inicio, endRowIndex: p.fim, startColumnIndex: 0, endColumnIndex: p.colunas },
        bottom: { style: "SOLID", colorStyle: { rgbColor: rgb("#e5e5e0") } },
        innerHorizontal: { style: "SOLID", colorStyle: { rgbColor: rgb("#efefea") } },
      },
    })),
    ...(aba.graficos ?? []).map((g, i) => grafico(sheetId, posicoes, g, i)),
  ]);
  await chamar(`${API}/${criada.spreadsheetId}:batchUpdate`, { requests: pedidos }, acesso);
  return criada.spreadsheetUrl;
}

// ---------------------------------------------------------------------------
// sem Google configurado: copiar e colar

function texto(valor: Celula) {
  if (typeof valor === "object") return `${Math.round(valor.pct * 100)}%`;
  return String(valor).replace(/[\t\n]/g, " ");
}

export function tabelasEmTexto(abas: Aba[]) {
  return abas
    .flatMap((aba) => [
      aba.nome.toUpperCase(),
      ...aba.blocos.flatMap((b) => [b.titulo, b.colunas.join("\t"), ...b.linhas.map((l) => l.map(texto).join("\t")), ""]),
    ])
    .join("\n");
}
