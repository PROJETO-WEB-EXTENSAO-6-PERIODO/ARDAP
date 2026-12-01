"""Hash bcrypt + token JWT (RNF02)."""

from datetime import datetime, timedelta, timezone

import bcrypt
from jose import JWTError, jwt

from app.core.config import settings


# 10 rodadas: ~4x mais rapido que o padrao (12) na CPU fraca do servidor e
# ainda dentro do recomendado. Senhas antigas sao refeitas no proximo login.
RODADAS_BCRYPT = 10


def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode(), bcrypt.gensalt(RODADAS_BCRYPT)).decode()


def precisa_refazer_hash(hashed: str) -> bool:
    """Hash com custo diferente do atual (ex.: senhas criadas com 12 rodadas)."""
    try:
        return int(hashed.split("$")[2]) != RODADAS_BCRYPT
    except (IndexError, ValueError):
        return False


def verify_password(password: str, hashed: str) -> bool:
    senha = password.encode()
    if len(senha) > 72:
        return False
    return bcrypt.checkpw(senha, hashed.encode())


def create_access_token(user_id: int) -> str:
    expire = datetime.now(timezone.utc) + timedelta(
        minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES
    )
    return jwt.encode(
        {"sub": str(user_id), "exp": expire},
        settings.SECRET_KEY,
        algorithm=settings.ALGORITHM,
    )


def decode_token(token: str) -> int | None:
    try:
        payload = jwt.decode(
            token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM]
        )
        return int(payload.get("sub"))
    except (JWTError, TypeError, ValueError):
        return None
