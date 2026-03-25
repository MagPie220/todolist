from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from backend.app.auth import router as auth_router
from backend.app.projects import router as project_router
from backend.app.invitations import router as invitation_router
app = FastAPI(
    title="Todo List API",
    description="Backend на FastAPI с PostgreSQL",
    version="1.0.0"
)

app.include_router(auth_router)
app.include_router(project_router)
app.include_router(invitation_router)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], 
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
@app.get("/")
async def root():
    return {"message": "OK"}

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="127.0.0.1", port=8000, reload=True)