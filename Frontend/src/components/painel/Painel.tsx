import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "../../services/api";
import { Cartao, type Tabela } from "./Cartao";
import {
  ESPECIES,
  MODULO,
  consultaDoFiltro,
  filtroInicial,
  numero,
  salvarFiltro,
  type Filtro,
  type ItemRanking,
  type Painel as DadosPainel,
} from "./dados";
import { Destaques } from "./Destaques";
import { Filtros } from "./Filtros";
import { EntradasSaidas, EspeciesPorModulo, Movimentacao } from "./Graficos";
import { Medidores, Ranking } from "./Listas";
import { Procedimentos } from "./Procedimentos";

function tabelaDeRankings(grupos: Array<{ nome: string; itens: ItemRanking[] }>): Tabela {
  return {
    colunas: ["Item", "Total"],
    linhas: grupos.flatMap((g) => g.itens.map((i) => [`${g.nome} · ${i.rotulo}`, i.total])),
  };
}

function Numero({ valor, rotulo }: { valor: number; rotulo: string }) {
  return (
    <div className="rounded-xl bg-[#F6F6F3] px-3 py-2">
      <p className="text-lg font-bold text-[#191919]">{numero(valor)}</p>
      <p className="text-[11px] text-[#666666]">{rotulo}</p>
    </div>
  );
}

export function Painel() {
  const [filtro, setFiltro] = useState<Filtro>(filtroInicial);
  const [dados, setDados] = useState<DadosPainel | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [versao, setVersao] = useState(0);
  const topoRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const controle = new AbortController();
    setCarregando(true);
    setErro("");
    api
      .get<DadosPainel>(`/relatorios/painel?${consultaDoFiltro(filtro)}`, { signal: controle.signal })
      .then(({ data }) => setDados(data))
      .catch((e) => {
        if (controle.signal.aborted) return;
        setErro(e?.response?.data?.detail ?? "Não foi possível carregar o painel.");
      })
      .finally(() => {
        if (!controle.signal.aborted) setCarregando(false);
      });
    return () => controle.abort();
  }, [filtro, versao]);

  const mudarFiltro = useCallback((novo: Filtro) => {
    setFiltro(novo);
    salvarFiltro(novo);
  }, []);

  function aproximar(inicio: string, fim: string) {
    mudarFiltro({ ...filtro, preset: "datas", inicio, fim });
    topoRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  const filtros = (
    <Filtros
      filtro={filtro}
      onChange={mudarFiltro}
      carregando={carregando}
      onAtualizar={() => setVersao((v) => v + 1)}
    />
  );

  if (!dados) {
    return (
      <>
        {filtros}
        {erro ? (
          <ErroPainel mensagem={erro} onTentar={() => setVersao((v) => v + 1)} />
        ) : (
          <div className="flex items-center justify-center gap-3 py-20 text-sm text-[#666666]">
            <span className="h-5 w-5 animate-spin rounded-full border-2 border-gray-300 border-t-[#1A1A1A]"></span>
            Carregando o painel...
          </div>
        )}
      </>
    );
  }

  const { animais, supatas, adocoes, hipossuficiencia, eutanasia } = dados;
  const especie = ESPECIES.find((e) => e.chave === dados.filtro.especie);

  return (
    <>
      <div ref={topoRef} className="scroll-mt-24"></div>
      {filtros}
      {erro && <ErroPainel mensagem={erro} onTentar={() => setVersao((v) => v + 1)} />}

      <div
        className={`flex flex-col gap-6 transition-opacity duration-200 ${carregando ? "pointer-events-none opacity-50" : ""}`}
        aria-busy={carregando}
      >
        <Destaques painel={dados} preset={filtro.preset} />

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <EntradasSaidas painel={dados} onAproximar={aproximar} />
          </div>
          <Cartao
            titulo="Situação do abrigo hoje"
            subtitulo="Animais cadastrados que não foram adotados · não depende do período"
            tabela={{
              colunas: ["Indicador", "Animais"],
              linhas: [
                ["No abrigo", dados.abrigo.total],
                ["Castrados", dados.abrigo.castrados],
                ["Vacinados", dados.abrigo.vacinados],
                ["Vermifugados", dados.abrigo.vermifugados],
                ["Precisam de medicação", dados.abrigo.medicacao],
              ],
            }}
          >
            <Medidores abrigo={dados.abrigo} especie={dados.filtro.especie} />
          </Cartao>
        </div>

        <Movimentacao painel={dados} />

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <EspeciesPorModulo
            painel={dados}
            onEspecie={(e) => mudarFiltro({ ...filtro, especie: e })}
          />
          <Cartao
            titulo="Perfil dos animais cadastrados"
            cor={MODULO.animais.cor}
            subtitulo={`${numero(dados.totais.animais)} ${especie ? especie.plural.toLowerCase() : "animais"} cadastrados no período`}
            tabela={tabelaDeRankings([
              { nome: "Sexo", itens: animais.porSexo },
              { nome: "Porte", itens: animais.porPorte },
              { nome: "Temperamento", itens: animais.porTemperamento },
            ])}
          >
            <div className="grid grid-cols-1 gap-5">
              <Ranking titulo="Sexo" itens={animais.porSexo} cor={MODULO.animais.cor} />
              <Ranking titulo="Porte" itens={animais.porPorte} cor={MODULO.animais.cor} />
              <Ranking titulo="Temperamento" itens={animais.porTemperamento} cor={MODULO.animais.cor} />
            </div>
          </Cartao>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Cartao
            titulo="Resgates SUPATAS"
            cor={MODULO.supatas.cor}
            subtitulo={`${numero(dados.totais.supatas)} encaminhamentos no período`}
            tabela={tabelaDeRankings([
              { nome: "Situação", itens: supatas.porSituacao },
              { nome: "Sexo", itens: supatas.porSexo },
            ])}
          >
            <Ranking titulo="Situação do animal" itens={supatas.porSituacao} cor={MODULO.supatas.cor} />
            <Ranking titulo="Sexo" itens={supatas.porSexo} cor={MODULO.supatas.cor} />
          </Cartao>

          <Cartao
            titulo="Adoções"
            cor={MODULO.adocoes.cor}
            subtitulo={`${numero(dados.totais.adocoes)} termos no período`}
            tabela={tabelaDeRankings([
              { nome: "Cidade", itens: adocoes.porCidade },
              { nome: "Sexo", itens: adocoes.porSexo },
            ])}
          >
            <div className="grid grid-cols-2 gap-3">
              <Numero valor={dados.totais.adocoes} rotulo="Adoções" />
              <Numero valor={adocoes.cidadesDistintas} rotulo="Cidades atendidas" />
            </div>
            <Ranking titulo="Cidades" itens={adocoes.porCidade} cor={MODULO.adocoes.cor} />
            <Ranking titulo="Sexo do animal" itens={adocoes.porSexo} cor={MODULO.adocoes.cor} />
          </Cartao>
        </div>

        <Procedimentos painel={dados} onAproximar={aproximar} />

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Cartao
            titulo="Hipossuficiência"
            cor={MODULO.hipossuficiencia.cor}
            subtitulo={
              especie
                ? "Declarações não têm espécie: aqui aparecem todas as do período"
                : `${numero(dados.totais.hipossuficiencia)} declarações no período`
            }
            tabela={tabelaDeRankings([
              { nome: "Motivo", itens: hipossuficiencia.motivos },
              { nome: "Documento", itens: hipossuficiencia.porTipoDocumento },
            ])}
          >
            <div className="grid grid-cols-2 gap-3">
              <Numero valor={dados.totais.hipossuficiencia} rotulo="Declarações" />
              <Numero valor={hipossuficiencia.comAnexos} rotulo="Com documentos anexados" />
            </div>
            <Ranking titulo="Motivos declarados" itens={hipossuficiencia.motivos} cor={MODULO.hipossuficiencia.cor} />
            <Ranking
              titulo="Documento do representante"
              itens={hipossuficiencia.porTipoDocumento}
              cor={MODULO.hipossuficiencia.cor}
            />
          </Cartao>

          <Cartao
            titulo="Eutanásias"
            cor={MODULO.eutanasia.cor}
            subtitulo={`${numero(dados.totais.eutanasia)} termos no período`}
            tabela={tabelaDeRankings([
              { nome: "Cidade", itens: eutanasia.porCidade },
              { nome: "Bairro", itens: eutanasia.porBairro },
              { nome: "Sexo", itens: eutanasia.porSexo },
            ])}
          >
            <Ranking titulo="Cidades" itens={eutanasia.porCidade} cor={MODULO.eutanasia.cor} />
            <Ranking titulo="Bairros" itens={eutanasia.porBairro} cor={MODULO.eutanasia.cor} />
            <Ranking titulo="Sexo" itens={eutanasia.porSexo} cor={MODULO.eutanasia.cor} />
          </Cartao>
        </div>

        <footer className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-black/5 bg-white px-5 py-3 text-xs text-[#666666] shadow-sm">
          <span className="flex items-center gap-2">
            <i className="bi bi-clock-history"></i>
            Atualizado em {new Date(dados.geradoEm).toLocaleString("pt-BR")}
          </span>
          <span>Números contados pela data de cada registro, como no relatório de atividades</span>
        </footer>
      </div>
    </>
  );
}

function ErroPainel({ mensagem, onTentar }: { mensagem: string; onTentar: () => void }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 px-5 py-4" role="alert">
      <span className="flex items-center gap-2 text-sm font-medium text-[#b42318]">
        <i className="bi bi-exclamation-triangle"></i>
        {mensagem}
      </span>
      <button
        type="button"
        onClick={onTentar}
        className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#1A1A1A] px-3 py-2 text-xs font-semibold text-white"
      >
        <i className="bi bi-arrow-clockwise"></i>
        Tentar novamente
      </button>
    </div>
  );
}
