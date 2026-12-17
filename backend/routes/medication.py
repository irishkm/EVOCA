from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from db import SessionLocal
from models import Medication
from pydantic import BaseModel
from typing import Optional

router = APIRouter()

class MedicationCreate(BaseModel):
    name: str
    dosage: Optional[str] = None
    schedule: Optional[str] = None
    notes: Optional[str] = None

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

@router.get("/medications")
def get_medications(db: Session = Depends(get_db)):
    meds = db.query(Medication).order_by(Medication.created_at.desc()).all()
    return {"medications": [
        {
            "id": m.id,
            "name": m.name,
            "dosage": m.dosage,
            "schedule": m.schedule,
            "notes": m.notes,
            "taken_today": m.taken_today,
            "created_at": str(m.created_at)
        } for m in meds
    ]}

@router.post("/medications")
def add_medication(req: MedicationCreate, db: Session = Depends(get_db)):
    med = Medication(
        name=req.name,
        dosage=req.dosage,
        schedule=req.schedule,
        notes=req.notes
    )
    db.add(med)
    db.commit()
    db.refresh(med)
    return {"id": med.id, "name": med.name}

@router.put("/medications/{med_id}/taken")
def toggle_taken(med_id: int, db: Session = Depends(get_db)):
    med = db.query(Medication).filter(Medication.id == med_id).first()
    if not med:
        return {"error": "Medication not found"}
    med.taken_today = not med.taken_today
    db.commit()
    db.refresh(med)
    return {"id": med.id, "taken_today": med.taken_today}

@router.delete("/medications/{med_id}")
def delete_medication(med_id: int, db: Session = Depends(get_db)):
    med = db.query(Medication).filter(Medication.id == med_id).first()
    if not med:
        return {"error": "Medication not found"}
    db.delete(med)
    db.commit()
    return {"message": "Medication deleted"}
