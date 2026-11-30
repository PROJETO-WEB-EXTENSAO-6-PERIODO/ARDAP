"""Edicao dos registros dos formularios."""

from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.core import assinaturas
from app.core.animal_vinculo import validar_animal
from app.models.user import User


def editar_registro(
    db: Session, registro, data: BaseModel, user: User
):
    """Aplica os dados do formulario e registra quem alterou.

    O autor do cadastro (funcionario_id) nao muda.
    """
    if "animal_id" in type(data).model_fields and data.animal_id != registro.animal_id:
        validar_animal(db, data.animal_id)
    campos = getattr(registro, "CAMPOS_ASSINATURA", ())
    with assinaturas.gravando(data, campos, registro) as data:
        for campo, valor in data.model_dump().items():
            setattr(registro, campo, valor)
        registro.alterado_por_id = user.id
        db.commit()
    db.refresh(registro)
    return registro
