from fastapi import FastAPI
from db import Base, engine
from routes import memory, chat, image, audio, people, routine, medication, emergency
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from fastapi.middleware.cors import CORSMiddleware
import os

Base.metadata.create_all(bind=engine)

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(memory.router, prefix="/api/v1")
app.include_router(chat.router, prefix="/api/v1")
app.include_router(image.router, prefix="/api/v1")
app.include_router(audio.router, prefix="/api/v1")
app.include_router(people.router, prefix="/api/v1")
app.include_router(routine.router, prefix="/api/v1")
app.include_router(medication.router, prefix="/api/v1")
app.include_router(emergency.router, prefix="/api/v1")

frontend_path = os.path.join(os.path.dirname(__file__), "../frontend")

if os.path.exists(os.path.join(frontend_path, "css")):
    app.mount("/css", StaticFiles(directory=os.path.join(frontend_path, "css")), name="css")

if os.path.exists(os.path.join(frontend_path, "js")):
    app.mount("/js", StaticFiles(directory=os.path.join(frontend_path, "js")), name="js")

if os.path.exists(os.path.join(os.path.dirname(__file__), "../data/uploads")):
    app.mount("/uploads", StaticFiles(directory=os.path.join(os.path.dirname(__file__), "../data/uploads")), name="uploads")

@app.get("/")
def serve_frontend():
    return FileResponse(os.path.join(frontend_path, "index.html"))