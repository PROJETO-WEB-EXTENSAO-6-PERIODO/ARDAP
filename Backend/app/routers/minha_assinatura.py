"""Assinatura salva do funcionario, reutilizada nos termos.

O termo nunca aponta para este arquivo: o formulario envia a imagem como
assinatura nova e o termo ganha a propria copia. Assim, trocar a assinatura
salva nao altera termos ja assinados.
"""

from fastapi import APIRouter, Depends, Response, status
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.core import armazenamento, assinaturas
from app.core.database import get_db
from app.core.deps import get_current_user, invalidar_usuario
from app.models.user import User

router = APIRouter(tags=["assinatura"])


class AssinaturaIn(BaseModel):
    imagem: str = Field(max_length=assinaturas.MAX_CARACTERES)


@router.get("/users/me/assinatura")
def ler_assinatura(user: User = Depends(get_current_user)):
    """PNG da assinatura salva; 204 se o funcionario ainda nao tem uma."""
    conteudo = armazenamento.ler(user.assinatura_path) if user.assinatura_path else None
    if conteudo is None:
        return Response(status_code=status.HTTP_204_NO_CONTENT)
    return Response(conteudo, media_type="image/png", headers={"Cache-Control": "no-store"})


@router.put("/users/me/assinatura", status_code=status.HTTP_204_NO_CONTENT)
def salvar_assinatura(
    data: AssinaturaIn,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    antiga = user.assinatura_path
    nova = assinaturas.salvar(data.imagem, f"{assinaturas.PASTA}/usuarios")
    try:
        user.assinatura_path = nova
        db.commit()
        invalidar_usuario(user.id)
    except Exception:
        assinaturas.apagar([nova])
        raise
    assinaturas.apagar([antiga])


@router.delete("/users/me/assinatura", status_code=status.HTTP_204_NO_CONTENT)
def apagar_assinatura(
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    antiga = user.assinatura_path
    user.assinatura_path = None
    db.commit()
    invalidar_usuario(user.id)
    assinaturas.apagar([antiga])
