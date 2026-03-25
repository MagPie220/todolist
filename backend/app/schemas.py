from pydantic import BaseModel, EmailStr, Field, ConfigDict, model_validator
from datetime import datetime
from typing import Optional, List
from enum import Enum

class TaskStatus(str, Enum):
    PROCESS = "Process" 
    READY = "Ready"
    OVERDUE = "Overdue"

class TaskBase(BaseModel):
    title: str
    description: str
    status: str = "Process"

class TaskUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    status: Optional[str] = None
    deadline: Optional[datetime] = None
    executor_id: Optional[int] = None

class TaskCreate(TaskBase):
    deadline: datetime
    started_at: datetime
    executor_id: Optional[int] = None
    project_id: int

class TaskResponse(TaskBase):
    id: int
    executor_id: Optional[int] = None
    project_id: int
    deadline: datetime
    started_at: datetime
    model_config = ConfigDict(from_attributes=True)


class ProjectBase(BaseModel):
    title: str

class ProjectCreate(ProjectBase):
    pass

class ProjectUpdate(BaseModel):
    title: Optional[str] = None

class UserShort(BaseModel):
    id: int 
    login: str
    model_config = ConfigDict(from_attributes=True)

class ProjectResponse(ProjectBase):
    id: int
    author_id: int 
    author: UserShort
    tasks: List[TaskResponse] = []  
    users: List[UserShort] = []      
    model_config = ConfigDict(from_attributes=True)

class ProjectDelete(BaseModel):
    id: int


class UserBase(BaseModel):
    login: str
    email: EmailStr

class UserCreate(UserBase):
    password: str

class UserResponse(UserBase):
    id: int
    member_projects: List[ProjectResponse] = []
    owned_projects: List[ProjectResponse] = []
    model_config = ConfigDict(from_attributes=True)

class UserUpdate(BaseModel):
    login: Optional[str] = None
    email: Optional[EmailStr] = None

class PasswordUpdate(BaseModel):
    old_password: str = Field(..., min_length=4)
    new_password: str = Field(..., min_length=4)
    confirm_password: str = Field(..., min_length=4)

    @model_validator(mode='after')
    def check_passwords_match(self):
        if self.new_password != self.confirm_password:
            raise ValueError("Пароли не совпадают")
        return self


class UserSearchResponse(BaseModel):
    id: int
    login: str
    email: str
    model_config = ConfigDict(from_attributes=True)


class InvitationCreate(BaseModel):
    recipient_id: int
    project_id: int

class InvitationResponse(BaseModel):
    id: int
    sender_id: int
    recipient_id: int
    project_id: int
    status: str
    created_at: datetime
    project_title: Optional[str] = None  
    sender_login: Optional[str] = None   
    
    model_config = ConfigDict(from_attributes=True)

class InvitationUpdate(BaseModel):
    status: str



class UserLogin(BaseModel):
    email: EmailStr
    password: str

class Token(BaseModel):
    access_token: str
    token_type: str
    user_id: int 

class TokenData(BaseModel):
    email: Optional[str] = None



class ProjectCreateResponse(ProjectBase):
    id: int
    author_id: int 
    model_config = ConfigDict(from_attributes=True)

    


class DeadlineNotification(BaseModel):
    task_id: int
    task_title: str
    project_title: str
    deadline: datetime
    hours_left: float
    status: str
    executor_name: Optional[str] = None

class UserDeadlinesResponse(BaseModel):
    overdue_tasks: List[DeadlineNotification] = []
    upcoming_tasks: List[DeadlineNotification] = []
    total_overdue: int
    total_upcoming: int