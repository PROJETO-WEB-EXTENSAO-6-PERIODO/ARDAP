from datetime import date, datetime

from pydantic import BaseModel, Field, computed_field

from app.core import assinaturas
from app.schemas.animal import AnimalResumoOut
from app.schemas.user import AutorOut
from app.schemas.validacao import sem_numeros


class SupatasIntakeIn(BaseModel):
    animal_id: int | None = None
    orgao_solicitante: str = Field(default="SUPATAS", max_length=150)
    nome_responsavel_encaminhamento: str = Field(
        ..., min_length=1, max_length=150
    )
    data_encaminhamento: date
    especie: str | None = Field(default=None, max_length=50)
    sexo: str | None = Field(default=None, max_length=10)
    nome_animal: str | None = Field(default=None, max_length=100)
    situacao_animal: str | None = Field(
        default=None, max_length=20
    )
    situacao_animal_outros_desc: str | None = Field(
        default=None, max_length=255
    )
    local_recolhimento: str | None = Field(
        default=None, max_length=255
    )
    nome_resgatista: str | None = Field(default=None, max_length=150)
    relatorio: str | None = None
    recebido_por: str | None = Field(default=None, max_length=150)
    data_recebimento: date | None = None
    cpf_responsavel_supatas: str | None = Field(default=None, max_length=20)
    assinatura_responsavel_supatas: assinaturas.CampoAssinatura = None
    assinatura_recebimento_ardap: assinaturas.CampoAssinatura = None

    _sem_numeros = sem_numeros("nome_responsavel_encaminhamento", "nome_animal", "nome_resgatista", "recebido_por")


class SupatasIntakeOut(BaseModel):
    id: int
    animal_id: int | None
    animal: AnimalResumoOut | None
    funcionario: AutorOut | None
    alterado_por: AutorOut | None
    updated_at: datetime | None
    created_at: datetime | None
    orgao_solicitante: str | None
    nome_responsavel_encaminhamento: str | None
    data_encaminhamento: date | None
    especie: str | None
    sexo: str | None
    nome_animal: str | None
    situacao_animal: str | None
    situacao_animal_outros_desc: str | None
    local_recolhimento: str | None
    nome_resgatista: str | None
    relatorio: str | None
    recebido_por: str | None
    data_recebimento: date | None
    cpf_responsavel_supatas: str | None
    assinatura_responsavel_supatas: str | None
    assinatura_recebimento_ardap: str | None

    @computed_field
    @property
    def assinatura_responsavel_supatas_url(self) -> str | None:
        return assinaturas.url(self.assinatura_responsavel_supatas)

    @computed_field
    @property
    def assinatura_recebimento_ardap_url(self) -> str | None:
        return assinaturas.url(self.assinatura_recebimento_ardap)

    class Config:
        from_attributes = True
