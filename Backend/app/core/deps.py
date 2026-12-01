"""Dependencias de autenticacao (RF12)."""

import time
from threading import Lock

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy import inspect
from sqlalchemy.orm import Session, make_transient_to_detached

from app.core.database import get_db
from app.core.security import decode_token
from app.models.user import User

bearer = HTTPBearer(auto_error=False)

# Toda requisicao autenticada buscava o usuario no banco. Guardar os dados por
# alguns segundos poupa uma ida ao banco por tela; alteracoes no usuario
# (edicao, exclusao, assinatura) limpam a entrada na hora.
VALIDADE_CACHE = 60
_cache: dict[int, tuple[float, dict]] = {}
_lock = Lock()
_COLUNAS = [c.key for c in inspect(User).mapper.column_attrs]


def invalidar_usuario(user_id: int | None = None) -> None:
    with _lock:
        if user_id is None:
            _cache.clear()
        else:
            _cache.pop(user_id, None)


def _do_cache(db: Session, user_id: int) -> User | None:
    with _lock:
        guardado = _cache.get(user_id)
    if not guardado or time.monotonic() - guardado[0] > VALIDADE_CACHE:
        return None
    # objeto ligado a sessao desta requisicao, sem SELECT: pode ser alterado e salvo
    copia = User(**guardado[1])
    make_transient_to_detached(copia)
    return db.merge(copia, load=False)


def _guardar(user: User) -> None:
    with _lock:
        if len(_cache) > 1000:
            _cache.clear()
        _cache[user.id] = (time.monotonic(), {c: getattr(user, c) for c in _COLUNAS})


def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer),
    db: Session = Depends(get_db),
) -> User:
    if credentials is None:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Token ausente")
    user_id = decode_token(credentials.credentials)
    if user_id is None:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Token invalido")
    user = _do_cache(db, user_id)
    if user is None:
        user = db.get(User, user_id)
        if user is None:
            raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Token invalido")
        _guardar(user)
    return user


def require_admin(user: User = Depends(get_current_user)) -> User:
    if user.role != "admin":
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Acesso de admin")
    return user
