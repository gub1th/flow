import json
import os
from typing import List, Optional

import httpx
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from supabase import Client, create_client

# Load environment variables
load_dotenv()

app = FastAPI()

# Allow frontend to connect
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize Supabase
supabase_url = os.getenv("SUPABASE_URL")
supabase_key = os.getenv("SUPABASE_KEY")
openai_api_key = os.getenv("OPENAI_API_KEY")

if not supabase_url or not supabase_key:
    raise Exception("SUPABASE_URL and SUPABASE_KEY must be set")

supabase: Client = create_client(supabase_url, supabase_key)


# Pydantic models
class DumpCreate(BaseModel):
    text: str


class DumpResponse(BaseModel):
    id: str
    text: str
    created_at: str
    suggestion_generated: bool


class SuggestionRequest(BaseModel):
    dump_text: str


class SuggestionResponse(BaseModel):
    goal_title: Optional[str]
    reason: str


class GoalCreate(BaseModel):
    title: str
    source_dump_id: Optional[str] = None


class GoalResponse(BaseModel):
    id: str
    title: str
    created_at: str
    status: str


@app.get("/")
def read_root():
    return {"status": "ok"}


@app.post("/dumps", response_model=DumpResponse)
async def create_dump(dump: DumpCreate):
    try:
        result = (
            supabase.table("dumps")
            .insert({"text": dump.text, "suggestion_generated": False})
            .execute()
        )

        if not result.data:
            raise HTTPException(status_code=500, detail="Failed to create dump")

        return result.data[0]
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/dumps", response_model=List[DumpResponse])
async def get_dumps(limit: int = 10):
    try:
        result = (
            supabase.table("dumps")
            .select("*")
            .order("created_at", desc=True)
            .limit(limit)
            .execute()
        )
        return result.data
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/suggest", response_model=SuggestionResponse)
async def suggest_goal(request: SuggestionRequest):
    if not openai_api_key:
        # Return dummy suggestion for testing
        return SuggestionResponse(
            goal_title="Improve public speaking skills"
            if "speaking" in request.dump_text.lower()
            else None,
            reason="User expresses interest in self-improvement.",
        )

    prompt = f"""You are helping the user turn raw, stream-of-consciousness thoughts into clear but general, motivating goal titles for their personal productivity app called Flow.

            Raw thought just saved:
            "{request.dump_text}"

            Always suggest EXACTLY ONE concise goal title (8 words max), even if the thought is vague or indirect. Infer the most plausible goal-like intention if needed.

            Guidelines for titles:
            - Start with a strong action verb when possible (Build, Learn, Improve, Make, Get, etc.)
            - Keep it general, high-level, and inspiring — avoid specific metrics, times, or details unless they're explicitly in the raw thought
            - Phrase it as a positive commitment or outcome the user seems to want
            - If the thought is extremely off-topic (pure emotion without direction, random note, question with no implied want), return an empty object instead

            Good examples:
            Raw: "I should really start exercising more"
            → {{"goal_title": "Get in better shape"}}

            Raw: "Wish I could play guitar someday"
            → {{"goal_title": "Learn guitar"}}

            Raw: "App looks ugly, make it nicer"
            → {{"goal_title": "Make Flow beautiful"}}

            Raw: "finish this damn app already"
            → {{"goal_title": "Complete Flow app"}}

            Raw: "Work sucks today"
            → {{"goal_title": "Improve work satisfaction"}}

            Raw: "What's the weather like?"
            → {{}}

            Raw: "Just ate pizza lol"
            → {{}}

            Output ONLY valid JSON — no other text. Use empty object {{}} when no goal can reasonably be inferred.
            {{
            "goal_title": "string",
            "reason": "one short sentence explaining the goal (or why empty)"
            }}"""

    try:
        async with httpx.AsyncClient() as client:
            response = await client.post(
                "https://api.openai.com/v1/chat/completions",
                headers={
                    "Authorization": f"Bearer {openai_api_key}",
                    "Content-Type": "application/json",
                },
                json={
                    "model": "gpt-3.5-turbo",
                    "messages": [{"role": "user", "content": prompt}],
                    "temperature": 0.3,
                },
            )

            if response.status_code != 200:
                raise HTTPException(status_code=500, detail="AI service unavailable")

            content = response.json()["choices"][0]["message"]["content"]
            suggestion_data = json.loads(content)

            return SuggestionResponse(**suggestion_data)

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/goals", response_model=GoalResponse)
async def create_goal(goal: GoalCreate):
    try:
        result = (
            supabase.table("goals")
            .insert(
                {
                    "title": goal.title,
                    "status": "backlog",
                    "source_dump_id": goal.source_dump_id,
                }
            )
            .execute()
        )

        if not result.data:
            raise HTTPException(status_code=500, detail="Failed to create goal")

        return result.data[0]
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/goals", response_model=List[GoalResponse])
async def get_goals(status: Optional[str] = None):
    try:
        query = supabase.table("goals").select("*").order("created_at", desc=True)
        if status:
            query = query.eq("status", status)
        result = query.execute()
        return result.data
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.put("/goals/{goal_id}/activate")
async def activate_goal(goal_id: str):
    try:
        result = (
            supabase.table("goals")
            .update({"status": "active"})
            .eq("id", goal_id)
            .execute()
        )

        if not result.data:
            raise HTTPException(status_code=404, detail="Goal not found")

        return result.data[0]
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.put("/goals/{goal_id}/archive")
async def archive_goal(goal_id: str):
    try:
        result = (
            supabase.table("goals")
            .update({"status": "archived"})
            .eq("id", goal_id)
            .execute()
        )

        if not result.data:
            raise HTTPException(status_code=404, detail="Goal not found")

        return result.data[0]
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(app, host="0.0.0.0", port=8000)
