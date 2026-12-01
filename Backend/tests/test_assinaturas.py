"""Assinaturas desenhadas: gravacao, edicao, exclusao e assinatura salva."""

import base64
import io

import pytest
from PIL import Image

from app.core import armazenamento
from app.models.adocao import Adocao
from tests.conftest import criar_animal


def _data_url(cor=(0, 0, 0, 255), largura=600, altura=200) -> str:
    imagem = Image.new("RGBA", (largura, altura), (0, 0, 0, 0))
    imagem.putpixel((10, 10), cor)
    saida = io.BytesIO()
    imagem.save(saida, "PNG")
    return "data:image/png;base64," + base64.b64encode(saida.getvalue()).decode()


@pytest.fixture(autouse=True)
def pasta_temporaria(tmp_path, monkeypatch):
    monkeypatch.setattr(armazenamento, "UPLOADS_DIR", tmp_path)
    armazenamento._urls.clear()
    yield tmp_path
    armazenamento._urls.clear()


def _termo(animal_id: int, **campos) -> dict:
    dados = {
        "animal_id": animal_id, "nome_adotante": "Fulano",
        "endereco_residencial": "Rua A", "aceite_declaracao": True,
        "aceite_termo": True,
    }
    dados.update(campos)
    return dados


def _criar(cliente, db, **campos) -> dict:
    animal = criar_animal(db)
    r = cliente.post("/adocoes", json=_termo(animal.id, **campos))
    assert r.status_code == 201, r.text
    return r.json()


def test_grava_assinatura_como_arquivo(cliente, db, pasta_temporaria):
    termo = _criar(
        cliente, db, assinatura_adotante=_data_url(),
        assinatura_ardap=_data_url(), observacoes="Tudo certo",
    )
    chave = termo["assinatura_adotante"]
    assert chave.startswith("assinaturas/") and chave.endswith(".png")
    assert (pasta_temporaria / chave).is_file()
    assert termo["assinatura_ardap"] != chave
    assert termo["assinatura_adotante_url"].startswith("/arquivos/assinaturas/")
    assert termo["observacoes"] == "Tudo certo"

    imagem = cliente.get(termo["assinatura_adotante_url"])
    assert imagem.status_code == 200
    assert imagem.headers["content-type"] == "image/png"


def test_editar_sem_mudar_mantem_arquivo(cliente, db, pasta_temporaria):
    termo = _criar(cliente, db, assinatura_adotante=_data_url())
    chave = termo["assinatura_adotante"]
    r = cliente.put(f"/adocoes/{termo['id']}", json=_termo(
        termo["animal_id"], assinatura_adotante=chave, nome_adotante="Ciclano",
    ))
    assert r.status_code == 200, r.text
    assert r.json()["assinatura_adotante"] == chave
    assert (pasta_temporaria / chave).is_file()


def test_assinar_de_novo_apaga_a_antiga(cliente, db, pasta_temporaria):
    termo = _criar(cliente, db, assinatura_adotante=_data_url())
    antiga = termo["assinatura_adotante"]
    r = cliente.put(f"/adocoes/{termo['id']}", json=_termo(
        termo["animal_id"], assinatura_adotante=_data_url((255, 0, 0, 255)),
    ))
    assert r.status_code == 200, r.text
    nova = r.json()["assinatura_adotante"]
    assert nova != antiga
    assert (pasta_temporaria / nova).is_file()
    assert not (pasta_temporaria / antiga).exists()


def test_assinatura_antiga_em_texto_continua(cliente, db):
    animal = criar_animal(db)
    termo = Adocao(
        animal_id=animal.id, nome_adotante="Fulano", endereco_residencial="Rua A",
        endereco_ficara_animal="mesmo", assinatura_adotante="Fulano de Tal",
    )
    db.add(termo)
    db.commit()

    lido = cliente.get(f"/adocoes/{termo.id}").json()
    assert lido["assinatura_adotante"] == "Fulano de Tal"
    assert lido["assinatura_adotante_url"] is None

    r = cliente.put(f"/adocoes/{termo.id}", json=_termo(
        animal.id, assinatura_adotante="Fulano de Tal",
    ))
    assert r.status_code == 200, r.text
    assert r.json()["assinatura_adotante"] == "Fulano de Tal"


@pytest.mark.parametrize("valor", [
    "animais/abc.jpg",
    "assinaturas/de-outro-termo.png",
    "Fulano digitado",
    "data:image/png;base64,isso-nao-e-base64!",
    "data:image/png;base64," + base64.b64encode(b"nao e png").decode(),
])
def test_recusa_valor_que_nao_e_assinatura_nova(cliente, db, valor, pasta_temporaria):
    animal = criar_animal(db)
    r = cliente.post("/adocoes", json=_termo(animal.id, assinatura_adotante=valor))
    assert r.status_code == 422, r.text
    assert not list(pasta_temporaria.rglob("*.png"))


def test_falha_ao_salvar_apaga_arquivo_novo(cliente, db, pasta_temporaria):
    animal = criar_animal(db)
    r = cliente.post("/adocoes", json=_termo(
        animal.id, assinatura_adotante=_data_url(), assinatura_ardap="invalida",
    ))
    assert r.status_code == 422
    assert not list(pasta_temporaria.rglob("*.png"))


def test_excluir_termo_apaga_assinaturas(cliente, db, pasta_temporaria):
    termo = _criar(cliente, db, assinatura_adotante=_data_url(), assinatura_ardap=_data_url())
    assert cliente.delete(f"/adocoes/{termo['id']}").status_code == 204
    assert not list(pasta_temporaria.rglob("*.png"))


def test_excluir_animal_apaga_assinaturas_dos_termos(cliente, db, pasta_temporaria):
    termo = _criar(cliente, db, assinatura_adotante=_data_url())
    assert cliente.delete(f"/animais/{termo['animal_id']}").status_code == 204
    assert not list(pasta_temporaria.rglob("*.png"))


def test_assinatura_salva_do_funcionario(cliente, pasta_temporaria):
    assert cliente.get("/users/me/assinatura").status_code == 204

    assert cliente.put("/users/me/assinatura", json={"imagem": _data_url()}).status_code == 204
    r = cliente.get("/users/me/assinatura")
    assert r.status_code == 200
    assert r.content.startswith(b"\x89PNG")
    primeira = list(pasta_temporaria.rglob("*.png"))
    assert len(primeira) == 1

    assert cliente.put("/users/me/assinatura", json={"imagem": _data_url((9, 9, 9, 255))}).status_code == 204
    segunda = list(pasta_temporaria.rglob("*.png"))
    assert len(segunda) == 1 and segunda != primeira

    assert cliente.delete("/users/me/assinatura").status_code == 204
    assert cliente.get("/users/me/assinatura").status_code == 204
    assert not list(pasta_temporaria.rglob("*.png"))


def test_assinatura_salva_recusa_imagem_invalida(cliente):
    r = cliente.put("/users/me/assinatura", json={"imagem": "data:image/png;base64,AAAA"})
    assert r.status_code == 422


MODULOS = [
    ("castracoes", {"proprietario_responsavel": "Fulano", "tem_tutor": True}, ["assinatura_responsavel", "assinatura_tutor"]),
    ("cirurgias", {"proprietario_responsavel": "Fulano", "tem_tutor": True}, ["assinatura_responsavel", "assinatura_tutor"]),
    ("eutanasias", {"nome_responsavel": "Fulano", "declaracao_aceite": True, "tem_tutor": True}, ["assinatura_responsavel", "assinatura_tutor"]),
    (
        "supatas",
        {"nome_responsavel_encaminhamento": "Fulano", "data_encaminhamento": "2026-11-30"},
        ["assinatura_responsavel_supatas", "assinatura_recebimento_ardap"],
    ),
    (
        "hipossuficiencias",
        {"nome_representante": "Fulano", "nome_imigrante": "Ciclano"},
        ["assinatura_representante"],
    ),
]


@pytest.mark.parametrize("rota,base,campos", MODULOS, ids=[m[0] for m in MODULOS])
def test_assinaturas_nos_outros_modulos(cliente, rota, base, campos, pasta_temporaria):
    r = cliente.post(f"/{rota}", json={**base, **{c: _data_url() for c in campos}})
    assert r.status_code == 201, r.text
    registro = r.json()
    for campo in campos:
        assert (pasta_temporaria / registro[campo]).is_file()
        assert registro[f"{campo}_url"].startswith("/arquivos/assinaturas/")

    primeiro, *outros = campos
    r = cliente.put(f"/{rota}/{registro['id']}", json={
        **base,
        primeiro: _data_url((255, 0, 0, 255)),
        **{c: registro[c] for c in outros},
    })
    assert r.status_code == 200, r.text
    editado = r.json()
    assert editado[primeiro] != registro[primeiro]
    assert not (pasta_temporaria / registro[primeiro]).exists()
    assert all(editado[c] == registro[c] for c in outros)
    assert len(list(pasta_temporaria.rglob("*.png"))) == len(campos)

    assert cliente.post(f"/{rota}", json={**base, primeiro: "animais/x.jpg"}).status_code == 422

    assert cliente.delete(f"/{rota}/{registro['id']}").status_code == 204
    assert not list(pasta_temporaria.rglob("*.png"))
