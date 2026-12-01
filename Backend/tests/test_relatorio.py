"""Relatorio de atividades: mesmos numeros do painel, sem dados pessoais."""

import pytest

from app.core.relatorio_atividades import proteger_locais
from tests.test_painel import cenario  # noqa: F401  (fixture)

PERIODO = {"inicio": "2026-11-01", "fim": "2026-11-30"}


def _get(cliente, rota, **params):
    r = cliente.get(rota, params={**PERIODO, **params})
    assert r.status_code == 200, r.text
    return r.json()


def test_relatorio_bate_com_o_painel(cliente, cenario):  # noqa: F811
    relatorio = _get(cliente, "/relatorios/atividades")
    painel = _get(cliente, "/relatorios/painel")
    for chave in ("totais", "totaisAnteriores", "serie", "abrigo", "especiePorModulo", "anterior"):
        assert relatorio[chave] == painel[chave]
    assert relatorio["emitidoPor"]


def test_relatorio_filtra_especie(cliente, cenario):  # noqa: F811
    relatorio = _get(cliente, "/relatorios/atividades", especie="gato")
    assert relatorio["filtro"]["especie"] == "gato"
    assert relatorio["totais"]["animais"] == 1


def test_relatorio_sem_dados_pessoais(cliente, cenario):  # noqa: F811
    relatorio = _get(cliente, "/relatorios/atividades")
    assert "ultimos" not in relatorio["procedimentos"]
    assert "tutoresUnicos" not in relatorio["procedimentos"]
    texto = str(relatorio)
    for nome in ("Joao", "Maria", "Ana", "Rex"):
        assert nome not in texto
    # 1 adocao em Paulo Afonso: abaixo do minimo, vira "Outros locais"
    assert relatorio["adocoes"]["porCidade"] == [{"rotulo": "Outros locais", "total": 1}]


def test_excel_nao_existe_mais(cliente, cenario):  # noqa: F811
    assert cliente.get("/relatorios/atividades/excel", params=PERIODO).status_code in (404, 405)


@pytest.mark.parametrize("params", [
    {"inicio": "2026-12-01", "fim": "2026-11-01"},
    {"inicio": "2015-01-01", "fim": "2026-11-01"},
    {"inicio": "2026-11-01", "fim": "2026-11-30", "especie": "papagaio"},
])
def test_valida_parametros(cliente, params):
    assert cliente.get("/relatorios/atividades", params=params).status_code == 422


def test_proteger_locais_soma_pequenos_e_mantem_extras():
    itens = [
        {"rotulo": "Centro", "total": 5, "castracoes": 4, "cirurgias": 1},
        {"rotulo": "Moxotó", "total": 2, "castracoes": 2, "cirurgias": 0},
        {"rotulo": "Demais", "total": 3, "castracoes": 1, "cirurgias": 2},
        {"rotulo": "Não informado", "total": 1, "castracoes": 0, "cirurgias": 1},
    ]
    assert proteger_locais(itens) == [
        {"rotulo": "Centro", "total": 5, "castracoes": 4, "cirurgias": 1},
        {"rotulo": "Outros locais", "total": 5, "castracoes": 3, "cirurgias": 2},
        {"rotulo": "Não informado", "total": 1, "castracoes": 0, "cirurgias": 1},
    ]
