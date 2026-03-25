from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import joinedload
from datetime import datetime, timezone, timedelta
from backend.app.models import Task, Project

async def check_and_update_overdue_tasks(db: AsyncSession, user_id: int = None):
    current_time = datetime.now(timezone.utc).replace(tzinfo=None)
    
    query = select(Task).where(
        Task.deadline < current_time,
        Task.status == "Process"
    )
    
    if user_id:
        query = query.join(Project).where(
            (Project.author_id == user_id) | (Task.executor_id == user_id)
        )
    
    result = await db.execute(query)
    overdue_tasks = result.scalars().all()
    
    for task in overdue_tasks:
        task.status = "Overdue"
    
    await db.commit()
    return len(overdue_tasks)

async def get_upcoming_deadlines(db: AsyncSession, user_id: int, days_before: int = 1):
    current_time = datetime.now(timezone.utc).replace(tzinfo=None)
    deadline_threshold = current_time + timedelta(days=days_before)
    
    query = (
        select(Task)
        .options(
            joinedload(Task.project),
            joinedload(Task.executor)
        )
        .where(
            Task.deadline.between(current_time, deadline_threshold),
            Task.status == "Process"
        )
        .join(Project)
        .where(
            (Project.author_id == user_id) | (Task.executor_id == user_id)
        )
    )
    
    result = await db.execute(query)
    tasks = result.unique().scalars().all()
    
    return tasks

async def get_user_tasks_with_deadlines(db: AsyncSession, user_id: int):
    await check_and_update_overdue_tasks(db, user_id)
    
    query = (
        select(Task)
        .options(
            joinedload(Task.project),
            joinedload(Task.executor)
        )
        .join(Project)
        .where(
            (Project.author_id == user_id) | (Task.executor_id == user_id)
        )
        .order_by(Task.deadline)
    )
    
    result = await db.execute(query)
    tasks = result.unique().scalars().all()
    
    return tasks