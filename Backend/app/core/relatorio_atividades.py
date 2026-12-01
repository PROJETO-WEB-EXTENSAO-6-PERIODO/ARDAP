"""Relatorio de atividades (prestacao de contas) de um periodo.

Usa os mesmos numeros do painel da tela inicial, para os dois nunca
divergirem, e tira o que pode identificar alguem: nada de nomes, documentos
ou contatos, e cidades/bairros com poucos registros sao somados.
"""

from calendar import monthrange
from collections import Counter
from dataclasses import dataclass
from datetime import date, timedelta

from sqlalchemy.orm import Session

from app.core.horario import agora

MINIMO_LOCAL = 3
SEM_INFORMACAO = "Não informado"
OUTROS_LOCAIS = "Outros locais"
AGRUPADOS = ("Demais", OUTROS_LOCAIS)

ROTULOS = {
    "cao": "Cão", "cão": "Cão", "canino": "Cão",
    "gato": "Gato", "felino": "Gato",
    "outro": "Outro", "outros": "Outros",
    "macho": "Macho", "femea": "Fêmea",
    "pequeno": "Pequeno", "medio": "Médio", "grande": "Grande",
    "docil": "Dócil", "medroso": "Medroso", "arisco": "Arisco",
    "agressivo": "Agressivo", "desconhecido": "Desconhecido",
    "acidentado": "Acidentado", "doente": "Doente", "castracao": "Castração",
}


@dataclass(frozen=True)
class Modulo:
    """Tabela de um modulo e a data que vale para o periodo."""

    titulo: str
    tabela: str
    data: str
    juncao: str = ""


MODULOS: dict[str, Modulo] = {
    "animais": Modulo("Animais cadastrados", "animais", "DATE(t.created_at)"),
    "supatas": Modulo(
        "Resgates SUPATAS", "supatas_intake",
        "COALESCE(t.data_encaminhamento, DATE(t.created_at))",
    ),
    "adocoes": Modulo(
        "Adoções", "termo_adocao",
        "COALESCE(t.data_assinatura, DATE(t.created_at))",
        juncao="LEFT JOIN animais a ON a.id = t.animal_id",
    ),
    "castracoes": Modulo(
        "Castrações", "castracao", "COALESCE(t.data_assinatura, DATE(t.created_at))",
    ),
    "cirurgias": Modulo(
        "Cirurgias", "cirurgia", "COALESCE(t.data_assinatura, DATE(t.created_at))",
    ),
    "eutanasias": Modulo(
        "Eutanásias", "eutanasia", "COALESCE(t.data_declaracao, DATE(t.created_at))",
    ),
    "hipossuficiencias": Modulo(
        "Declarações de hipossuficiência", "hipossuficiencia",
        "COALESCE(t.data_declaracao, DATE(t.created_at))",
    ),
}


def periodo_anterior(inicio: date, fim: date) -> tuple[date, date]:
    """Meses inteiros comparam com meses inteiros; o resto, com os mesmos dias."""
    ultimo_dia = monthrange(fim.year, fim.month)[1]
    if inicio.day == 1 and fim.day == ultimo_dia:
        meses = (fim.year - inicio.year) * 12 + fim.month - inicio.month + 1
        total = inicio.year * 12 + inicio.month - 1 - meses
        return date(total // 12, total % 12 + 1, 1), inicio - timedelta(days=1)
    dias = (fim - inicio).days + 1
    return inicio - timedelta(days=dias), inicio - timedelta(days=1)


def _agrupar(linhas) -> Counter:
    """Junta grafias que so diferem em maiusculas e espacos."""
    grafias: dict[str, Counter] = {}
    for valor, total in linhas:
        limpo = " ".join(str(valor).split()) if valor is not None else ""
        chave = limpo.casefold()
        rotulo = ROTULOS.get(chave, limpo) or SEM_INFORMACAO
        grafias.setdefault(rotulo.casefold(), Counter())[rotulo] += int(total)
    return Counter({c.most_common(1)[0][0]: c.total() for c in grafias.values()})


def proteger_locais(itens: list[dict]) -> list[dict]:
    """Soma em 'Outros locais' os lugares com menos de MINIMO_LOCAL registros.

    Os campos numericos extras (ex.: castracoes/cirurgias por bairro) sao
    somados junto. 'Não informado' fica sempre por ultimo.
    """
    visiveis: list[dict] = []
    resto: dict | None = None
    sem_info: dict | None = None
    for item in itens:
        if item["rotulo"] == SEM_INFORMACAO:
            sem_info = dict(item)
        elif item["rotulo"] in AGRUPADOS or item["total"] < MINIMO_LOCAL:
            if resto is None:
                resto = {**{k: 0 for k, v in item.items() if isinstance(v, int)}}
            for k, v in item.items():
                if isinstance(v, int):
                    resto[k] = resto.get(k, 0) + v
        else:
            visiveis.append(dict(item))
    if resto:
        visiveis.append({"rotulo": OUTROS_LOCAIS, **resto})
    if sem_info:
        visiveis.append(sem_info)
    return visiveis


def gerar(
    db: Session, inicio: date, fim: date, especie: str | None, emitido_por: str
) -> dict:
    # importado aqui: o painel usa MODULOS e _agrupar deste arquivo
    from app.core import painel

    dados = painel.gerar(db, inicio, fim, especie, comparar=True)
    procedimentos = dados["procedimentos"]
    procedimentos.pop("ultimos", None)
    procedimentos.pop("tutoresUnicos", None)
    procedimentos["porBairro"] = proteger_locais(procedimentos["porBairro"])
    dados["adocoes"]["porCidade"] = proteger_locais(dados["adocoes"]["porCidade"])
    dados["eutanasia"]["porCidade"] = proteger_locais(dados["eutanasia"]["porCidade"])
    dados["eutanasia"]["porBairro"] = proteger_locais(dados["eutanasia"]["porBairro"])
    return {
        **dados,
        "geradoEm": agora().isoformat(timespec="seconds"),
        "emitidoPor": emitido_por,
    }
