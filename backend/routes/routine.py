from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from db import SessionLocal
from models import Routine
from pydantic import BaseModel
from typing import Optional

router = APIRouter()

class RoutineCreate(BaseModel):
    title: str
    time_block: str = "morning"
    time: Optional[str] = None
    description: Optional[str] = None

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

@router.get("/routines")
def get_routines(db: Session = Depends(get_db)):
    routines = db.query(Routine).order_by(Routine.time_block, Routine.time).all()
    return {"routines": [
        {
            "id": r.id,
            "title": r.title,
            "time_block": r.time_block,
            "time": r.time,
            "description": r.description,
            "created_at": str(r.created_at)
        } for r in routines
    ]}

@router.post("/routines")
def add_routine(req: RoutineCreate, db: Session = Depends(get_db)):
    routine = Routine(
        title=req.title,
        time_block=req.time_block,
        time=req.time,
        description=req.description
    )
    db.add(routine)
    db.commit()
    db.refresh(routine)
    return {"id": routine.id, "title": routine.title, "time_block": routine.time_block}

@router.delete("/routines/{routine_id}")
def delete_routine(routine_id: int, db: Session = Depends(get_db)):
    routine = db.query(Routine).filter(Routine.id == routine_id).first()
    if not routine:
        return {"error": "Routine not found"}
    db.delete(routine)
    db.commit()
    return {"message": "Routine deleted"}
