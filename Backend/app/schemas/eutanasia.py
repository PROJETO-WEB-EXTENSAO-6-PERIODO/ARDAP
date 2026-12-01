"""Formatos de entrada/saida de termos de eutanasia."""

from datetime import date, datetime
from typing import Literal

from pydantic import BaseModel, Field, computed_field, model_validator

from app.core import assinaturas
from app.schemas.animal import AnimalResumoOut
from app.schemas.user import AutorOut
from app.schemas.validacao import sem_numeros


class EutanasiaIn(BaseModel):
    animal_id: int | None = None

    nome_animal: str | None = Field(default=None, max_length=100)
    especie: str | None = Field(default=None, max_length=50)
    raca: str | None = Field(default=None, max_length=100)
    sexo: Literal["macho", "femea"] | None = None
    idade: str | None = Field(default=None, max_length=50)
    pelagem: str | None = Field(default=None, max_length=100)
    crmv_veterinario: str | None = Field(default=None, max_length=30)

    nome_responsavel: str = Field(min_length=1, max_length=150)
    rg: str | None = Field(default=None, max_length=30)
    cpf: str | None = Field(default=None, max_length=20)
    endereco: str | None = Field(default=None, max_length=255)
    bairro: str | None = Field(default=None, max_length=100)
    cidade: str | None = Field(default=None, max_length=100)
    telefone_email: str | None = Field(default=None, max_length=150)

    declaracao_aceite: Literal[True]
    local_declaracao: str | None = Field(default=None, max_length=100)
    data_declaracao: date | None = None
    assinatura_responsavel: assinaturas.CampoAssinatura = None
    tem_tutor: bool = False
    assinatura_tutor: assinaturas.CampoAssinatura = None

    @model_validator(mode="after")
    def _sem_tutor_sem_assinatura(self):
        if not self.tem_tutor:
            self.assinatura_tutor = None
        return self

    _sem_numeros = sem_numeros("nome_responsavel", "nome_animal", "especie", "raca", "pelagem", "cidade", "local_declaracao")


class EutanasiaOut(BaseModel):
    id: int
    animal_id: int | None
    animal: AnimalResumoOut | None
    funcionario: AutorOut | None
    alterado_por: AutorOut | None
    updated_at: datetime | None
    created_at: datetime | None
    nome_animal: str | None
    especie: str | None
    raca: str | None
    sexo: str | None
    idade: str | None
    pelagem: str | None
    crmv_veterinario: str | None
    nome_responsavel: str
    rg: str | None
    cpf: str | None
    endereco: str | None
    bairro: str | None
    cidade: str | None
    telefone_email: str | None
    declaracao_aceite: bool
    local_declaracao: str | None
    data_declaracao: date | None
    assinatura_responsavel: str | None
    tem_tutor: bool
    assinatura_tutor: str | None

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
