from typing import Annotated, Literal

from fastapi import Depends, HTTPException, status

from app.api.dependencies import get_current_user
from app.models.user import User

RoleId = Literal[
    "teacher",
    "tutor",
    "admin",
]

def require_roles(*allowed_roles: RoleId):
    """
    Проверяет, что у текущего пользователя
    есть одна из разрешённых ролей.
    """

    async def role_checker(
        current_user: Annotated[
            User,
            Depends(get_current_user),
        ],
    ) -> User:

        if current_user.role_id not in allowed_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You do not have permission to perform this action",
            )

        return current_user

    return role_checker
