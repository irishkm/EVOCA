from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from db import SessionLocal
from models import Memory
from embeddings import get_embedding
from vector_store import add_vector

router = APIRouter()

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

@router.post("/add-memory")
def add_memory(content: str, db: Session = Depends(get_db)):
    summary = content[:100]  # simple for now

    memory = Memory(
    content=content,
    summary=summary,
    processing_status="complete"
)
    db.add(memory)
    db.commit()
    db.refresh(memory)

    embedding = get_embedding(content)
    add_vector(embedding, memory.id)

    return {"message": "Memory stored", "id": memory.id}

@router.get("/memories")
def get_memories(db: Session = Depends(get_db)):
    memories = db.query(Memory).order_by(Memory.created_at.desc()).all()
    return {"memories": [
        {
            "id": m.id,
            "content": m.content,
            "summary": m.summary,
            "image_url": m.image_url,
            "created_at": str(m.created_at)
        } for m in memories
    ]}

@router.delete("/memories/{memory_id}")
def delete_memory(memory_id: int, db: Session = Depends(get_db)):
    memory = db.query(Memory).filter(Memory.id == memory_id).first()
    if not memory:
        return {"error": "Memory not found"}
    db.delete(memory)
    db.commit()
    return {"message": "Memory deleted"}