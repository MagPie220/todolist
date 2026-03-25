from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from backend.app.models import User
from backend.app.schemas import UserCreate
from sqlalchemy.orm import selectinload

async def get_user_by_email(db: AsyncSession, email: str):
    query = (
        select(User)
        .where(User.email == email)
        .options(
            selectinload(User.owned_projects),
            selectinload(User.member_projects)
        )
    )
    result = await db.execute(query)
    return result.scalars().first()

async def get_user_by_login(db: AsyncSession, login: str):
    result = await db.execute(select(User).where(User.login == login))
    return result.scalars().first()

async def create_user(db: AsyncSession, user: UserCreate, hashed_password: str):
    db_user = User(
        login=user.login,
        email=user.email,
        password_hash=hashed_password
    )
    db.add(db_user)
    await db.commit()
    await db.refresh(db_user)
    return db_user