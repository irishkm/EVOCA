# EVOCA

RAG-based memory assistant originally designed to support Alzheimer's patients. Store memories as text, voice notes, or images, then ask questions answered from those memories.

Built solo as a final-year project.

## Stack

- **Backend:** FastAPI, SQLite
- **Retrieval:** FAISS, Sentence Transformers
- **Generation:** TinyLLaMA via Ollama
- **Audio:** Whisper (speech-to-text)
- **Images:** BLIP (image captioning)
- **Frontend:** HTML / CSS / JavaScript (working). React scaffold present but incomplete.

## How it works

1. User adds a memory — text, a voice note, or an image.
2. Voice notes are transcribed with Whisper; images are captioned with BLIP.
3. The text is chunked and embedded with Sentence Transformers.
4. Embeddings are stored in a FAISS index; metadata lives in SQLite.
5. A question is embedded, the top matching chunks are retrieved from FAISS, and TinyLLaMA generates an answer grounded in those chunks.

## Setup

Requires Python 3.11 and Ollama.

```powershell
cd backend
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
ollama pull tinyllama
python -m uvicorn main:app --reload
```

Then open `frontend/index.html` in a browser.

`data/` (SQLite database, FAISS index, uploads) is created at runtime and is gitignored. Model weights (Whisper, BLIP, TinyLLaMA) are downloaded on first run and are not committed.

## Known limitations

- Single-user, local-only; no auth.
- Retrieval is top-k FAISS by embedding similarity only — no reranking, so weak matches can slip into the prompt.
- Answers depend on TinyLLaMA, a small model; it can hallucinate when retrieved context is thin.
- React frontend is a scaffold only; the plain HTML frontend is the working one.