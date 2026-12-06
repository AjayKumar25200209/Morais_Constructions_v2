from fastapi import FastAPI

from routes.auth import router as auth_router
from routes.projects import router as projects_router

app = FastAPI(title="Morais Constructions API")

app.include_router(auth_router)
app.include_router(projects_router)


@app.get("/")
async def root():
    return {"message": "Welcome to the Morais Constructions API"}


@app.get("/health")
async def health_check():
    return {"status": "healthy"}
