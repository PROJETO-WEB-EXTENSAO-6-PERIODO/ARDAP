"""Numeros do painel da tela inicial, filtrados por periodo e especie.

As datas de cada modulo sao as mesmas do relatorio de atividades, para os
dois mostrarem os mesmos totais. O volume e pequeno, entao as linhas do
periodo sao lidas uma vez e agregadas aqui, sem SQL especifico de banco.
"""

from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from contextvars import copy_context
from dataclasses import dataclass
from datetime import date, datetime, timedelta
from typing import Callable, Literal

from sqlalchemy import text
from sqlalchemy.orm import Session

from app.core.horario import agora
from app.core.relatorio_atividades import MODULOS as MODULOS_RELATORIO
from app.core.relatorio_atividades import _agrupar, periodo_anterior

Especie = Literal["cao", "gato", "outro"]
Granularidade = Literal["dia", "semana", "mes", "ano"]

SEM_INFORMACAO = "Não informado"
LIMITE_RANKING = 8
ULTIMOS_PROCEDIMENTOS = 8

CAES = {"cao", "cão", "canino", "canina", "cachorro", "cachorra", "cadela"}
GATOS = {"gato", "gata", "felino", "felina"}
DOCUMENTOS = {
    "rg": "RG", "cpf": "CPF", "cnh": "CNH", "rne": "RNE",
    "passaporte": "Passaporte", "outro": "Outro",
}

JUNCAO_ANIMAL = "LEFT JOIN animais a ON a.id = t.animal_id"


@dataclass(frozen=True)
class Fonte:
    """Como ler um modulo: colunas extras, se tem animal e de onde vem a especie."""

    chave: str
    relatorio: str
    colunas: tuple[str, ...]
    especie: tuple[str, ...] = ()
    juncao: str = JUNCAO_ANIMAL


FONTES = [
    Fonte("animais", "animais", ("t.sexo", "t.porte", "t.temperamento"), ("t.especie",), ""),
    Fonte("supatas", "supatas", ("t.situacao_animal", "t.sexo"), ("a.especie", "t.especie")),
    Fonte("adocoes", "adocoes", ("a.sexo", "t.cidade"), ("a.especie", "t.especie_adocao")),
    Fonte(
        "castracoes", "castracoes",
        ("t.id", "t.procedimento", "t.bairro", "t.cpf_cnpj", "t.nome_animal",
         "a.nome", "t.proprietario_responsavel"),
        ("a.especie", "t.especie"),
    ),
    Fonte(
        "cirurgias", "cirurgias",
        ("t.id", "t.procedimento", "t.bairro", "t.cpf_cnpj", "t.nome_animal",
         "a.nome", "t.proprietario_responsavel"),
        ("a.especie", "t.especie"),
    ),
    Fonte("hipossuficiencia", "hipossuficiencias", (
        "t.nao_possui_trabalho_remunerado", "t.nao_possui_renda",
        "t.renda_ate_meio_salario_per_capita", "t.outro_motivo",
        "t.tipo_documento_representante",
        "(SELECT COUNT(*) FROM hipossuficiencia_anexos x WHERE x.hipossuficiencia_id = t.id)",
    ), juncao=""),
    Fonte("eutanasia", "eutanasias", ("t.sexo", "t.cidade", "t.bairro"), ("a.especie", "t.especie")),
]
CHAVES = [f.chave for f in FONTES]


def normalizar_especie(*valores: str | None) -> str | None:
    """Primeiro valor preenchido, como cao/gato/outro (texto livre incluido)."""
    for valor in valores:
        limpo = " ".join(str(valor or "").split()).casefold()
        if not limpo:
            continue
        if limpo in CAES:
            return "cao"
        if limpo in GATOS:
            return "gato"
        return "outro"
    return None


def _como_data(valor) -> date:
    if isinstance(valor, datetime):
        return valor.date()
    if isinstance(valor, date):
        return valor
    return date.fromisoformat(str(valor)[:10])


@dataclass
class Linha:
    data: date
    especie: str | None
    valores: tuple


def _ler(db: Session, fonte: Fonte, inicio: date, fim: date, especie: str | None) -> list[Linha]:
    modulo = MODULOS_RELATORIO[fonte.relatorio]
    colunas = ", ".join((modulo.data, *fonte.especie, *fonte.colunas))
    juncao = modulo.juncao or fonte.juncao
    resultado = db.execute(
        text(
            f"SELECT {colunas} FROM {modulo.tabela} t {juncao} "
            f"WHERE {modulo.data} BETWEEN :inicio AND :fim"
        ),
        {"inicio": inicio, "fim": fim},
    ).all()
    n = len(fonte.especie)
    linhas = []
    for registro in resultado:
        esp = normalizar_especie(*registro[1:1 + n]) if n else None
        # filtro de especie nao se aplica a modulos sem animal (hipossuficiencia)
        if especie and n and esp != especie:
            continue
        linhas.append(Linha(_como_data(registro[0]), esp, tuple(registro[1 + n:])))
    return linhas


def _em_paralelo(db: Session, tarefas: dict[str, Callable[[Session], object]]) -> dict:
    """Roda cada consulta numa conexao propria, ao mesmo tempo.

    No banco em nuvem cada consulta custa uma ida e volta pela rede; em
    paralelo o painel espera so a mais lenta. No SQLite (testes) roda em serie.
    """
    bind = db.get_bind()
    if bind.dialect.name == "sqlite":
        return {nome: tarefa(db) for nome, tarefa in tarefas.items()}

    def rodar(tarefa):
        with Session(bind=bind) as sessao:
            return tarefa(sessao)

    with ThreadPoolExecutor(max_workers=len(tarefas)) as grupo:
        # copia o contexto para a medicao de tempo (Server-Timing) contar estas consultas
        futuros = {nome: grupo.submit(copy_context().run, rodar, tarefa) for nome, tarefa in tarefas.items()}
        return {nome: futuro.result() for nome, futuro in futuros.items()}


def granularidade(inicio: date, fim: date) -> Granularidade:
    dias = (fim - inicio).days + 1
    if dias <= 45:
        return "dia"
    if dias <= 190:
        return "semana"
    if dias <= 366 * 3:
        return "mes"
    return "ano"


def _inicio_balde(dia: date, grao: Granularidade) -> date:
    if grao == "dia":
        return dia
    if grao == "semana":
        return dia - timedelta(days=dia.weekday())
    if grao == "mes":
        return dia.replace(day=1)
    return dia.replace(month=1, day=1)


def _proximo_balde(dia: date, grao: Granularidade) -> date:
    if grao == "dia":
        return dia + timedelta(days=1)
    if grao == "semana":
        return dia + timedelta(days=7)
    if grao == "mes":
        return (dia.replace(day=28) + timedelta(days=4)).replace(day=1)
    return dia.replace(year=dia.year + 1)


def _baldes(inicio: date, fim: date, grao: Granularidade) -> list[tuple[date, date]]:
    """Intervalos do grafico, recortados ao periodo pedido."""
    baldes = []
    atual = _inicio_balde(inicio, grao)
    while atual <= fim:
        proximo = _proximo_balde(atual, grao)
        baldes.append((max(atual, inicio), min(proximo - timedelta(days=1), fim)))
        atual = proximo
    return baldes


def _ranking(valores, limite: int = LIMITE_RANKING) -> list[dict]:
    """Maiores primeiro; o excedente vira 'Demais' e 'Não informado' vai ao fim."""
    contagem = _agrupar(Counter(valores).items())
    informados = sorted(
        ((k, v) for k, v in contagem.items() if k != SEM_INFORMACAO),
        key=lambda item: (-item[1], item[0].casefold()),
    )
    linhas = informados[:limite]
    sobra = sum(v for _, v in informados[limite:])
    if sobra:
        linhas.append(("Demais", sobra))
    if contagem.get(SEM_INFORMACAO):
        linhas.append((SEM_INFORMACAO, contagem[SEM_INFORMACAO]))
    return [{"rotulo": k, "total": v} for k, v in linhas]


def _abrigo(db: Session, especie: str | None) -> dict:
    """Retrato de hoje: animais que nao foram adotados nem passaram por eutanasia."""
    linhas = db.execute(text(
        "SELECT a.especie, a.castrado, a.vacinado, a.vermifugado, a.medicacao_necessaria "
        "FROM animais a "
        "WHERE NOT EXISTS (SELECT 1 FROM termo_adocao t WHERE t.animal_id = a.id) "
        "AND NOT EXISTS (SELECT 1 FROM eutanasia e WHERE e.animal_id = a.id)"
    )).all()
    if especie:
        linhas = [l for l in linhas if normalizar_especie(l[0]) == especie]
    return {
        "total": len(linhas),
        "castrados": sum(1 for l in linhas if l[1]),
        "vacinados": sum(1 for l in linhas if l[2]),
        "vermifugados": sum(1 for l in linhas if l[3]),
        "medicacao": sum(1 for l in linhas if l[4]),
    }


def primeira_data(db: Session) -> date | None:
    """Data do registro mais antigo de todos os modulos, numa consulta so."""
    partes = " UNION ALL ".join(
        f"SELECT MIN({MODULOS_RELATORIO[f.relatorio].data}) AS d FROM {MODULOS_RELATORIO[f.relatorio].tabela} t"
        for f in FONTES
    )
    datas = [_como_data(v) for v in db.execute(text(partes)).scalars() if v]
    return min(datas) if datas else None


def _por_especie(linhas: list[Linha]) -> dict:
    contagem = Counter(l.especie for l in linhas)
    return {k: contagem.get(k, 0) for k in ("cao", "gato", "outro")} | {
        "naoInformado": contagem.get(None, 0)
    }


def _bairros_por_tipo(castracoes: list[Linha], cirurgias: list[Linha]) -> list[dict]:
    """Ranking de bairros com a parte de castracoes e a de cirurgias em cada um."""
    por_tipo = {
        "castracoes": _agrupar(Counter(l.valores[2] for l in castracoes).items()),
        "cirurgias": _agrupar(Counter(l.valores[2] for l in cirurgias).items()),
    }
    ranking = _ranking(l.valores[2] for l in [*castracoes, *cirurgias])
    listados = {i["rotulo"] for i in ranking if i["rotulo"] != "Demais"}
    for item in ranking:
        for tipo, contagem in por_tipo.items():
            if item["rotulo"] == "Demais":
                item[tipo] = sum(v for k, v in contagem.items() if k not in listados)
            else:
                item[tipo] = contagem.get(item["rotulo"], 0)
    return ranking


def _procedimentos(castracoes: list[Linha], cirurgias: list[Linha]) -> dict:
    # valores: id, procedimento, bairro, cpf, nome_animal, nome do animal vinculado, tutor
    todos = [("castracoes", "Castração", l) for l in castracoes] + [
        ("cirurgias", "Cirurgia", l) for l in cirurgias
    ]
    tipos: dict[str, Counter] = {"Castração": Counter(), "Cirurgia": Counter()}
    for _, tipo, l in todos:
        tipos[tipo][l.valores[1]] += 1
    ranking = []
    for tipo, contagem in tipos.items():
        for item in _ranking(contagem.elements(), limite=6):
            ranking.append({**item, "tipo": tipo})
    ranking.sort(key=lambda x: (x["rotulo"] in ("Demais", SEM_INFORMACAO), -x["total"]))

    recentes = sorted(todos, key=lambda x: (x[2].data, x[2].valores[0]), reverse=True)
    return {
        "porProcedimento": ranking,
        "porBairro": _bairros_por_tipo(castracoes, cirurgias),
        "bairrosDistintos": len(
            [b for b in _agrupar(Counter(l.valores[2] for _, _, l in todos).items()) if b != SEM_INFORMACAO]
        ),
        "tutoresUnicos": len({l.valores[3] for _, _, l in todos if l.valores[3]}),
        "ultimos": [
            {
                "rota": rota,
                "id": l.valores[0],
                "tipo": tipo,
                "animal": l.valores[5] or l.valores[4] or SEM_INFORMACAO,
                "tutor": l.valores[6] or SEM_INFORMACAO,
                "bairro": l.valores[2] or SEM_INFORMACAO,
                "procedimento": l.valores[1] or SEM_INFORMACAO,
                "data": l.data.isoformat(),
            }
            for rota, tipo, l in recentes[:ULTIMOS_PROCEDIMENTOS]
        ],
    }


def gerar(db: Session, inicio: date, fim: date, especie: str | None, comparar: bool) -> dict:
    # uma leitura por modulo cobrindo o periodo e o anterior, todas em paralelo
    ini_ant, fim_ant = periodo_anterior(inicio, fim)
    desde = ini_ant if comparar else inicio
    tarefas: dict[str, Callable[[Session], object]] = {
        f.chave: (lambda s, f=f: _ler(s, f, desde, fim, especie)) for f in FONTES
    }
    tarefas["_abrigo"] = lambda s: _abrigo(s, especie)
    lido = _em_paralelo(db, tarefas)
    abrigo = lido.pop("_abrigo")
    dados = {chave: [l for l in linhas if l.data >= inicio] for chave, linhas in lido.items()}
    grao = granularidade(inicio, fim)
    baldes = _baldes(inicio, fim, grao)

    serie = []
    contagens = {
        chave: Counter(_inicio_balde(l.data, grao) for l in linhas)
        for chave, linhas in dados.items()
    }
    for ini, fim_balde in baldes:
        chave_balde = _inicio_balde(ini, grao)
        serie.append({
            "inicio": ini.isoformat(),
            "fim": fim_balde.isoformat(),
            **{chave: contagens[chave].get(chave_balde, 0) for chave in CHAVES},
        })

    anterior = None
    totais_anteriores = None
    if comparar:
        anterior = {"inicio": ini_ant.isoformat(), "fim": fim_ant.isoformat()}
        totais_anteriores = {
            chave: sum(1 for l in linhas if ini_ant <= l.data <= fim_ant)
            for chave, linhas in lido.items()
        }

    animais = dados["animais"]
    supatas = dados["supatas"]
    adocoes = dados["adocoes"]
    hipo = dados["hipossuficiencia"]
    eutanasia = dados["eutanasia"]

    return {
        "geradoEm": agora().isoformat(timespec="seconds"),
        "filtro": {
            "inicio": inicio.isoformat(),
            "fim": fim.isoformat(),
            "especie": especie,
            "granularidade": grao,
        },
        "anterior": anterior,
        "totais": {chave: len(linhas) for chave, linhas in dados.items()},
        "totaisAnteriores": totais_anteriores,
        "serie": serie,
        "especiePorModulo": {
            chave: _por_especie(dados[chave])
            for chave in ("animais", "supatas", "adocoes", "castracoes", "cirurgias", "eutanasia")
        },
        "abrigo": abrigo,
        "animais": {
            "porSexo": _ranking(l.valores[0] for l in animais),
            "porPorte": _ranking(l.valores[1] for l in animais),
            "porTemperamento": _ranking(l.valores[2] for l in animais),
        },
        "supatas": {
            "porSituacao": _ranking(l.valores[0] for l in supatas),
            "porSexo": _ranking(l.valores[1] for l in supatas),
        },
        "adocoes": {
            "porSexo": _ranking(l.valores[0] for l in adocoes),
            "porCidade": _ranking(l.valores[1] for l in adocoes),
            "cidadesDistintas": len({
                " ".join(str(l.valores[1]).split()).casefold()
                for l in adocoes if l.valores[1] and str(l.valores[1]).strip()
            }),
        },
        "procedimentos": _procedimentos(dados["castracoes"], dados["cirurgias"]),
        "hipossuficiencia": {
            # "Outro motivo" saiu do formulario: so aparece em registros antigos
            "motivos": [
                {"rotulo": rotulo, "total": total}
                for rotulo, total in (
                    ("Sem trabalho remunerado", sum(1 for l in hipo if l.valores[0])),
                    ("Sem renda", sum(1 for l in hipo if l.valores[1])),
                    ("Renda até meio salário per capita", sum(1 for l in hipo if l.valores[2])),
                    ("Outro motivo", sum(1 for l in hipo if l.valores[3] and str(l.valores[3]).strip())),
                )
                if total or rotulo != "Outro motivo"
            ],
            "porTipoDocumento": _ranking(
                DOCUMENTOS.get(str(l.valores[4]).casefold(), l.valores[4]) for l in hipo
            ),
            "comAnexos": sum(1 for l in hipo if l.valores[5]),
        },
        "eutanasia": {
            "porSexo": _ranking(l.valores[0] for l in eutanasia),
            "porCidade": _ranking(l.valores[1] for l in eutanasia),
            "porBairro": _ranking(l.valores[2] for l in eutanasia),
        },
    }
