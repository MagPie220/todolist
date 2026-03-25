from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from backend.app.models import Project, User, Task  # Добавлен импорт Task
from backend.app.schemas import ProjectCreate, ProjectUpdate
from sqlalchemy.orm import selectinload

async def create_project(db: AsyncSession, project: ProjectCreate, user_id: int):
    db_project = Project(
        title=project.title,
        author_id=user_id 
    )
    db.add(db_project)
    await db.commit()
    await db.refresh(db_project)
    return db_project

async def update_project(db: AsyncSession, project_id: int, project_data: ProjectUpdate):
    result = await db.execute(select(Project).where(Project.id == project_id))
    db_project = result.scalars().first()
    
    if db_project:
        if project_data.title:
            db_project.title = project_data.title
        await db.commit()
        await db.refresh(db_project)
    return db_project

async def delete_project(db: AsyncSession, project_id: int):
    result = await db.execute(select(Project).where(Project.id == project_id))
    db_project = result.scalars().first()
    
    if db_project:
        await db.delete(db_project)
        await db.commit()
        return True
    return False 

async def get_user_projects(db: AsyncSession, user_id: int):
    result = await db.execute(
        select(User)
        .options(
            selectinload(User.owned_projects).selectinload(Project.author),
            selectinload(User.owned_projects).selectinload(Project.tasks).selectinload(Task.executor),  
            selectinload(User.owned_projects).selectinload(Project.users),
            selectinload(User.member_projects).selectinload(Project.author),
            selectinload(User.member_projects).selectinload(Project.tasks).selectinload(Task.executor),  
            selectinload(User.member_projects).selectinload(Project.users)
        )
        .where(User.id == user_id)
    )
    user = result.scalar_one_or_none()
    
    if not user:
        return []
    
    return user.owned_projects + user.member_projects

async def get_project_by_id(db: AsyncSession, project_id: int):
    result = await db.execute(
        select(Project)
        .options(
            selectinload(Project.author),
            selectinload(Project.users),
            selectinload(Project.tasks).selectinload(Task.executor) 
        )
        .where(Project.id == project_id)
    )
    return result.scalar_one_or_none()