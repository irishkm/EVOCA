from sqlalchemy import Column, Integer, String, DateTime, Boolean, Text
from db import Base
from datetime import datetime

class Memory(Base):
    __tablename__ = "memories"

    id = Column(Integer, primary_key=True, index=True)
    content = Column(String)
    summary = Column(String)
    image_url = Column(String, nullable=True)
    processing_status = Column(String, default="complete")
    created_at = Column(DateTime, default=datetime.utcnow)

class Routine(Base):
    __tablename__ = "routines"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String, nullable=False)
    time_block = Column(String, default="morning")  # morning, afternoon, evening, night
    time = Column(String, nullable=True)  # e.g. "08:00"
    description = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow)

class Medication(Base):
    __tablename__ = "medications"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    dosage = Column(String, nullable=True)
    schedule = Column(String, nullable=True)  # e.g. "Twice daily"
    notes = Column(Text, nullable=True)
    taken_today = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)

class EmergencyContact(Base):
    __tablename__ = "emergency_contacts"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    relationship = Column(String, nullable=True)
    phone = Column(String, nullable=True)
    photo_url = Column(String, nullable=True)
    priority = Column(Integer, default=0)
    created_at = Column(DateTime, default=datetime.utcnow)