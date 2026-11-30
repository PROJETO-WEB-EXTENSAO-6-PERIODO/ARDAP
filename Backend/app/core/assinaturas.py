"""Assinaturas desenhadas na tela.

A coluna de assinatura guarda a chave do PNG no armazenamento
(ex.: assinaturas/<uuid>.png). Termos antigos guardam o nome digitado: esse
texto continua valido e e exibido como texto.

O formulario envia cada assinatura como:
- data URL PNG (data:image/png;base64,...): assinatura nova, gravada como arquivo;
- o mesmo valor que ja estava no registro: nada muda;
- null: sem assinatura.
Qualquer outro valor e recusado, para ninguem apontar para arquivos alheios.

Os modelos com assinatura declaram CAMPOS_ASSINATURA com os nomes das colunas.
"""

import base64
import binascii
import io
from collections.abc import Iterable, Iterator
from contextlib import contextmanager
from typing import Annotated, TypeVar

from fastapi import HTTPException, status
from PIL import Image
from pydantic import BaseModel, Field

from app.core import armazenamento

PASTA = "assinaturas"
PREFIXO_DATA_URL = "data:image/png;base64,"
MAX_BYTES = 512 * 1024
MAX_LADO = 2000
# data URL de MAX_BYTES em base64 (4/3 do tamanho) mais o prefixo
MAX_CARACTERES = len(PREFIXO_DATA_URL) + (MAX_BYTES * 4) // 3 + 4

Dados = TypeVar("Dados", bound=BaseModel)

# Campo de entrada: data URL PNG (assinatura nova) ou o valor ja salvo
CampoAssinatura = Annotated[str | None, Field(max_length=MAX_CARACTERES)]


def _invalida(mensagem: str = "Assinatura inválida. Assine novamente.") -> HTTPException:
    return HTTPException(422, mensagem)


def e_arquivo(valor: str | None) -> bool:
    """True se o valor e a chave de uma assinatura desenhada (e nao texto)."""
    return bool(valor) and valor.startswith(f"{PASTA}/") and valor.endswith(".png")


def url(valor: str | None) -> str | None:
    """Link temporario da imagem, ou None se nao for assinatura desenhada."""
    return armazenamento.url_assinada(valor) if e_arquivo(valor) else None


def decodificar(data_url: str) -> bytes:
    """Valida a data URL e devolve o PNG regravado (sem metadados)."""
    if not data_url.startswith(PREFIXO_DATA_URL):
        raise _invalida()
    try:
        conteudo = base64.b64decode(data_url[len(PREFIXO_DATA_URL):], validate=True)
    except (binascii.Error, ValueError):
        raise _invalida() from None
    if len(conteudo) > MAX_BYTES:
        raise HTTPException(
            status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            "A imagem da assinatura é grande demais.",
        )
    if armazenamento.identificar(conteudo) != ".png":
        raise _invalida()
    try:
        with Image.open(io.BytesIO(conteudo)) as imagem:
            if max(imagem.size) > MAX_LADO:
                raise _invalida()
            saida = io.BytesIO()
            imagem.convert("RGBA").save(saida, "PNG", optimize=True)
    except (OSError, ValueError, Image.DecompressionBombError):
        raise _invalida() from None
    return saida.getvalue()


def salvar(data_url: str, pasta: str = PASTA) -> str:
    """Grava a assinatura e devolve a chave."""
    return armazenamento.salvar(pasta, decodificar(data_url), ".png")


def apagar(valores: Iterable[str | None]) -> None:
    for valor in valores:
        if e_arquivo(valor):
            armazenamento.apagar(valor)


def chaves(registro) -> list[str]:
    """Arquivos de assinatura usados pelo registro."""
    campos = getattr(registro, "CAMPOS_ASSINATURA", ())
    return [v for v in (getattr(registro, c) for c in campos) if e_arquivo(v)]


@contextmanager
def gravando(data: Dados, campos: Iterable[str], registro=None) -> Iterator[Dados]:
    """Grava as assinaturas novas e entrega os dados com as chaves no lugar.

    Se o bloco falhar, apaga os arquivos recem-gravados; se der certo, apaga
    os que deixaram de ser usados pelo registro.
    """
    novos: dict[str, str] = {}
    antigos: list[str] = []
    try:
        for campo in campos:
            valor = getattr(data, campo)
            atual = getattr(registro, campo) if registro is not None else None
            if valor == atual:
                continue
            if valor is not None:
                if not valor.startswith("data:"):
                    raise _invalida()
                novos[campo] = salvar(valor)
            if atual:
                antigos.append(atual)
        yield data.model_copy(update=novos)
    except Exception:
        apagar(novos.values())
        raise
    apagar(antigos)
