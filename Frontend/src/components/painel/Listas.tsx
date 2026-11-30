import { Vazio } from "./Cartao";
import { ESPECIES, numero, type ItemRanking, type Painel } from "./dados";

/**
 * Barras horizontais, maiores primeiro, com o numero sempre visivel na ponta.
 * Uma serie so: uma cor (a do modulo). `cores` permite cor por item quando o
 * item e uma categoria com identidade propria (ex.: castracao x cirurgia).
 */
export function Ranking({
  itens,
  cor,
  corDoItem,
  titulo,
  vazio,
}: {
  itens: ItemRanking[];
  cor: string;
  corDoItem?: (item: ItemRanking, indice: number) => string;
  titulo?: string;
  vazio?: string;
}) {
  const total = itens.reduce((s, i) => s + i.total, 0);
  const maximo = Math.max(1, ...itens.map((i) => i.total));

  return (
    <div className="flex min-w-0 flex-col gap-2.5">
      {titulo && (
        <p className="text-[11px] font-semibold uppercase tracking-wide text-[#666666]">{titulo}</p>
      )}
      {total === 0 ? (
        <Vazio mensagem={vazio} />
      ) : (
        <ul className="flex flex-col gap-2">
          {itens.map((item, i) => {
            const pct = Math.round((item.total / total) * 100);
            const secundario = item.rotulo === "Não informado" || item.rotulo === "Demais";
            return (
              <li
                key={`${item.rotulo}-${i}`}
                className="group grid grid-cols-[minmax(0,12rem)_1fr] items-center gap-3 rounded-md px-1 py-0.5 transition-colors hover:bg-[#F6F6F3]"
                title={`${item.rotulo}: ${numero(item.total)} (${pct}%)`}
              >
                <span className={`truncate text-xs ${secundario ? "italic text-[#666666]" : "text-[#333]"}`}>
                  {item.rotulo}
                </span>
                <span className="flex min-w-0 items-center gap-2">
                  <span className="h-2.5 min-w-0 flex-1">
                    <span
                      className="block h-full rounded-r-[4px] transition-[width] duration-700 ease-out"
                      style={{
                        width: `${(item.total / maximo) * 100}%`,
                        minWidth: item.total > 0 ? 3 : 0,
                        backgroundColor: secundario ? "#c2c2c2" : (corDoItem?.(item, i) ?? cor),
                      }}
                    ></span>
                  </span>
                  <span className="w-16 shrink-0 text-right text-xs tabular-nums">
                    <span className="font-bold text-[#191919]">{numero(item.total)}</span>
                    <span className="ml-1 text-[#666666]">{pct}%</span>
                  </span>
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

/** Uma proporcao por linha (nome, barra, numero), sem julgamento de cor. */
export function Medidores({ abrigo, especie }: { abrigo: Painel["abrigo"]; especie: string | null }) {
  const linhas = [
    { rotulo: "Castrados", valor: abrigo.castrados },
    { rotulo: "Vacinados", valor: abrigo.vacinados },
    { rotulo: "Vermifugados", valor: abrigo.vermifugados },
    { rotulo: "Precisam de medicação", valor: abrigo.medicacao },
  ];
  const nome = ESPECIES.find((e) => e.chave === especie)?.plural.toLowerCase();

  return (
    <div className="flex flex-1 flex-col gap-4">
      <div className="flex items-baseline gap-2">
        <span className="text-4xl font-bold text-[#191919]">{numero(abrigo.total)}</span>
        <span className="text-xs text-[#666666]">{nome ?? "animais"} no abrigo agora</span>
      </div>
      {abrigo.total === 0 ? (
        <Vazio mensagem="Nenhum animal no abrigo" />
      ) : (
        <ul className="flex flex-col gap-3.5">
          {linhas.map((l) => {
            const pct = Math.round((l.valor / abrigo.total) * 100);
            return (
              <li key={l.rotulo} className="flex flex-col gap-1.5">
                <span className="flex items-baseline justify-between gap-2 text-xs">
                  <span className="text-[#333]">{l.rotulo}</span>
                  <span className="tabular-nums">
                    <span className="font-bold text-[#191919]">{pct}%</span>
                    <span className="ml-1.5 text-[#666666]">
                      {numero(l.valor)} de {numero(abrigo.total)}
                    </span>
                  </span>
                </span>
                <span
                  className="h-2 overflow-hidden rounded-full bg-[#cce3fd]"
                  role="meter"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={pct}
                  aria-label={l.rotulo}
                >
                  <span
                    className="block h-full rounded-full bg-[#257de0] transition-[width] duration-700 ease-out"
                    style={{ width: `${pct}%` }}
                  ></span>
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
