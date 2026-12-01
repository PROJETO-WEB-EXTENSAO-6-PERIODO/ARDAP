import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../services/api";
import {
  carregarResumo,
  chancePct,
  deCada10,
  decimal,
  FAIXAS,
  FATORES,
  forca,
  ICONES_FATOR,
  mensagemErro,
  type Previsao,
  type PrevisaoAnimal,
  type ResumoModelo,
} from "../services/ia";
import { Aviso } from "./Avisos";

export function BarraPontuacao({
  valor,
  classe,
  limites,
}: {
  valor: number;
  classe: string;
  limites?: { baixa: number; alta: number };
}) {
  return (
    <div className="relative h-2.5 w-full rounded-full bg-gray-100">
      <div
        className={`h-full rounded-full ${classe}`}
        style={{ width: `${Math.max(3, valor * 100)}%` }}
      ></div>
      {limites &&
        [limites.baixa, limites.alta].map((l) => (
          <span
            key={l}
            aria-hidden="true"
            className="absolute -top-0.5 h-3.5 w-px bg-gray-400"
            style={{ left: `${l * 100}%` }}
          ></span>
        ))}
    </div>
  );
}

/** Anel com a porcentagem no meio. */
export function AnelChance({ chance, cor, tamanho = 148 }: { chance: number; cor: string; tamanho?: number }) {
  const raio = 52;
  const volta = 2 * Math.PI * raio;
  return (
    <svg
      viewBox="0 0 120 120"
      width={tamanho}
      height={tamanho}
      role="img"
      aria-label={`${chancePct(chance)} de chance de adoção em 30 dias`}
    >
      <circle cx={60} cy={60} r={raio} fill="none" stroke="currentColor" strokeWidth={11} className="text-gray-100" />
      <circle
        cx={60}
        cy={60}
        r={raio}
        fill="none"
        stroke={cor}
        strokeWidth={11}
        strokeLinecap="round"
        strokeDasharray={`${Math.max(0.01, chance) * volta} ${volta}`}
        transform="rotate(-90 60 60)"
      />
      <text x={60} y={62} textAnchor="middle" fontSize={30} fontWeight={800} fill="currentColor" className="text-tinta">
        {chancePct(chance)}
      </text>
      <text x={60} y={80} textAnchor="middle" fontSize={9.5} fill="currentColor" className="text-gray-500">
        em 30 dias
      </text>
    </svg>
  );
}

/** 10 patinhas: quantas de cada 10 costumam ser adotadas. */
export function Patinhas({ chance, cor }: { chance: number; cor: string }) {
  const n = deCada10(chance);
  return (
    <div aria-hidden="true" className="flex flex-wrap gap-1.5">
      {Array.from({ length: 10 }, (_, i) => (
        <i
          key={i}
          className="bi bi-heart-fill text-xl leading-none"
          style={{ color: i < n ? cor : "var(--t-borda-leve)" }}
        ></i>
      ))}
    </div>
  );
}

/** Explicacao da chance em linguagem simples (usada na ficha do animal e na simulacao). */
export function ExplicacaoChance({
  previsao,
  diasNoAbrigo,
  limites,
}: {
  previsao: Previsao;
  diasNoAbrigo?: number;
  limites?: { baixa: number; alta: number };
}) {
  const faixa = FAIXAS[previsao.faixa];
  const n = deCada10(previsao.chance);
  const media = previsao.chance_media;
  const diferenca = media === null ? 0 : previsao.chance - media;
  const comparacao =
    media === null
      ? null
      : Math.abs(diferenca) < 0.04
        ? "perto da média"
        : diferenca > 0
          ? "acima da média"
          : "abaixo da média";
  const ajudam = previsao.fatores.filter((f) => f.impacto > 0);
  const atrapalham = previsao.fatores.filter((f) => f.impacto < 0);

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-1 items-center gap-6 md:grid-cols-[auto_1fr]">
        <div className="flex flex-col items-center gap-2">
          <AnelChance chance={previsao.chance} cor={faixa.cor} />
          <span className={`rounded-full px-3 py-1 text-xs font-bold ${faixa.classe}`}>{faixa.titulo}</span>
        </div>

        <div className="flex min-w-0 flex-col gap-4">
          <div>
            <p className="text-base leading-snug text-tinta">
              De cada <strong>10 animais</strong> com esse perfil, cerca de{" "}
              <strong style={{ color: faixa.cor }}>{n === 0 ? "nenhum" : n}</strong>{" "}
              {n === 1 ? "é adotado" : "são adotados"} em até {previsao.janela_dias} dias.
            </p>
            <div className="mt-2">
              <Patinhas chance={previsao.chance} cor={faixa.cor} />
            </div>
          </div>

          {media !== null && (
            <div>
              <div className="relative h-2.5 rounded-full bg-gray-100">
                <div className="h-full rounded-full" style={{ width: `${Math.max(2, previsao.chance * 100)}%`, backgroundColor: faixa.cor }}></div>
                <span
                  aria-hidden="true"
                  className="absolute -top-1 h-4.5 w-0.5 rounded bg-tinta"
                  style={{ left: `${media * 100}%` }}
                ></span>
              </div>
              <p className="mt-1.5 text-xs text-gray-500">
                <strong className="text-tinta">{chancePct(previsao.chance)}</strong>, {comparacao} dos animais (
                {chancePct(media)}, marcada pela linha).
              </p>
            </div>
          )}

          <p className="flex gap-2.5 rounded-xl p-3 text-sm leading-relaxed text-tinta" style={{ backgroundColor: `${faixa.cor}14` }}>
            <i aria-hidden="true" className={`bi ${faixa.icone} mt-0.5`} style={{ color: faixa.cor }}></i>
            <span>
              <strong>O que fazer: </strong>
              {faixa.acao}
            </span>
          </p>

          {diasNoAbrigo !== undefined && (
            <p className="text-sm text-gray-600">
              <i aria-hidden="true" className="bi bi-calendar3 mr-1.5"></i>
              Está no abrigo há{" "}
              <strong className="text-tinta">
                {diasNoAbrigo} {diasNoAbrigo === 1 ? "dia" : "dias"}
              </strong>
              {previsao.faixa === "baixa" && diasNoAbrigo > 30 && " e merece atenção especial na divulgação"}.
            </p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {[
          { titulo: "O que ajuda", itens: ajudam, icone: "bi-hand-thumbs-up-fill", cor: "text-green-600", verbo: "ajuda" },
          { titulo: "O que atrapalha", itens: atrapalham, icone: "bi-hand-thumbs-down-fill", cor: "text-red-600", verbo: "atrapalha" },
        ].map((grupo) => (
          <div key={grupo.titulo} className="rounded-xl border border-gray-100 p-4">
            <h3 className="mb-2.5 flex items-center gap-2 text-sm font-bold text-tinta">
              <i aria-hidden="true" className={`bi ${grupo.icone} ${grupo.cor}`}></i>
              {grupo.titulo}
            </h3>
            {grupo.itens.length === 0 ? (
              <p className="text-sm text-gray-500">Nada se destacou aqui.</p>
            ) : (
              <ul className="flex flex-col gap-2">
                {grupo.itens.map((f) => (
                  <li key={f.fator} className="flex items-center justify-between gap-3 text-sm">
                    <span className="flex items-center gap-2 text-tinta">
                      <i aria-hidden="true" className={`bi ${ICONES_FATOR[f.fator] ?? "bi-dot"} text-gray-400`}></i>
                      {FATORES[f.fator] ?? f.fator}
                    </span>
                    <span className={`shrink-0 text-xs font-semibold ${grupo.cor}`}>
                      {grupo.verbo} {forca(f.impacto_chance ?? f.impacto)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))}
      </div>

      <details className="group rounded-xl bg-[#F6F6F3] px-4 py-3 text-xs text-gray-600">
        <summary className="cursor-pointer select-none font-semibold text-tinta">
          Detalhes técnicos
        </summary>
        <div className="mt-2 flex flex-col gap-2 leading-relaxed">
          <p>
            Pontuação do modelo: <strong className="text-tinta">{decimal(previsao.probabilidade)}</strong> (de 0 a 1).
            {limites && <> Faixas: baixa abaixo de {decimal(limites.baixa)}, alta a partir de {decimal(limites.alta)}.</>}
          </p>
          {limites && <BarraPontuacao valor={previsao.probabilidade} classe={faixa.barra} limites={limites} />}
          <p>
            A porcentagem mostrada vem da comparação dessa pontuação com o que aconteceu de verdade nos testes do
            modelo. A pontuação sozinha exagera a chance. Os fatores comparam com um animal de 1 ano, sem raça
            definida, resgatado na rua e saudável. São padrões dos dados, não causas.
          </p>
        </div>
      </details>
    </div>
  );
}

export function CartaoIA({ animalId }: { animalId: number }) {
  const [previsao, setPrevisao] = useState<PrevisaoAnimal | null>(null);
  const [resumo, setResumo] = useState<ResumoModelo | null>(null);
  const [erro, setErro] = useState<{ texto: string; tentar: boolean } | null>(null);

  const carregar = useCallback(async () => {
    setErro(null);
    setPrevisao(null);
    try {
      const { data } = await api.post<PrevisaoAnimal>(`/ia/adocao/${animalId}`);
      setPrevisao(data);
    } catch (e) {
      const status = (e as { response?: { status?: number } }).response?.status;
      setErro({
        texto: mensagemErro(e, "Não foi possível calcular a chance de adoção."),
        tentar: status !== 409,
      });
    }
  }, [animalId]);

  useEffect(() => {
    void carregar();
    carregarResumo().then(setResumo).catch(() => {});
  }, [carregar]);

  return (
    <section
      aria-labelledby="titulo-ia"
      className="flex flex-col gap-5 rounded-2xl border border-gray-100 bg-superficie p-6 shadow-sm"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#FFD900] text-[22px] text-sobre-ouro">
            <i aria-hidden="true" className="bi bi-stars"></i>
          </div>
          <div>
            <h2 id="titulo-ia" className="text-lg font-bold text-tinta">
              Chance de ser adotado
            </h2>
            <p className="text-xs text-gray-500">Nos próximos 30 dias · estimativa da IA para ajudar na divulgação</p>
          </div>
        </div>
        <Link
          to="/ia/sobre"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-tinta underline-offset-4 hover:underline"
        >
          <i aria-hidden="true" className="bi bi-info-circle"></i>
          Como a IA calcula isso?
        </Link>
      </div>

      {!previsao && !erro && (
        <div role="status" className="flex items-center gap-3 text-sm text-gray-500">
          <div className="h-5 w-5 animate-spin rounded-full border-2 border-gray-300 border-t-[#1A1A1A]"></div>
          Calculando...
        </div>
      )}

      {erro && (
        <Aviso
          tipo={erro.tentar ? "erro" : "info"}
          titulo={null}
          acao={erro.tentar ? { rotulo: "Tentar novamente", onClick: () => void carregar() } : undefined}
        >
          {erro.texto}
        </Aviso>
      )}

      {previsao && <ExplicacaoChance previsao={previsao} diasNoAbrigo={previsao.dias_no_abrigo} limites={resumo?.faixas} />}

      <p className="border-t border-gray-100 pt-3 text-xs text-gray-500">
        A IA ajuda a decidir quem divulgar primeiro. Ela não decide sozinha e não deve ser usada para negar cuidado a
        nenhum animal.
      </p>
    </section>
  );
}
