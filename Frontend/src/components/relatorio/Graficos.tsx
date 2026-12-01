/**
 * Graficos do documento em SVG puro: saem iguais na tela e no PDF
 * (sem medir o container, sem animacao).
 */
import { numero } from "../painel/dados";

const TINTA = "#1A1A1A";
const SUAVE = "#6b6b6b";
const GRADE = "#ececea";
const EIXO_COR = "#d4d4d0";

export interface Serie {
  nome: string;
  cor: string;
  valores: number[];
}

function escala(maximo: number) {
  // topo "redondo" e 4 divisoes inteiras
  const bruto = Math.max(4, maximo);
  const passo = Math.ceil(bruto / 4);
  const ordem = 10 ** Math.floor(Math.log10(passo));
  const redondo = Math.ceil(passo / ordem) * ordem;
  return { topo: redondo * 4, passo: redondo };
}

function rotulosVisiveis(n: number, max = 12) {
  const salto = Math.max(1, Math.ceil(n / max));
  return (i: number) => i % salto === 0 || i === n - 1;
}

const L = 34;
const T = 14;
const B = 26;
const R = 8;

function Grade({ largura, altura, topo, passo }: { largura: number; altura: number; topo: number; passo: number }) {
  const linhas = [];
  for (let v = 0; v <= topo; v += passo) {
    const y = T + (altura - T - B) * (1 - v / topo);
    linhas.push(
      <g key={v}>
        <line x1={L} x2={largura - R} y1={y} y2={y} stroke={v === 0 ? EIXO_COR : GRADE} strokeWidth={1} />
        <text x={L - 6} y={y + 3} textAnchor="end" fontSize={9} fill={SUAVE}>
          {numero(v)}
        </text>
      </g>,
    );
  }
  return <>{linhas}</>;
}

export function Colunas({ rotulos, series, altura = 220 }: { rotulos: string[]; series: Serie[]; altura?: number }) {
  const largura = 680;
  const { topo, passo } = escala(Math.max(0, ...series.flatMap((s) => s.valores)));
  const area = largura - L - R;
  const grupo = area / Math.max(1, rotulos.length);
  const barra = Math.min(22, (grupo * 0.72) / series.length);
  const h = altura - T - B;
  const mostra = rotulosVisiveis(rotulos.length);
  const comValores = rotulos.length <= 14;

  return (
    <svg viewBox={`0 0 ${largura} ${altura}`} className="h-auto w-full" role="img" aria-label="Gráfico de colunas">
      <Grade largura={largura} altura={altura} topo={topo} passo={passo} />
      {rotulos.map((rotulo, i) => {
        const x0 = L + grupo * i + (grupo - barra * series.length) / 2;
        return (
          <g key={`${rotulo}-${i}`}>
            {series.map((s, j) => {
              const v = s.valores[i] ?? 0;
              const alto = (v / topo) * h;
              const x = x0 + j * barra;
              return (
                <g key={s.nome}>
                  <rect x={x + 0.5} y={T + h - alto} width={Math.max(1, barra - 1)} height={alto} rx={Math.min(3, barra / 3)} fill={s.cor} />
                  {comValores && v > 0 && (
                    <text x={x + barra / 2} y={T + h - alto - 3} textAnchor="middle" fontSize={8} fontWeight={600} fill={TINTA}>
                      {v}
                    </text>
                  )}
                </g>
              );
            })}
            {mostra(i) && (
              <text x={L + grupo * i + grupo / 2} y={altura - 8} textAnchor="middle" fontSize={9} fill={SUAVE}>
                {rotulo}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}

export function Linhas({ rotulos, series, altura = 220 }: { rotulos: string[]; series: Serie[]; altura?: number }) {
  const largura = 680;
  const { topo, passo } = escala(Math.max(0, ...series.flatMap((s) => s.valores)));
  const area = largura - L - R - 10;
  const h = altura - T - B;
  const x = (i: number) => L + 5 + (rotulos.length > 1 ? (area * i) / (rotulos.length - 1) : area / 2);
  const y = (v: number) => T + h * (1 - v / topo);
  const mostra = rotulosVisiveis(rotulos.length);

  return (
    <svg viewBox={`0 0 ${largura} ${altura}`} className="h-auto w-full" role="img" aria-label="Gráfico de linhas">
      <Grade largura={largura} altura={altura} topo={topo} passo={passo} />
      {series.map((s) => (
        <g key={s.nome}>
          <polyline
            points={s.valores.map((v, i) => `${x(i)},${y(v)}`).join(" ")}
            fill="none"
            stroke={s.cor}
            strokeWidth={2}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
          {rotulos.length <= 14 && s.valores.map((v, i) => <circle key={i} cx={x(i)} cy={y(v)} r={2.6} fill={s.cor} />)}
        </g>
      ))}
      {rotulos.map((rotulo, i) =>
        mostra(i) ? (
          <text key={`${rotulo}-${i}`} x={x(i)} y={altura - 8} textAnchor="middle" fontSize={9} fill={SUAVE}>
            {rotulo}
          </text>
        ) : null,
      )}
    </svg>
  );
}

/** Mini grafico de tendencia dos cartoes de numeros. */
export function Faisca({ valores, cor }: { valores: number[]; cor: string }) {
  if (valores.length < 2) return <div className="h-8" />;
  const largura = 120;
  const altura = 30;
  const maximo = Math.max(1, ...valores);
  const pontos = valores.map((v, i) => [(largura * i) / (valores.length - 1), altura - 3 - (v / maximo) * (altura - 6)]);
  const linha = pontos.map((p) => p.join(",")).join(" ");
  return (
    <svg viewBox={`0 0 ${largura} ${altura}`} preserveAspectRatio="none" className="h-8 w-full" aria-hidden="true">
      <polygon points={`0,${altura} ${linha} ${largura},${altura}`} fill={cor} opacity={0.12} />
      <polyline points={linha} fill="none" stroke={cor} strokeWidth={1.8} strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

/** Anel de percentual (situacao do abrigo). */
export function Anel({ valor, total, cor, rotulo }: { valor: number; total: number; cor: string; rotulo: string }) {
  const pct = total ? valor / total : 0;
  const raio = 30;
  const volta = 2 * Math.PI * raio;
  return (
    <figure className="flex flex-col items-center gap-1.5 text-center">
      <svg viewBox="0 0 80 80" className="h-20 w-20" role="img" aria-label={`${rotulo}: ${Math.round(pct * 100)}%`}>
        <circle cx={40} cy={40} r={raio} fill="none" stroke="#efefec" strokeWidth={9} />
        <circle
          cx={40}
          cy={40}
          r={raio}
          fill="none"
          stroke={cor}
          strokeWidth={9}
          strokeLinecap="round"
          strokeDasharray={`${volta * pct} ${volta}`}
          transform="rotate(-90 40 40)"
        />
        <text x={40} y={44} textAnchor="middle" fontSize={15} fontWeight={700} fill={TINTA}>
          {Math.round(pct * 100)}%
        </text>
      </svg>
      <figcaption className="text-[11px] leading-tight text-gray-600">
        <strong className="block text-xs text-tinta">{numero(valor)}</strong>
        {rotulo}
      </figcaption>
    </figure>
  );
}
