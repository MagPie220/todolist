from typing import Optional, List
import datetime
from sqlalchemy import CheckConstraint, Column, DateTime, ForeignKeyConstraint, Integer, PrimaryKeyConstraint, String, Table, Text, UniqueConstraint
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, relationship

class Base(DeclarativeBase):
    pass

class User(Base):
    __tablename__ = 'user'
    __table_args__ = (
        PrimaryKeyConstraint('id', name='user_pkey'),
        UniqueConstraint('email', name='user_email_key'),
        UniqueConstraint('login', name='user_login_key')
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    login: Mapped[str] = mapped_column(String(100), nullable=False)
    email: Mapped[str] = mapped_column(String(100), nullable=False)
    password_hash: Mapped[str] = mapped_column(Text, nullable=False)

    owned_projects: Mapped[List['Project']] = relationship('Project', back_populates='author', foreign_keys='Project.author_id')
    member_projects: Mapped[List['Project']] = relationship('Project', secondary='user_project', back_populates='users')
    invitations_received: Mapped[List['Invitation']] = relationship('Invitation', foreign_keys='Invitation.recipient_id', back_populates='recipient')
    invitations_sent: Mapped[List['Invitation']] = relationship('Invitation', foreign_keys='Invitation.sender_id', back_populates='sender')
    tasks: Mapped[List['Task']] = relationship('Task', back_populates='executor', foreign_keys='Task.executor_id')


class Project(Base):
    __tablename__ = 'project'
    __table_args__ = (
        ForeignKeyConstraint(['author_id'], ['user.id'], name='project_author_id_fkey'),
        PrimaryKeyConstraint('id', name='project_pkey'),
        UniqueConstraint('title', name='project_title_key')
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    title: Mapped[str] = mapped_column(String(100), nullable=False)
    author_id: Mapped[int] = mapped_column(Integer, nullable=False)

    author: Mapped['User'] = relationship('User', back_populates='owned_projects', foreign_keys=[author_id])
    users: Mapped[List['User']] = relationship('User', secondary='user_project', back_populates='member_projects')
    invitations: Mapped[List['Invitation']] = relationship('Invitation', back_populates='project')
    tasks: Mapped[List['Task']] = relationship('Task', back_populates='project', cascade='all, delete-orphan')


class Invitation(Base):
    __tablename__ = 'invitation'
    __table_args__ = (
        CheckConstraint("status::text = ANY (ARRAY['Yes'::character varying, 'No'::character varying, 'Wait'::character varying]::text[])", name='invitation_status_check'),
        ForeignKeyConstraint(['project_id'], ['project.id'], name='invitation_project_id_fkey'),
        ForeignKeyConstraint(['recipient_id'], ['user.id'], name='invitation_recipient_id_fkey'),
        ForeignKeyConstraint(['sender_id'], ['user.id'], name='invitation_sender_id_fkey'),
        PrimaryKeyConstraint('id', name='invitation_pkey')
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    created_at: Mapped[datetime.datetime] = mapped_column(DateTime, nullable=False)
    status: Mapped[str] = mapped_column(String(10), nullable=False)
    sender_id: Mapped[int] = mapped_column(Integer, nullable=False)
    recipient_id: Mapped[int] = mapped_column(Integer, nullable=False)
    project_id: Mapped[int] = mapped_column(Integer, nullable=False)

    project: Mapped['Project'] = relationship('Project', back_populates='invitations')
    recipient: Mapped['User'] = relationship('User', foreign_keys=[recipient_id], back_populates='invitations_received')
    sender: Mapped['User'] = relationship('User', foreign_keys=[sender_id], back_populates='invitations_sent')


class Task(Base):
    __tablename__ = 'task'
    __table_args__ = (
        CheckConstraint("status IN ('Ready', 'Process', 'Overdue')", name='task_status_check'),
        ForeignKeyConstraint(['executor_id'], ['user.id'], name='task_executor_id_fkey'),
        ForeignKeyConstraint(['project_id'], ['project.id'], name='task_project_id_fkey'),
        PrimaryKeyConstraint('id', name='task_pkey')
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    title: Mapped[str] = mapped_column(String(100), nullable=False)
    started_at: Mapped[datetime.datetime] = mapped_column(DateTime, nullable=False)
    deadline: Mapped[datetime.datetime] = mapped_column(DateTime, nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    status: Mapped[str] = mapped_column(String(10), nullable=False, default='Process')
    project_id: Mapped[int] = mapped_column(Integer, nullable=False)
    executor_id: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)

    executor: Mapped[Optional['User']] = relationship('User', back_populates='tasks', foreign_keys=[executor_id])
    project: Mapped['Project'] = relationship('Project', back_populates='tasks', foreign_keys=[project_id])


t_user_project = Table(
    'user_project', Base.metadata,
    Column('user_id', Integer, primary_key=True),
    Column('project_id', Integer, primary_key=True),
    ForeignKeyConstraint(['project_id'], ['project.id'], ondelete='CASCADE', name='user_project_project_id_fkey'),
    ForeignKeyConstraint(['user_id'], ['user.id'], ondelete='CASCADE', name='user_project_user_id_fkey'),
    PrimaryKeyConstraint('user_id', 'project_id', name='user_project_pkey')
)