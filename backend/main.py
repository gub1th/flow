import datetime
import json
import os
import sqlite3
import uuid
from pathlib import Path
from typing import List, Optional

import httpx
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

load_dotenv()

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

DB_PATH = Path(__file__).parent / "thoughts.db"
EMBEDDING_DIM = 1536

openai_api_key = os.getenv("OPENAI_API_KEY")


def init_db() -> None:
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(DB_PATH)
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS thoughts (
            id TEXT PRIMARY KEY,
            text TEXT NOT NULL,
            timestamp TEXT NOT NULL,
            embedding TEXT
        )
        """
    )
    conn.commit()
    conn.close()


def get_connection() -> sqlite3.Connection:
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


init_db()


class ThoughtCreate(BaseModel):
    text: str


class ThoughtResponse(BaseModel):
    id: str
    text: str
    timestamp: str
    embedding: Optional[List[float]] = None


class ErrorResponse(BaseModel):
    detail: str


def get_embedding(text: str) -> List[float]:
    if not openai_api_key:
        pseudo = [0.0] * EMBEDDING_DIM
        for token in text.split():
            bucket = hash(token) % EMBEDDING_DIM
            pseudo[bucket] += 1.0
        return pseudo

    try:
        response = httpx.post(
            "https://api.openai.com/v1/embeddings",
            headers={
                "Authorization": f"Bearer {openai_api_key}",
                "Content-Type": "application/json",
            },
            json={"model": "text-embedding-3-small", "input": text},
            timeout=30,
        )
        response.raise_for_status()
        return response.json()["data"][0]["embedding"]
    except Exception as exc:
        print(f"Error getting embedding: {exc}")
        return [0.0] * EMBEDDING_DIM


def deserialize_embedding(raw: Optional[str]) -> Optional[List[float]]:
    if not raw:
        return None
    try:
        return json.loads(raw)
    except json.JSONDecodeError:
        return None


def row_to_response(row: sqlite3.Row) -> ThoughtResponse:
    return ThoughtResponse(
        id=row["id"],
        text=row["text"],
        timestamp=row["timestamp"],
        embedding=deserialize_embedding(row["embedding"]),
    )


@app.post("/thoughts", response_model=ThoughtResponse, responses={500: {"model": ErrorResponse}})
async def create_thought(thought: ThoughtCreate):
    clean_text = thought.text.strip()
    if not clean_text:
        raise HTTPException(status_code=400, detail="Thought text cannot be empty")

    embedding = get_embedding(clean_text)

    thought_id = str(uuid.uuid4())
    timestamp = datetime.datetime.now(datetime.timezone.utc).isoformat()

    try:
        conn = get_connection()
        conn.execute(
            """
            INSERT INTO thoughts (id, text, timestamp, embedding)
            VALUES (?, ?, ?, ?)
            """,
            (
                thought_id,
                clean_text,
                timestamp,
                json.dumps(embedding),
            ),
        )
        conn.commit()
        row = conn.execute("SELECT * FROM thoughts WHERE id = ?", (thought_id,)).fetchone()
        conn.close()
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc

    return row_to_response(row)


@app.get("/thoughts", response_model=List[ThoughtResponse], responses={500: {"model": ErrorResponse}})
async def get_thoughts():
    try:
        conn = get_connection()
        rows = conn.execute(
            "SELECT * FROM thoughts ORDER BY timestamp DESC",
        ).fetchall()
        conn.close()
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc

    return [row_to_response(row) for row in rows]


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(app, host="0.0.0.0", port=8000)
