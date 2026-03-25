import datetime
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, insert
from datetime import datetime, timezone
from sqlalchemy.orm import selectinload

from backend.app.database import get_db
from backend.app import schemas, models
from backend.app.models import Invitation, t_user_project
from backend.app.security import get_current_user 

router = APIRouter(prefix="/invitations", tags=["Invitations"])

@router.post("/invite", response_model=schemas.InvitationResponse)
async def send_invitation(
    inv_data: schemas.InvitationCreate,
    db: AsyncSession = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    result = await db.execute(
        select(models.Project)
        .options(selectinload(models.Project.author))
        .where(models.Project.id == inv_data.project_id)
    )
    project = result.scalar_one_or_none()
    
    if not project or project.author_id != current_user.id:
        raise HTTPException(status_code=403, detail="Только автор может приглашать")

    new_inv = Invitation(
        recipient_id=int(inv_data.recipient_id),
        project_id=int(inv_data.project_id),
        sender_id=int(current_user.id),
        created_at=datetime.now(timezone.utc).replace(tzinfo=None),
        status="Wait"
    )
    db.add(new_inv)
    await db.commit()
    await db.refresh(new_inv)
    
    new_inv.project_title = project.title
    new_inv.sender_login = current_user.login
    
    return new_inv


@router.get("/my-invitations", response_model=list[schemas.InvitationResponse])
async def get_my_invitations(
    db: AsyncSession = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    result = await db.execute(
        select(Invitation)
        .options(
            selectinload(Invitation.project),
            selectinload(Invitation.sender)
        )
        .where(
            Invitation.recipient_id == current_user.id, 
            Invitation.status == "Wait"
        )
    )
    invitations = result.scalars().all()
    
    for inv in invitations:
        inv.project_title = inv.project.title
        inv.sender_login = inv.sender.login
    
    return invitations

@router.patch("/{inv_id}", response_model=schemas.InvitationResponse)
async def respond_to_invitation(
    inv_id: int,
    status_update: schemas.InvitationUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    result = await db.execute(select(Invitation).where(Invitation.id == inv_id))
    inv = result.scalar_one_or_none()

    if not inv or inv.recipient_id != current_user.id:
        raise HTTPException(status_code=404, detail="Приглашение не найдено")

    inv.status = status_update.status

    if status_update.status == "Yes":
        await db.execute(
            insert(t_user_project).values(user_id=current_user.id, project_id=inv.project_id)
        )

    await db.commit()
    await db.refresh(inv)
    return inv