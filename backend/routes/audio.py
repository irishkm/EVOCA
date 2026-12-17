from fastapi import APIRouter, UploadFile, File, Depends
from sqlalchemy.orm import Session
from db import SessionLocal
from models import Memory
from embeddings import get_embedding
from vector_store import add_vector
import whisper
import tempfile
import os

router = APIRouter()

# Load Whisper tiny model once at startup
whisper_model = whisper.load_model("tiny")

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

@router.post("/add-memory/audio")
async def add_audio_memory(file: UploadFile = File(...), db: Session = Depends(get_db)):
    try:
        # Save uploaded audio to temp file
        suffix = os.path.splitext(file.filename)[1] or ".wav"
        with tempfile.NamedTemporaryFile(delete=False, suffix=suffix) as tmp:
            tmp.write(await file.read())
            tmp_path = tmp.name

        # Transcribe
        result = whisper_model.transcribe(tmp_path)
        transcript = result["text"].strip()

        # Cleanup temp file
        os.unlink(tmp_path)

        if not transcript:
            return {"error": "Could not transcribe audio"}

        # Store as memory
        memory = Memory(content=transcript, summary=transcript[:100])
        db.add(memory)
        db.commit()
        db.refresh(memory)

        embedding = get_embedding(transcript)
        add_vector(embedding, memory.id)

        return {"message": "Audio memory stored", "transcript": transcript, "id": memory.id}

    except Exception as e:
        return {"error": str(e)}