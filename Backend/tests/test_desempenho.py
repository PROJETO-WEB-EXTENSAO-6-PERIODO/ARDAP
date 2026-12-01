"""Otimizacoes: medicao de tempo, gzip, login mais leve e cache do usuario."""

import bcrypt
import pytest

from app.core import deps
from app.core.security import RODADAS_BCRYPT, create_access_token, hash_password
from app.models.user import User
from tests.test_assinaturas import _data_url, pasta_temporaria  # noqa: F401 (fixture)


@pytest.fixture(autouse=True)
def _cache_limpo():
    deps.invalidar_usuario()
    yield
    deps.invalidar_usuario()


@pytest.fixture()
def funcionario(db):
    user = User(first_name="Ana", second_name="Lima", email="ana@ardap.local",
                password=hash_password("segredo123"), role="admin")
    db.add(user)
    db.commit()
    return user


def _auth(user):
    return {"Authorization": f"Bearer {create_access_token(user.id)}"}


def test_server_timing_e_gzip(cliente_sem_login, funcionario):
    r = cliente_sem_login.get("/users", headers={**_auth(funcionario), "Accept-Encoding": "gzip"})
    assert r.status_code == 200
    assert "db;dur=" in r.headers["Server-Timing"]
    r = cliente_sem_login.get("/relatorios/painel", params={"inicio": "2026-01-01", "fim": "2026-12-31"},
                              headers={**_auth(funcionario), "Accept-Encoding": "gzip"})
    assert r.headers.get("Content-Encoding") == "gzip"


def test_cache_do_usuario_poupa_consulta(cliente_sem_login, funcionario, db):
    cab = _auth(funcionario)
    db.expunge_all()  # sem o usuario na memoria da sessao, a 1a leitura vai ao banco
    primeira = cliente_sem_login.get("/users/me", headers=cab)
    segunda = cliente_sem_login.get("/users/me", headers=cab)
    assert primeira.json() == segunda.json()
    assert '1 consultas' in primeira.headers["Server-Timing"]
    assert '0 consultas' in segunda.headers["Server-Timing"]


def test_usuario_em_cache_pode_ser_alterado(cliente_sem_login, funcionario, db, pasta_temporaria):  # noqa: F811
    cab = _auth(funcionario)
    cliente_sem_login.get("/users/me", headers=cab)  # entra no cache
    r = cliente_sem_login.put("/users/me/assinatura", json={"imagem": _data_url()}, headers=cab)
    assert r.status_code == 204, r.text
    db.expire_all()
    assert db.get(User, funcionario.id).assinatura_path
    # a alteracao limpou o cache: a proxima leitura ve a assinatura nova
    assert cliente_sem_login.get("/users/me/assinatura", headers=cab).status_code == 200


def test_usuario_excluido_perde_acesso(cliente_sem_login, funcionario, db):
    cab = _auth(funcionario)
    cliente_sem_login.get("/users/me", headers=cab)
    db.delete(funcionario)
    db.commit()
    deps.invalidar_usuario(funcionario.id)
    assert cliente_sem_login.get("/users/me", headers=cab).status_code == 401


def test_login_refaz_hash_antigo_com_menos_rodadas(cliente_sem_login, db):
    antigo = bcrypt.hashpw(b"segredo123", bcrypt.gensalt(12)).decode()
    db.add(User(first_name="Bia", second_name="Reis", email="bia@ardap.local", password=antigo, role="funcionario"))
    db.commit()
    r = cliente_sem_login.post("/auth/login", json={"email": "bia@ardap.local", "password": "segredo123"})
    assert r.status_code == 200
    db.expire_all()
    novo = db.query(User).filter_by(email="bia@ardap.local").one().password
    assert novo != antigo and novo.split("$")[2] == f"{RODADAS_BCRYPT:02d}"
    # continua entrando com a mesma senha
    assert cliente_sem_login.post("/auth/login", json={"email": "bia@ardap.local", "password": "segredo123"}).status_code == 200
