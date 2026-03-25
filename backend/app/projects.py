from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.orm import selectinload, joinedload
from datetime import datetime, timezone

from backend.app.database import get_db
from backend.app import schemas, models
from backend.app.crud import project as project_crud
from backend.app.crud import task as task_crud
from backend.app.security import get_current_user

router = APIRouter(prefix="/projects", tags=["Projects"])

@router.post("/create", response_model=schemas.ProjectCreateResponse) 
async def create_new_project(
    project_data: schemas.ProjectCreate, 
    db: AsyncSession = Depends(get_db),
    current_user: models.User = Depends(get_current_user) 
):
    return await project_crud.create_project(db, project_data, user_id=current_user.id)

@router.get("/", response_model=list[schemas.ProjectResponse])
async def read_my_projects(
    db: AsyncSession = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    return await project_crud.get_user_projects(db, user_id=current_user.id)

@router.get("/{project_id}", response_model=schemas.ProjectResponse)
async def get_project(
    project_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    result = await db.execute(
        select(models.Project)
        .options(
            selectinload(models.Project.tasks).selectinload(models.Task.executor), 
            selectinload(models.Project.author),
            selectinload(models.Project.users)  
        )
        .where(models.Project.id == project_id)
    )
    project = result.scalar_one_or_none()

    if not project:
        raise HTTPException(status_code=404, detail="Проект не найден")
    
    is_member = any(u.id == current_user.id for u in project.users) 
    if project.author_id != current_user.id and not is_member:
        raise HTTPException(status_code=403, detail="Нет доступа")

    return project

@router.post("/{project_id}/tasks", response_model=schemas.TaskResponse)
async def create_task_for_project(
    project_id: int,
    task_data: schemas.TaskCreate,
    db: AsyncSession = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    result = await db.execute(select(models.Project).where(models.Project.id == project_id))
    project = result.scalar_one_or_none()
    
    if not project:
        raise HTTPException(status_code=404, detail="Проект не найден")
    
    if project.author_id != current_user.id:
        raise HTTPException(status_code=403, detail="Только автор может создавать задачи")
        
    new_task = models.Task(
        title=task_data.title,
        description=task_data.description,
        status="Process",
        deadline=task_data.deadline.replace(tzinfo=None),
        started_at=task_data.started_at.replace(tzinfo=None),
        project_id=project_id,
        executor_id=task_data.executor_id
    )
    
    db.add(new_task)
    await db.commit()
    await db.refresh(new_task)
    return new_task

@router.patch("/tasks/{task_id}/complete", response_model=schemas.TaskResponse)
async def complete_task(
    task_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    result = await db.execute(
        select(models.Task).options(joinedload(models.Task.project)).where(models.Task.id == task_id)
    )
    task = result.scalar_one_or_none()
    
    if not task:
        raise HTTPException(status_code=404, detail="Задача не найдена")
    
    if task.status == "Overdue":
        raise HTTPException(
            status_code=400, 
            detail="Невозможно завершить просроченную задачу"
        )
    
    if task.project.author_id != current_user.id and task.executor_id != current_user.id:
        raise HTTPException(
            status_code=403, 
            detail="Только автор проекта или исполнитель могут завершить задачу"
        )
    
    task.status = "Ready"
    await db.commit()
    await db.refresh(task)
    return task

@router.patch("/tasks/{task_id}/assign", response_model=schemas.TaskResponse)
async def assign_task_executor(
    task_id: int,
    executor_data: schemas.TaskUpdate, 
    db: AsyncSession = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    result = await db.execute(
        select(models.Task).options(joinedload(models.Task.project)).where(models.Task.id == task_id)
    )
    task = result.scalar_one_or_none()

    if not task:
        raise HTTPException(status_code=404, detail="Задача не найдена")

    if task.project.author_id != current_user.id:
        raise HTTPException(status_code=403, detail="Только капитан проекта может назначать исполнителя")

    task.executor_id = int(executor_data.executor_id) if executor_data.executor_id else None
    
    await db.commit()
    await db.refresh(task)
    return task

@router.get("/tasks/deadlines", response_model=schemas.UserDeadlinesResponse)
async def get_user_deadlines(
    db: AsyncSession = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    current_time = datetime.now(timezone.utc).replace(tzinfo=None)
    
    tasks = await task_crud.get_user_tasks_with_deadlines(db, current_user.id)
    
    overdue_tasks = []
    upcoming_tasks = []
    
    for task in tasks:
        time_left = task.deadline - current_time
        hours_left = time_left.total_seconds() / 3600
        
        notification = schemas.DeadlineNotification(
            task_id=task.id,
            task_title=task.title,
            project_title=task.project.title,
            deadline=task.deadline,
            hours_left=round(hours_left, 1),
            status=task.status,
            executor_name=task.executor.login if task.executor else None
        )
        
        if task.status == "Overdue":
            overdue_tasks.append(notification)
        elif task.status == "Process" and hours_left <= 24:
            upcoming_tasks.append(notification)
    
    return schemas.UserDeadlinesResponse(
        overdue_tasks=overdue_tasks,
        upcoming_tasks=upcoming_tasks,
        total_overdue=len(overdue_tasks),
        total_upcoming=len(upcoming_tasks)
    )

@router.get("/tasks/check-overdue", response_model=dict)
async def check_overdue_tasks(
    db: AsyncSession = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    updated_count = await task_crud.check_and_update_overdue_tasks(db, current_user.id)
    return {
        "message": f"Обновлено {updated_count} просроченных задач",
        "updated_count": updated_count
    }

@router.delete("/tasks/{task_id}", response_model=dict)
async def delete_task(
    task_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    result = await db.execute(
        select(models.Task).options(joinedload(models.Task.project)).where(models.Task.id == task_id)
    )
    task = result.scalar_one_or_none()
    
    if not task:
        raise HTTPException(status_code=404, detail="Задача не найдена")
    
    if task.project.author_id != current_user.id:
        raise HTTPException(
            status_code=403, 
            detail="Только капитан проекта может удалять задачи"
        )
    
    await db.delete(task)
    await db.commit()
    
    return {"message": "Задача успешно удалена"}