from fastapi import APIRouter, Depends, UploadFile, File, Form
from sqlalchemy.orm import Session
from sqlalchemy import Column, Integer, String, DateTime
from db import SessionLocal, Base
from datetime import datetime
import os, uuid

router = APIRouter()

UPLOAD_DIR = os.path.join(os.path.dirname(__file__), "../../data/uploads")
os.makedirs(UPLOAD_DIR, exist_ok=True)

class Person(Base):
    __tablename__ = "people"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String)
    relationship = Column(String)
    photo_url = Column(String, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

@router.get("/people")
def get_people(db: Session = Depends(get_db)):
    people = db.query(Person).order_by(Person.created_at.desc()).all()
    return {"people": [
        {"id": p.id, "name": p.name, "relationship": p.relationship,
         "photo_url": p.photo_url, "created_at": str(p.created_at)}
        for p in people
    ]}

@router.post("/people")
def add_person(name: str, relationship: str, db: Session = Depends(get_db)):
    person = Person(name=name, relationship=relationship)
    db.add(person)
    db.commit()
    db.refresh(person)
    return {"id": person.id, "name": person.name, "relationship": person.relationship}

@router.post("/people/{person_id}/photo")
async def upload_person_photo(person_id: int, file: UploadFile = File(...), db: Session = Depends(get_db)):
    person = db.query(Person).filter(Person.id == person_id).first()
    if not person:
        return {"error": "Person not found"}

    contents = await file.read()
    ext = os.path.splitext(file.filename)[1] or ".jpg"
    filename = f"person_{uuid.uuid4()}{ext}"
    filepath = os.path.join(UPLOAD_DIR, filename)
    with open(filepath, "wb") as f:
        f.write(contents)

    person.photo_url = f"/uploads/{filename}"
    db.commit()
    db.refresh(person)
    return {"id": person.id, "name": person.name, "photo_url": person.photo_url}

@router.delete("/people/{person_id}")
def delete_person(person_id: int, db: Session = Depends(get_db)):
    person = db.query(Person).filter(Person.id == person_id).first()
    if not person:
        return {"error": "Person not found"}
    db.delete(person)
    db.commit()
    return {"message": "Person deleted"}