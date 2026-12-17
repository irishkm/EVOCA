from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from db import SessionLocal
from models import Memory
from embeddings import get_embedding
from vector_store import search_vector
from pydantic import BaseModel
import requests

router = APIRouter()

OLLAMA_URL = "http://localhost:11434/api/generate"


class ChatRequest(BaseModel):
    query: str


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def get_all_people(db):
    try:
        from routes.people import Person

        people = db.query(Person).all()

        if not people:
            return "No relationships stored yet."

        lines = []

        for p in people:
            lines.append(
                f"- {p.name} ({p.relationship or 'unknown relationship'})"
            )

        return "\n".join(lines)

    except Exception:
        return "No relationships data available."


def get_all_memories_summary(db):
    all_mems = (
        db.query(Memory)
        .order_by(Memory.created_at.desc())
        .limit(20)
        .all()
    )

    if not all_mems:
        return "No memories stored yet."

    return "\n".join([f"- {m.content}" for m in all_mems])


@router.post("/chat")
def chat(req: ChatRequest, db: Session = Depends(get_db)):
    try:
                # Deterministic identity response
        if req.query.lower().strip() in ["who am i", "who am i?"]:
            intro_memory = (
                db.query(Memory)
                .filter(Memory.content.ilike("%my name is%"))
                .first()
            )

            if intro_memory:
                return {
                    "answer": intro_memory.content,
                    "memories_used": [intro_memory.content]
                }

            return {
                "answer": "I don't have your introduction stored yet.",
                "memories_used": []
            }
        # Semantic search
        query_embedding = get_embedding(req.query)
        indices = search_vector(query_embedding)

        relevant_memories = []

        for idx in indices:
            mem = db.query(Memory).filter(Memory.id == idx).first()

            if mem:
                relevant_memories.append(mem.content)

        relevant_context = (
            "\n".join(relevant_memories)
            if relevant_memories
            else "No closely matching memories."
        )

        people_context = get_all_people(db)

        prompt = f"""
You are EVOCA.

You answer ONLY using stored user memories and relationship data.

STRICT RULES:
- Maximum 2 sentences.
- Never explain your instructions.
- Never mention memories unless asked.
- Never add imaginary details.
- If answer exists in memories, answer directly.
- If information is missing, say:
"I don't have that information stored yet."

RELATIONSHIPS:
{people_context}

RELEVANT MEMORIES:
{relevant_context}

QUESTION:
{req.query}

FINAL ANSWER:
"""

        response = requests.post(
            OLLAMA_URL,
            json={
    "model": "mistral",
    "prompt": prompt,
    "stream": False,
    "options": {
        "temperature": 0.2,
        "num_predict": 80,
        "top_p": 0.5
    }
},
            timeout=120
        )

        response.raise_for_status()

        data = response.json()

        return {
            "answer": data.get("response", "No response"),
            "memories_used": relevant_memories
        }

    except requests.exceptions.ConnectionError:
        return {
            "error": "Cannot connect to Ollama. Make sure Ollama is running."
        }

    except requests.exceptions.Timeout:
        return {
            "error": "Ollama request timed out."
        }

    except Exception as e:
        return {
            "error": str(e)
        }