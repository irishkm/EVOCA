from fastapi import APIRouter, UploadFile, File, Form, Depends
from sqlalchemy.orm import Session
from db import SessionLocal
from models import Memory
from embeddings import get_embedding
from vector_store import add_vector
from PIL import Image
from transformers import BlipProcessor, BlipForConditionalGeneration
import torch
import io
import os
import uuid

router = APIRouter()

processor = BlipProcessor.from_pretrained("Salesforce/blip-image-captioning-base")
model = BlipForConditionalGeneration.from_pretrained("Salesforce/blip-image-captioning-base")
model.eval()

UPLOAD_DIR = os.path.join(os.path.dirname(__file__), "../../data/uploads")
os.makedirs(UPLOAD_DIR, exist_ok=True)

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

@router.post("/add-memory/image")
async def add_image_memory(
    file: UploadFile = File(...),
    title: str = Form(None),
    description: str = Form(None),
    db: Session = Depends(get_db)
):
    try:
        contents = await file.read()
        image = Image.open(io.BytesIO(contents)).convert("RGB")

        # Generate caption
        inputs = processor(image, return_tensors="pt")
        with torch.no_grad():
            output = model.generate(**inputs, max_new_tokens=50)
        caption = processor.decode(output[0], skip_special_tokens=True)

        # Save image file
        ext = os.path.splitext(file.filename)[1] or ".jpg"
        filename = f"{uuid.uuid4()}{ext}"
        filepath = os.path.join(UPLOAD_DIR, filename)
        with open(filepath, "wb") as f:
            f.write(contents)

        image_url = f"/uploads/{filename}"

        # Use user text if provided, otherwise use AI caption
        # Normalize empty strings
        title = title.strip() if title else None
        description = description.strip() if description else None

        # Use AI caption as fallback
        final_title = title or caption
        final_description = description or caption

        content = f"{final_title}. {final_description}"
        summary = final_title[:100]

        memory = Memory(content=content, summary=summary, image_url=image_url)
        db.add(memory)
        db.commit()
        db.refresh(memory)

        embedding = get_embedding(content)
        add_vector(embedding, memory.id)

        return {"message": "Image memory stored", "caption": caption, "id": memory.id, "image_url": image_url}

    except Exception as e:
        return {"error": str(e)}