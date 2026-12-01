import type { ReactNode } from "react";
import {
  MODULO,
  NOME_GRAO,
  dataLonga,
  numero,
  rotuloBalde,
  type ChaveModulo,
  type ItemRanking,
} from "../painel/dados";
import { Anel, Colunas, Faisca, Linhas } from "./Graficos";
import {
  COR,
  COR_ESPECIE,
  MODULOS_COM_ANIMAL,
  OURO,
  SEM_INFO_COR,
  destaques,
  especiesDoRelatorio,
  nomeEspecie,
  porcento,
  variacao,
  type Relatorio,
} from "./modelo";

function Secao({ numero: n, titulo, subtitulo, inteira = true, children }: { numero: number; titulo: string; subtitulo?: string; inteira?: boolean; children: ReactNode }) {
  return (
    <section className={`mt-10 print:mt-6 ${inteira ? "break-inside-avoid" : ""}`}>
      <header className="mb-4 flex break-after-avoid items-end gap-3 print:mb-3">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#1A1A1A] text-sm font-bold text-[#FFD900]">
          {n}
        </span>
        <div className="min-w-0">
          <h2 className="text-lg font-bold leading-tight text-tinta">{titulo}</h2>
          {subtitulo && <p className="text-[11px] text-gray-500">{subtitulo}</p>}
        </div>
      </header>
      {children}
    </section>
  );
}

function Legenda({ itens }: { itens: Array<{ rotulo: string; cor: string }> }) {
  return (
    <ul className="mb-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-gray-600">
      {itens.map((i) => (
        <li key={i.rotulo} className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: i.cor }}></span>
          {i.rotulo}
        </li>
      ))}
    </ul>
  );
}

function Ranking({ titulo, itens, cor, corDoItem }: { titulo: string; itens: ItemRanking[]; cor: string; corDoItem?: (i: number) => string }) {
  const total = itens.reduce((s, i) => s + i.total, 0);
  const maximo = Math.max(1, ...itens.map((i) => i.total));
  return (
    <div className="min-w-0 break-inside-avoid">
      <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-gray-500">{titulo}</p>
      {total === 0 ? (
        <p className="text-[11px] italic text-gray-400">Sem registros no período</p>
      ) : (
        <ul className="flex flex-col gap-1.5">
          {itens.map((item, indice) => {
            const secundario = ["Não informado", "Demais", "Outros locais"].includes(item.rotulo);
            return (
              <li key={item.rotulo} className="grid grid-cols-[minmax(0,7.5rem)_1fr_auto] items-center gap-2 text-[11px]">
                <span className={`truncate ${secundario ? "italic text-gray-500" : "text-gray-800"}`}>{item.rotulo}</span>
                <span className="h-2 overflow-hidden rounded-full bg-[#f1f1ee]">
                  <span
                    className="block h-full rounded-full"
                    style={{ width: `${(item.total / maximo) * 100}%`, backgroundColor: secundario ? SEM_INFO_COR : (corDoItem?.(indice) ?? cor) }}
                  ></span>
                </span>
                <span className="w-14 text-right tabular-nums">
                  <strong>{numero(item.total)}</strong> <span className="text-gray-400">{porcento(item.total, total)}%</span>
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function CartaoModulo({ chave, titulo, total, children }: { chave: ChaveModulo; titulo: string; total: number; children: ReactNode }) {
  return (
    <article className="break-inside-avoid overflow-hidden rounded-2xl border border-gray-200">
      <header className="flex items-center justify-between gap-3 px-5 py-3 print:py-2" style={{ backgroundColor: `${COR[chave]}14` }}>
        <span className="flex items-center gap-2.5 text-sm font-bold text-tinta">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg text-white" style={{ backgroundColor: COR[chave] }}>
            <i aria-hidden="true" className={`bi ${MODULO[chave].icone}`}></i>
          </span>
          {titulo}
        </span>
        <span className="rounded-full px-3 py-0.5 text-xs font-bold tabular-nums text-white" style={{ backgroundColor: COR[chave] }}>
          {numero(total)}
        </span>
      </header>
      <div className="grid grid-cols-1 gap-x-6 gap-y-5 p-5 sm:grid-cols-2 print:grid-cols-2 print:gap-y-4 print:p-4">{children}</div>
    </article>
  );
}

export function Documento({
  relatorio: r,
  modulos,
  periodo,
  observacoes,
}: {
  relatorio: Relatorio;
  modulos: ChaveModulo[];
  periodo: string;
  observacoes: string;
}) {
  const grao = r.filtro.granularidade;
  const rotulos = r.serie.map((p) => rotuloBalde(p.inicio, grao));
  const especie = nomeEspecie(r.filtro.especie);
  const total = modulos.reduce((s, m) => s + r.totais[m], 0);
  const totalAnterior = r.totaisAnteriores ? modulos.reduce((s, m) => s + (r.totaisAnteriores?.[m] ?? 0), 0) : undefined;
  const vTotal = variacao(total, totalAnterior);
  const vazio = total === 0;
  const tem = (m: ChaveModulo) => modulos.includes(m);
  const comAnimal = MODULOS_COM_ANIMAL.filter(tem);
  const especies = especiesDoRelatorio(r);
  const lista = destaques(r, modulos, periodo);
  const procedimentos = r.procedimentos.porProcedimento.filter(
    (p) => (tem("castracoes") && p.tipo === "Castração") || (tem("cirurgias") && p.tipo === "Cirurgia"),
  );

  let secao = 0;
  const proxima = () => ++secao;

  return (
    <article className="forcar-claro mx-auto w-full max-w-[210mm] overflow-hidden bg-superficie text-tinta shadow-[0_24px_60px_-20px_rgba(0,0,0,0.25)] [page:relatorio] [print-color-adjust:exact] print:max-w-none print:shadow-none">
      {/* capa */}
      <header
        className="relative overflow-hidden px-8 pb-8 pt-9 text-white sm:px-12 print:rounded-2xl print:px-8"
        style={{
          backgroundColor: "#1A1A1A",
          backgroundImage: `radial-gradient(circle at 92% -10%, ${OURO}40, transparent 45%), radial-gradient(circle at -5% 120%, ${COR.animais}38, transparent 40%)`,
        }}
      >
        <div className="flex items-center gap-4">
          <img src="/logo-ardap.png" alt="" className="h-14 w-14 shrink-0 rounded-xl bg-white object-cover p-1" />
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#FFD900]">ARDAP · Paulo Afonso/BA</p>
            <p className="text-xs text-gray-400">Associação Recanto dos Animais em Perigo</p>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap items-end justify-between gap-6 print:flex-nowrap">
          <div className="min-w-0">
            <h1 className="text-[34px] font-bold leading-none tracking-tight">Relatório de atividades</h1>
            <p className="mt-2 text-lg text-gray-300 first-letter:uppercase">{periodo}</p>
            <div className="mt-3 flex flex-wrap gap-2 text-[11px]">
              <span className="rounded-full bg-white/10 px-2.5 py-1">{dataLonga(r.filtro.inicio)} a {dataLonga(r.filtro.fim)}</span>
              <span className="rounded-full bg-white/10 px-2.5 py-1">{especie ? `Só ${especie.toLowerCase()}` : "Todas as espécies"}</span>
              {r.anterior && (
                <span className="rounded-full bg-white/10 px-2.5 py-1">
                  Comparado com {dataLonga(r.anterior.inicio)} a {dataLonga(r.anterior.fim)}
                </span>
              )}
            </div>
          </div>
          <div className="text-right">
            <p className="whitespace-nowrap text-[11px] uppercase tracking-wider text-gray-400">Atividades no período</p>
            <p className="text-6xl font-bold leading-none tracking-tight text-[#FFD900]">{numero(total)}</p>
            {vTotal && (
              <p className="mt-1 text-xs text-gray-300">
                {vTotal.zerou
                  ? `Sem atividades no período (antes: ${numero(totalAnterior ?? 0)})`
                  : vTotal.sentido === 0
                    ? "Igual ao período anterior"
                    : `${vTotal.texto} vs. período anterior (${numero(totalAnterior ?? 0)})`}
              </p>
            )}
          </div>
        </div>
      </header>
      <div aria-hidden="true" className="flex h-1.5">
        {modulos.map((m) => (
          <span key={m} className="flex-1" style={{ backgroundColor: COR[m] }}></span>
        ))}
      </div>

      <div className="px-8 pb-12 sm:px-12 print:px-0">
        {/* numeros */}
        <ul className={`mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 print:mt-6 ${modulos.length > 6 ? "print:grid-cols-4" : "print:grid-cols-3"}`}>
          {modulos.map((m) => {
            const v = variacao(r.totais[m], r.totaisAnteriores?.[m]);
            const bom = MODULO[m].subirEBom;
            const corVariacao = !v || v.sentido === 0 || !bom ? "text-gray-500" : v.sentido > 0 ? "text-[#006c10]" : "text-[#b42318]";
            return (
              <li key={m} className="relative flex break-inside-avoid flex-col overflow-hidden rounded-2xl border border-gray-200 p-4 pt-5 print:p-3 print:pt-4">
                <span className="absolute inset-x-0 top-0 h-1" style={{ backgroundColor: COR[m] }}></span>
                <span className="flex items-center gap-1.5 text-[11px] font-semibold text-gray-600">
                  <i aria-hidden="true" className={`bi ${MODULO[m].icone}`} style={{ color: COR[m] }}></i>
                  {MODULO[m].rotulo}
                </span>
                <span className="mt-1 text-3xl font-bold leading-none tabular-nums">{numero(r.totais[m])}</span>
                <span className={`mt-1 text-[11px] font-semibold ${corVariacao}`}>
                  {v ? (v.zerou ? `sem registros · ${v.texto}` : v.sentido === 0 ? "igual ao anterior" : `${v.texto} vs. anterior`) : " "}
                </span>
                <div className="mt-2">
                  <Faisca valores={r.serie.map((p) => p[m])} cor={COR[m]} />
                </div>
              </li>
            );
          })}
        </ul>

        {/* destaques */}
        <aside className="mt-6 break-inside-avoid rounded-2xl bg-[#FFFBE6] p-5 print:mt-5 print:p-4">
          <p className="mb-3 flex items-center gap-2 text-sm font-bold">
            <i aria-hidden="true" className="bi bi-stars text-[#b38f00]"></i>
            Destaques do período
          </p>
          <ul className="flex flex-col gap-2 text-[13px] leading-relaxed">
            {lista.map((d, i) => (
              <li key={i} className="flex gap-2.5">
                <i aria-hidden="true" className={`bi ${d.icone} mt-0.5 text-[#b38f00]`}></i>
                <span>
                  {d.partes.map((p, j) => (typeof p === "string" ? p : <strong key={j}>{p.forte}</strong>))}
                </span>
              </li>
            ))}
          </ul>
        </aside>

        {!vazio && (tem("animais") || tem("adocoes")) && (
          <Secao
            numero={proxima()}
            titulo="Entradas e saídas de animais"
            subtitulo={`${numero(r.totais.animais)} entraram e ${numero(r.totais.adocoes)} foram adotados · ${NOME_GRAO[grao]}`}
          >
            <div className="break-inside-avoid rounded-2xl border border-gray-200 p-4">
              <Legenda itens={[{ rotulo: "Entradas (animais cadastrados)", cor: COR.animais }, { rotulo: "Saídas por adoção", cor: COR.adocoes }]} />
              <Colunas
                altura={190}
                rotulos={rotulos}
                series={[
                  { nome: "Entradas", cor: COR.animais, valores: r.serie.map((p) => p.animais) },
                  { nome: "Adoções", cor: COR.adocoes, valores: r.serie.map((p) => p.adocoes) },
                ]}
              />
            </div>
          </Secao>
        )}

        {!vazio && r.serie.length > 1 && (
          <Secao numero={proxima()} titulo="Movimentação por módulo" subtitulo={`Registros de cada módulo ${NOME_GRAO[grao]}`}>
            <div className="break-inside-avoid rounded-2xl border border-gray-200 p-4">
              <Legenda itens={modulos.map((m) => ({ rotulo: MODULO[m].curto, cor: COR[m] }))} />
              <Linhas altura={190} rotulos={rotulos} series={modulos.map((m) => ({ nome: m, cor: COR[m], valores: r.serie.map((p) => p[m]) }))} />
            </div>
          </Secao>
        )}

        {tem("animais") && r.abrigo.total > 0 && (
          <Secao numero={proxima()} titulo="Situação do abrigo hoje" subtitulo="Animais cadastrados que não foram adotados nem passaram por eutanásia · não depende do período">
            <div className="grid break-inside-avoid grid-cols-2 items-center gap-6 rounded-2xl border border-gray-200 p-5 sm:grid-cols-5 print:grid-cols-5">
              <div className="col-span-2 sm:col-span-1 print:col-span-1">
                <p className="text-5xl font-bold leading-none tabular-nums">{numero(r.abrigo.total)}</p>
                <p className="mt-1 text-xs text-gray-600">{r.abrigo.total === 1 ? "animal no abrigo" : "animais no abrigo"}</p>
              </div>
              <Anel valor={r.abrigo.castrados} total={r.abrigo.total} cor={COR.castracoes} rotulo="castrados" />
              <Anel valor={r.abrigo.vacinados} total={r.abrigo.total} cor={COR.adocoes} rotulo="vacinados" />
              <Anel valor={r.abrigo.vermifugados} total={r.abrigo.total} cor={COR.animais} rotulo="vermifugados" />
              <Anel valor={r.abrigo.medicacao} total={r.abrigo.total} cor={COR.supatas} rotulo="precisam de medicação" />
            </div>
          </Secao>
        )}

        {!vazio && comAnimal.length > 0 && (
          <Secao numero={proxima()} titulo="Espécies atendidas" subtitulo="Proporção de cada espécie nos registros de cada módulo">
            <div className="break-inside-avoid rounded-2xl border border-gray-200 p-5">
              <Legenda itens={[...especies.map((e) => ({ rotulo: e.plural, cor: COR_ESPECIE[e.chave] })), { rotulo: "Sem informação", cor: SEM_INFO_COR }]} />
              <ul className="mt-3 flex flex-col gap-2.5">
                {comAnimal.map((m) => {
                  const dados = r.especiePorModulo[m];
                  const partes = [
                    ...especies.map((e) => ({ chave: e.chave, rotulo: e.plural, valor: dados[e.chave], cor: COR_ESPECIE[e.chave] })),
                    { chave: "sem", rotulo: "Sem informação", valor: dados.naoInformado, cor: SEM_INFO_COR },
                  ];
                  const soma = partes.reduce((s, p) => s + p.valor, 0);
                  return (
                    <li key={m} className="grid grid-cols-[7rem_1fr_2.5rem] items-center gap-3 text-[11px]">
                      <span className="font-semibold text-gray-700">{MODULO[m].curto}</span>
                      <span className="flex h-5 overflow-hidden rounded-md bg-[#f1f1ee]">
                        {soma > 0 &&
                          partes.map((p) =>
                            p.valor > 0 ? (
                              <span
                                key={p.chave}
                                className="flex items-center justify-center text-[9px] font-bold text-white"
                                style={{ width: `${(p.valor / soma) * 100}%`, backgroundColor: p.cor }}
                                title={`${p.rotulo}: ${p.valor}`}
                              >
                                {p.valor / soma >= 0.12 ? numero(p.valor) : ""}
                              </span>
                            ) : null,
                          )}
                      </span>
                      <span className="text-right font-bold tabular-nums">{numero(soma)}</span>
                    </li>
                  );
                })}
              </ul>
            </div>
          </Secao>
        )}

        {!vazio && (
          <Secao numero={proxima()} titulo="Detalhes por módulo" subtitulo="Mesmos recortes do painel da tela inicial" inteira={false}>
            <div className="flex flex-col gap-4 print:gap-3">
              {tem("animais") && (
                <CartaoModulo chave="animais" titulo="Animais cadastrados" total={r.totais.animais}>
                  <Ranking titulo="Sexo" itens={r.animais.porSexo} cor={COR.animais} />
                  <Ranking titulo="Porte" itens={r.animais.porPorte} cor={COR.animais} />
                  <Ranking titulo="Temperamento" itens={r.animais.porTemperamento} cor={COR.animais} />
                </CartaoModulo>
              )}
              {tem("supatas") && (
                <CartaoModulo chave="supatas" titulo="Resgates SUPATAS" total={r.totais.supatas}>
                  <Ranking titulo="Situação do animal" itens={r.supatas.porSituacao} cor={COR.supatas} />
                  <Ranking titulo="Sexo" itens={r.supatas.porSexo} cor={COR.supatas} />
                </CartaoModulo>
              )}
              {tem("adocoes") && (
                <CartaoModulo chave="adocoes" titulo="Adoções" total={r.totais.adocoes}>
                  <Ranking titulo="Cidade" itens={r.adocoes.porCidade} cor={COR.adocoes} />
                  <Ranking titulo="Sexo do animal" itens={r.adocoes.porSexo} cor={COR.adocoes} />
                </CartaoModulo>
              )}
              {(tem("castracoes") || tem("cirurgias")) && (
                <CartaoModulo
                  chave={tem("castracoes") ? "castracoes" : "cirurgias"}
                  titulo={[tem("castracoes") && "Castrações", tem("cirurgias") && "Cirurgias"].filter(Boolean).join(" e ")}
                  total={(tem("castracoes") ? r.totais.castracoes : 0) + (tem("cirurgias") ? r.totais.cirurgias : 0)}
                >
                  <Ranking
                    titulo="Procedimentos"
                    itens={procedimentos}
                    cor={COR.castracoes}
                    corDoItem={(i) => (procedimentos[i].tipo === "Cirurgia" ? COR.cirurgias : COR.castracoes)}
                  />
                  <div className="min-w-0 break-inside-avoid">
                    <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-gray-500">
                      Bairros atendidos · {numero(r.procedimentos.bairrosDistintos)} no total
                    </p>
                    <ul className="flex flex-col gap-1.5">
                      {r.procedimentos.porBairro.map((b) => {
                        const cas = tem("castracoes") ? b.castracoes : 0;
                        const cir = tem("cirurgias") ? b.cirurgias : 0;
                        const maximo = Math.max(1, ...r.procedimentos.porBairro.map((x) => x.total));
                        if (cas + cir === 0) return null;
                        return (
                          <li key={b.rotulo} className="grid grid-cols-[minmax(0,7.5rem)_1fr_auto] items-center gap-2 text-[11px]">
                            <span className="truncate text-gray-800">{b.rotulo}</span>
                            <span className="flex h-2 overflow-hidden rounded-full bg-[#f1f1ee]">
                              <span style={{ width: `${(cas / maximo) * 100}%`, backgroundColor: COR.castracoes }}></span>
                              <span style={{ width: `${(cir / maximo) * 100}%`, backgroundColor: COR.cirurgias }}></span>
                            </span>
                            <strong className="w-6 text-right tabular-nums">{numero(cas + cir)}</strong>
                          </li>
                        );
                      })}
                    </ul>
                    {tem("castracoes") && tem("cirurgias") && (
                      <div className="mt-2">
                        <Legenda itens={[{ rotulo: "Castrações", cor: COR.castracoes }, { rotulo: "Cirurgias", cor: COR.cirurgias }]} />
                      </div>
                    )}
                  </div>
                </CartaoModulo>
              )}
              {tem("hipossuficiencia") && (
                <CartaoModulo chave="hipossuficiencia" titulo="Declarações de hipossuficiência" total={r.totais.hipossuficiencia}>
                  <Ranking titulo="Motivos declarados" itens={r.hipossuficiencia.motivos} cor={COR.hipossuficiencia} />
                  <Ranking titulo="Documento do representante" itens={r.hipossuficiencia.porTipoDocumento} cor={COR.hipossuficiencia} />
                </CartaoModulo>
              )}
              {tem("eutanasia") && (
                <CartaoModulo chave="eutanasia" titulo="Eutanásias" total={r.totais.eutanasia}>
                  <Ranking titulo="Cidade" itens={r.eutanasia.porCidade} cor={COR.eutanasia} />
                  <Ranking titulo="Bairro" itens={r.eutanasia.porBairro} cor={COR.eutanasia} />
                  <Ranking titulo="Sexo" itens={r.eutanasia.porSexo} cor={COR.eutanasia} />
                </CartaoModulo>
              )}
            </div>
          </Secao>
        )}

        {observacoes.trim() && (
          <Secao numero={proxima()} titulo="Observações" inteira={false}>
            <p className="whitespace-pre-wrap break-words rounded-2xl border-l-4 border-[#FFD900] bg-[#FAFAF7] p-5 text-sm leading-relaxed">
              {observacoes.trim()}
            </p>
          </Secao>
        )}

        <div className="break-inside-avoid">

          <footer className="mt-10 flex justify-end text-xs print:mt-8">
            <p className="text-right text-gray-600">
              Emitido em {new Date(r.geradoEm).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}
              <br />
              por {r.emitidoPor}
            </p>
          </footer>
        </div>
      </div>
    </article>
  );
}
