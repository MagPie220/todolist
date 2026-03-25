from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import selectinload
from datetime import datetime, timedelta, timezone
from backend.app.database import get_db
from backend.app import schemas, security, models
from backend.app.crud import user as crud_user
from backend.app.security import get_current_user

router = APIRouter(prefix="/auth", tags=["Auth"])


@router.post("/register", response_model=schemas.UserResponse)
async def register(user_data: schemas.UserCreate, db: AsyncSession = Depends(get_db)):
    db_user = await crud_user.get_user_by_email(db, email=user_data.email)
    if db_user:
        raise HTTPException(status_code=400, detail="Эта почта уже используется")
    
    hashed_pass = security.get_password_hash(user_data.password)
    new_user = await crud_user.create_user(db=db, user=user_data, hashed_password=hashed_pass)
    
    result = await db.execute(
        select(models.User)
        .options(
            selectinload(models.User.owned_projects),
            selectinload(models.User.member_projects)
        )
        .where(models.User.id == new_user.id)
    )
    user_with_projects = result.scalar_one_or_none()
    
    return user_with_projects

@router.post("/login", response_model=schemas.Token)
async def login(user_data: schemas.UserLogin, db: AsyncSession = Depends(get_db)):
    db_user = await crud_user.get_user_by_email(db, email=user_data.email)
    if not db_user or not security.verify_password(user_data.password, db_user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Неверная почта или пароль",
            headers={"WWW-Authenticate": "Bearer"},
        )

    access_token = security.create_access_token(data={"sub": db_user.email})
    
    return {
        "access_token": access_token, 
        "token_type": "bearer", 
        "user_id": db_user.id
    }

@router.get("/search", response_model=schemas.UserSearchResponse)
async def search_user(email: str, db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(models.User)
        .options(
            selectinload(models.User.owned_projects),
            selectinload(models.User.member_projects)
        )
        .where(models.User.email == email)
    )
    user = result.scalar_one_or_none()
    
    if not user:
        raise HTTPException(status_code=404, detail="Пользователь не найден")
    return user

@router.get("/me", response_model=schemas.UserResponse)
async def get_current_user_info(
    current_user: models.User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    return current_user