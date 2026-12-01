"""Formatos de entrada/saida de termos de castracao."""

from datetime import date, datetime
from typing import Literal

from pydantic import BaseModel, Field, computed_field, model_validator

from app.core import assinaturas
from app.schemas.animal import AnimalResumoOut
from app.schemas.user import AutorOut
from app.schemas.validacao import sem_numeros


class CastracaoIn(BaseModel):
    animal_id: int | None = None

    proprietario_responsavel: str = Field(min_length=1, max_length=150)
    cpf_cnpj: str | None = Field(default=None, max_length=20)
    endereco: str | None = Field(default=None, max_length=255)
    numero: str | None = Field(default=None, max_length=10)
    complemento: str | None = Field(default=None, max_length=100)
    bairro: str | None = Field(default=None, max_length=100)
    ba_telefones: str | None = Field(default=None, max_length=50)
    email: str | None = Field(default=None, max_length=150)

    nome_animal: str | None = Field(default=None, max_length=100)
    idade_real: str | None = Field(default=None, max_length=50)
    especie: str | None = Field(default=None, max_length=50)
    raca: str | None = Field(default=None, max_length=100)
    pelagem: str | None = Field(default=None, max_length=100)
    sexo: Literal["macho", "femea"] | None = None

    procedimento: str | None = Field(default=None, max_length=255)

    assinatura_responsavel: assinaturas.CampoAssinatura = None
    tem_tutor: bool = False
    assinatura_tutor: assinaturas.CampoAssinatura = None
    local_assinatura: str | None = Field(default=None, max_length=100)
    data_assinatura: date | None = None


    @model_validator(mode="after")
    def _sem_tutor_sem_assinatura(self):
        if not self.tem_tutor:
            self.assinatura_tutor = None
        return self

    _sem_numeros = sem_numeros("proprietario_responsavel", "nome_animal", "especie", "raca", "pelagem", "local_assinatura")


class CastracaoOut(BaseModel):
    id: int
    animal_id: int | None
    animal: AnimalResumoOut | None
    funcionario: AutorOut | None
    alterado_por: AutorOut | None
    updated_at: datetime | None
    created_at: datetime | None
    proprietario_responsavel: str
    cpf_cnpj: str | None
    endereco: str | None
    numero: str | None
    complemento: str | None
    bairro: str | None
    ba_telefones: str | None
    email: str | None
    nome_animal: str | None
    idade_real: str | None
    especie: str | None
    raca: str | None
    pelagem: str | None
    sexo: str | None
    procedimento: str | None
    assinatura_responsavel: str | None
    tem_tutor: bool
    assinatura_tutor: str | None
    local_assinatura: str | None
    data_assinatura: date | None

    @computed_field
    @property
    def assinatura_responsavel_url(self) -> str | None:
        return assinaturas.url(self.assinatura_responsavel)

    @computed_field
    @property
    def assinatura_tutor_url(self) -> str | None:
        return assinaturas.url(self.assinatura_tutor)

    class Config:
        from_attributes = True
