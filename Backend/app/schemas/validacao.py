"""Regras de validacao compartilhadas pelos formularios."""

from pydantic import field_validator


def sem_numeros(*campos: str):
    """Recusa numeros em campos de texto como nomes, cidades e cor do pelo."""

    @field_validator(*campos)
    @classmethod
    def _validar(cls, valor):
        if isinstance(valor, str) and any(c.isdigit() for c in valor):
            raise ValueError("Este campo não aceita números.")
        return valor

    return _validar
