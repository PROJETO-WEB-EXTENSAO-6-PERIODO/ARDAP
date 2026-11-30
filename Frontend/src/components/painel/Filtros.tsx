import { useState } from "react";
import { hojeISO } from "../../services/datas";
import {
  ESPECIES,
  PRESETS,
  datasDoPreset,
  ehFiltroPadrao,
  filtroPadrao,
  type Especie,
  type Filtro,
} from "./dados";

const chip =
  "inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full px-3 text-xs font-semibold transition-colors";
const ativo = "bg-solido text-sobre-solido";
const inativo = "bg-[#F1F1EE] text-media hover:bg-[#E6E6E1]";

/** Uma linha de filtros acima de tudo o que eles controlam. */
export function Filtros({
  filtro,
  onChange,
  carregando,
  onAtualizar,
}: {
  filtro: Filtro;
  onChange: (filtro: Filtro) => void;
  carregando: boolean;
  onAtualizar: () => void;
}) {
  const [abrirDatas, setAbrirDatas] = useState(filtro.preset === "datas");
  const [inicio, setInicio] = useState(filtro.inicio);
  const [fim, setFim] = useState(filtro.fim);
  const [presetAnterior, setPresetAnterior] = useState(filtro.preset);
  const [inicioAnterior, setInicioAnterior] = useState(filtro.inicio);

  // filtro trocado por fora (clique num grafico): campos de data acompanham
  if (filtro.preset !== presetAnterior || filtro.inicio !== inicioAnterior) {
    setPresetAnterior(filtro.preset);
    setInicioAnterior(filtro.inicio);
    setInicio(filtro.inicio);
    setFim(filtro.fim);
    if (filtro.preset === "datas") setAbrirDatas(true);
  }

  const datasValidas = !!inicio && !!fim && inicio <= fim;

  function escolherEspecie(especie: Especie | null) {
    onChange({ ...filtro, especie });
  }

  return (
    <div className="sticky top-[65px] z-40 -mx-1 rounded-2xl border border-borda-leve bg-superficie/95 px-4 py-3 shadow-sm backdrop-blur">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-3">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Período">
          <i className="bi bi-calendar3 mr-1 text-suave" aria-hidden="true"></i>
          {PRESETS.map((p) => (
            <button
              key={p.valor}
              type="button"
              aria-pressed={filtro.preset === p.valor}
              onClick={() => {
                setAbrirDatas(false);
                onChange({ ...filtro, preset: p.valor, ...datasDoPreset(p.valor as Exclude<typeof p.valor, "datas">) });
              }}
              className={`${chip} ${filtro.preset === p.valor ? ativo : inativo}`}
            >
              {p.rotulo}
            </button>
          ))}
          <button
            type="button"
            aria-pressed={filtro.preset === "datas"}
            aria-expanded={abrirDatas}
            onClick={() => setAbrirDatas((v) => !v)}
            className={`${chip} ${filtro.preset === "datas" ? ativo : inativo}`}
          >
            <i className="bi bi-sliders2"></i>
            Datas
          </button>
        </div>

        <div className="hidden h-6 w-px bg-gray-200 md:block"></div>

        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Espécie">
          <i className="bi bi-funnel mr-1 text-suave" aria-hidden="true"></i>
          <button
            type="button"
            aria-pressed={filtro.especie === null}
            onClick={() => escolherEspecie(null)}
            className={`${chip} ${filtro.especie === null ? ativo : inativo}`}
          >
            Todas as espécies
          </button>
          {ESPECIES.map((e) => (
            <button
              key={e.chave}
              type="button"
              aria-pressed={filtro.especie === e.chave}
              onClick={() => escolherEspecie(filtro.especie === e.chave ? null : e.chave)}
              className={`${chip} ${filtro.especie === e.chave ? ativo : inativo}`}
            >
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: e.cor }}></span>
              {e.plural}
            </button>
          ))}
        </div>

        <div className="ml-auto flex items-center gap-2">
          {!ehFiltroPadrao(filtro) && (
            <button
              type="button"
              onClick={() => {
                setAbrirDatas(false);
                onChange(filtroPadrao());
              }}
              title="Limpar filtros: voltar para 12 meses e todas as espécies"
              aria-label="Limpar filtros"
              className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-gray-200 bg-superficie px-3 text-xs font-semibold text-media transition-colors hover:bg-gray-50 hover:text-tinta"
            >
              <i className="bi bi-x-circle"></i>
              Limpar
            </button>
          )}
          <button
            type="button"
            onClick={onAtualizar}
            disabled={carregando}
            title="Buscar os números de novo"
            className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg bg-[#FFD900] px-3 text-xs font-bold text-sobre-ouro transition-all hover:opacity-90 active:scale-95 disabled:opacity-60"
          >
            <i className={`bi bi-arrow-clockwise ${carregando ? "animate-spin" : ""}`}></i>
            {carregando ? "Atualizando..." : "Atualizar"}
          </button>
        </div>
      </div>

      {abrirDatas && (
        <form
          noValidate
          className="mt-3 flex flex-wrap items-end gap-3 border-t border-gray-100 pt-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (datasValidas) onChange({ ...filtro, preset: "datas", inicio, fim });
          }}
        >
          <label className="flex flex-col gap-1 text-[11px] font-semibold text-suave">
            De
            <input
              type="date"
              value={inicio}
              max={fim || hojeISO()}
              onChange={(e) => setInicio(e.target.value)}
              className="h-8 rounded-lg border border-gray-200 px-2 text-xs text-tinta focus:border-tinta focus:outline-none"
            />
          </label>
          <label className="flex flex-col gap-1 text-[11px] font-semibold text-suave">
            Até
            <input
              type="date"
              value={fim}
              min={inicio}
              onChange={(e) => setFim(e.target.value)}
              className="h-8 rounded-lg border border-gray-200 px-2 text-xs text-tinta focus:border-tinta focus:outline-none"
            />
          </label>
          <button
            type="submit"
            disabled={!datasValidas}
            className="h-8 cursor-pointer rounded-lg bg-solido px-3 text-xs font-semibold text-sobre-solido disabled:opacity-50"
          >
            Aplicar
          </button>
          {!datasValidas && inicio && fim && (
            <span className="text-xs text-[#b42318]">A data inicial deve vir antes da final.</span>
          )}
        </form>
      )}
    </div>
  );
}
