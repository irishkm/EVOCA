from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from db import SessionLocal
from models import EmergencyContact
from pydantic import BaseModel
from typing import Optional

router = APIRouter()

class EmergencyContactCreate(BaseModel):
    name: str
    relationship: Optional[str] = None
    phone: Optional[str] = None
    priority: int = 0

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

@router.get("/emergency-contacts")
def get_contacts(db: Session = Depends(get_db)):
    contacts = db.query(EmergencyContact).order_by(EmergencyContact.priority.desc(), EmergencyContact.created_at).all()
    return {"contacts": [
        {
            "id": c.id,
            "name": c.name,
            "relationship": c.relationship,
            "phone": c.phone,
            "photo_url": c.photo_url,
            "priority": c.priority,
            "created_at": str(c.created_at)
        } for c in contacts
    ]}

@router.post("/emergency-contacts")
def add_contact(req: EmergencyContactCreate, db: Session = Depends(get_db)):
    contact = EmergencyContact(
        name=req.name,
        relationship=req.relationship,
        phone=req.phone,
        priority=req.priority
    )
    db.add(contact)
    db.commit()
    db.refresh(contact)
    return {"id": contact.id, "name": contact.name}

@router.delete("/emergency-contacts/{contact_id}")
def delete_contact(contact_id: int, db: Session = Depends(get_db)):
    contact = db.query(EmergencyContact).filter(EmergencyContact.id == contact_id).first()
    if not contact:
        return {"error": "Contact not found"}
    db.delete(contact)
    db.commit()
    return {"message": "Contact deleted"}
