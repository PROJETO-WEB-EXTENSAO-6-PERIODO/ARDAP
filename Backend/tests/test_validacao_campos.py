"""Campos de texto (nomes, cidades, cor do pelo) nao aceitam numeros."""

import pytest
from pydantic import ValidationError

from app.schemas.adocao import AdocaoIn
from app.schemas.castracao import CastracaoIn
from app.schemas.cirurgia import CirurgiaIn
from app.schemas.eutanasia import EutanasiaIn
from app.schemas.hipossuficiencia import HipossuficienciaIn
from app.schemas.intake import SupatasIntakeIn
from app.schemas.user import CreateUserIn

BASES = {
    "adocao": (AdocaoIn, {"nome_adotante": "Ana", "animal_id": 1, "endereco_residencial": "Rua A"}),
    "castracao": (CastracaoIn, {"proprietario_responsavel": "Ana"}),
    "cirurgia": (CirurgiaIn, {"proprietario_responsavel": "Ana"}),
    "eutanasia": (EutanasiaIn, {"nome_responsavel": "Ana", "declaracao_aceite": True}),
    "hipossuficiencia": (HipossuficienciaIn, {"nome_representante": "Ana", "nome_imigrante": "Rosa"}),
    "supatas": (SupatasIntakeIn, {"nome_responsavel_encaminhamento": "Ana", "data_encaminhamento": "2026-12-01"}),
    "usuario": (CreateUserIn, {"first_name": "Ana", "second_name": "Lima", "email": "a@b.co", "password": "segredo1"}),
}

CASOS = [
    ("adocao", "nome_adotante"), ("adocao", "cidade"),
    ("castracao", "proprietario_responsavel"), ("castracao", "nome_animal"), ("castracao", "pelagem"),
    ("cirurgia", "raca"), ("eutanasia", "nome_responsavel"), ("eutanasia", "cidade"),
    ("hipossuficiencia", "nome_imigrante"), ("supatas", "nome_resgatista"), ("usuario", "first_name"),
]


@pytest.mark.parametrize("modulo,campo", CASOS)
def test_recusa_numero(modulo, campo):
    classe, base = BASES[modulo]
    with pytest.raises(ValidationError, match="não aceita números"):
        classe(**{**base, campo: "Texto 2"})


@pytest.mark.parametrize("modulo", BASES)
def test_aceita_texto_com_acentos_e_hifen(modulo):
    classe, base = BASES[modulo]
    classe(**base)
    campo = next(iter(base))
    assert getattr(classe(**{**base, campo: "Maria-José d'Ávila"}), campo) == "Maria-José d'Ávila"


def test_animal_nome_e_cor_do_pelo():
    from app.schemas.animal import AnimalIn

    base = {"especie": "cao", "sexo": "macho", "foto": "AAAA"}
    for campo in ("nome", "cor_pelo"):
        with pytest.raises(ValidationError, match="não aceita números"):
            AnimalIn(**{**base, campo: "Rex 2"})
    assert AnimalIn(**{**base, "nome": "Rex", "cor_pelo": "Caramelo e branco"}).nome == "Rex"
