"""Painel da tela inicial: filtros de periodo e especie."""

from datetime import date, datetime

import pytest

from app.core import painel
from app.models.adocao import Adocao
from app.models.castracao import Castracao
from app.models.eutanasia import Eutanasia
from app.models.hipossuficiencia import Hipossuficiencia
from app.models.intake import SupatasIntake
from tests.conftest import criar_animal


@pytest.fixture()
def cenario(db):
    """Novembro/2026: 2 caes e 1 gato cadastrados, 1 adocao, 2 castracoes.
    Outubro/2026: 1 cao cadastrado (periodo anterior)."""
    rex = criar_animal(db, nome="Rex", especie="cao", created_at=datetime(2026, 11, 3))
    criar_animal(db, nome="Bob", especie="cao", created_at=datetime(2026, 11, 20), castrado=True)
    mia = criar_animal(db, nome="Mia", especie="gato", created_at=datetime(2026, 11, 10))
    criar_animal(db, nome="Tom", especie="cao", created_at=datetime(2026, 10, 15))
    db.add_all([
        Adocao(
            animal_id=mia.id, nome_adotante="Ana", endereco_residencial="Rua A",
            endereco_ficara_animal="mesmo", cidade="Paulo Afonso",
            data_assinatura=date(2026, 11, 12),
        ),
        # especie em texto livre, sem animal vinculado
        Castracao(proprietario_responsavel="Joao", especie="Cachorro",
                  procedimento="Orquiectomia", bairro="Centro",
                  data_assinatura=date(2026, 11, 5)),
        Castracao(proprietario_responsavel="Maria", especie=" FELINA ",
                  procedimento="OSH", bairro="Centro",
                  data_assinatura=date(2026, 11, 6)),
        SupatasIntake(nome_responsavel_encaminhamento="Servidor", animal_id=rex.id,
                      situacao_animal="acidentado", especie="gato",
                      data_encaminhamento=date(2026, 11, 2)),
        Hipossuficiencia(nome_representante="R", nome_imigrante="I",
                         nao_possui_renda=True, data_declaracao=date(2026, 11, 8)),
        Eutanasia(nome_responsavel="X", especie="gato", animal_id=None,
                  data_declaracao=date(2026, 9, 1)),
    ])
    db.commit()


def _painel(cliente, **params):
    r = cliente.get("/relatorios/painel", params=params)
    assert r.status_code == 200, r.text
    return r.json()


def test_totais_do_periodo_e_comparacao(cliente, cenario):
    p = _painel(cliente, inicio="2026-11-01", fim="2026-11-30")
    assert p["totais"]["animais"] == 3
    assert p["totais"]["adocoes"] == 1
    assert p["totais"]["castracoes"] == 2
    assert p["totais"]["eutanasia"] == 0
    # mes inteiro compara com o mes anterior inteiro
    assert p["anterior"] == {"inicio": "2026-10-01", "fim": "2026-10-31"}
    assert p["totaisAnteriores"]["animais"] == 1
    assert p["filtro"]["granularidade"] == "dia"


def test_serie_soma_os_totais(cliente, cenario):
    p = _painel(cliente, inicio="2026-09-01", fim="2026-11-30")
    assert p["filtro"]["granularidade"] == "semana"
    for chave, total in p["totais"].items():
        assert sum(item[chave] for item in p["serie"]) == total
    assert p["serie"][0]["inicio"] == "2026-09-01"
    assert p["serie"][-1]["fim"] == "2026-11-30"


def test_filtro_de_especie_entende_texto_livre_e_animal_vinculado(cliente, cenario):
    gatos = _painel(cliente, inicio="2026-11-01", fim="2026-11-30", especie="gato")
    assert gatos["totais"]["animais"] == 1
    assert gatos["totais"]["castracoes"] == 1  # " FELINA "
    assert gatos["totais"]["adocoes"] == 1
    # supatas diz gato, mas o animal vinculado (Rex) e cao: vale o cadastro
    assert gatos["totais"]["supatas"] == 0
    # hipossuficiencia nao tem animal: o filtro de especie nao se aplica
    assert gatos["totais"]["hipossuficiencia"] == 1

    caes = _painel(cliente, inicio="2026-11-01", fim="2026-11-30", especie="cao")
    assert caes["totais"]["castracoes"] == 1  # "Cachorro"
    assert caes["totais"]["supatas"] == 1
    assert caes["especiePorModulo"]["animais"] == {
        "cao": 2, "gato": 0, "outro": 0, "naoInformado": 0,
    }


def test_sem_inicio_mostra_tudo_sem_comparacao(cliente, cenario):
    p = _painel(cliente, fim="2026-11-30")
    assert p["filtro"]["inicio"] == "2026-09-01"
    assert p["anterior"] is None and p["totaisAnteriores"] is None
    assert p["totais"]["eutanasia"] == 1
    assert p["totais"]["animais"] == 4


def test_abrigo_hoje_ignora_adotados(cliente, cenario):
    p = _painel(cliente, inicio="2026-11-01", fim="2026-11-30")
    # 4 animais, Mia adotada
    assert p["abrigo"]["total"] == 3
    assert p["abrigo"]["castrados"] == 1
    assert _painel(cliente, inicio="2026-11-01", fim="2026-11-30", especie="gato")["abrigo"]["total"] == 0


def test_rankings_e_procedimentos(cliente, cenario):
    p = _painel(cliente, inicio="2026-11-01", fim="2026-11-30")
    assert p["adocoes"]["porCidade"] == [{"rotulo": "Paulo Afonso", "total": 1}]
    assert p["procedimentos"]["porBairro"] == [
        {"rotulo": "Centro", "total": 2, "castracoes": 2, "cirurgias": 0},
    ]
    assert p["procedimentos"]["bairrosDistintos"] == 1
    ultimos = p["procedimentos"]["ultimos"]
    assert [u["data"] for u in ultimos] == ["2026-11-06", "2026-11-05"]
    assert ultimos[0]["rota"] == "castracoes" and ultimos[0]["id"]
    assert p["hipossuficiencia"]["motivos"][1] == {"rotulo": "Sem renda", "total": 1}


@pytest.mark.parametrize("params", [
    {"inicio": "2026-12-01", "fim": "2026-11-01"},
    {"inicio": "1990-01-01", "fim": "2026-11-01"},
    {"inicio": "2026-11-01", "fim": "2026-11-30", "especie": "papagaio"},
])
def test_valida_parametros(cliente, params):
    assert cliente.get("/relatorios/painel", params=params).status_code == 422


@pytest.mark.parametrize("valor,esperado", [
    ("Cão", "cao"), ("canino", "cao"), ("Cachorra", "cao"),
    ("GATO", "gato"), ("felino", "gato"),
    ("Coelho", "outro"), ("", None), (None, None),
])
def test_normalizar_especie(valor, esperado):
    assert painel.normalizar_especie(valor) == esperado


def test_granularidade():
    assert painel.granularidade(date(2026, 11, 1), date(2026, 11, 30)) == "dia"
    assert painel.granularidade(date(2026, 9, 1), date(2026, 11, 30)) == "semana"
    assert painel.granularidade(date(2025, 12, 1), date(2026, 11, 30)) == "mes"
    assert painel.granularidade(date(2020, 1, 1), date(2026, 11, 30)) == "ano"


def test_bairros_por_tipo_soma_o_excedente_em_demais():
    def linha(bairro):
        return painel.Linha(date(2026, 11, 1), "cao", (1, "OSH", bairro, None, None, None, None))

    castracoes = [linha(f"Bairro {i}") for i in range(10)] + [linha("Centro")] * 3
    cirurgias = [linha("Centro"), linha("Bairro 9"), linha(None)]
    ranking = painel._bairros_por_tipo(castracoes, cirurgias)

    assert ranking[0] == {"rotulo": "Centro", "total": 4, "castracoes": 3, "cirurgias": 1}
    for item in ranking:
        assert item["castracoes"] + item["cirurgias"] == item["total"]
    assert ranking[-2]["rotulo"] == "Demais"
    assert ranking[-1] == {"rotulo": "Não informado", "total": 1, "castracoes": 0, "cirurgias": 1}
