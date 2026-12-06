from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from routes.auth import router as auth_router
from routes.projects import router as projects_router


CORS_ALLOWED_ORIGINS = [
    "https://public-morais-constructions.onrender.com",
    "https://admin-morais-constructions.onrender.com",
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:5174",
    "http://127.0.0.1:5174",
]

app = FastAPI(title="Morais Constructions API")
app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ALLOWED_ORIGINS,
    allow_credentials=False,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type"],
)

app.include_router(auth_router)
app.include_router(projects_router)


@app.get("/")
async def root():
    return {"message": "Welcome to the Morais Constructions API"}


@app.get("/health")
async def health_check():
    return {"status": "healthy"}