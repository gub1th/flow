# Flow - Ultra-Minimal Goals App

A simple app for dumping thoughts and turning them into actionable goals with AI assistance.

## Core Loop

1. **Dump thoughts** - Type raw thoughts into a big textarea
2. **Get instant AI suggestion** - AI suggests at most one goal (or nothing)
3. **Accept/Deny immediately** - No backlog, decisions are made in the moment
4. **Track active goals** - Simple list of accepted goals

## Tech Stack

- **Frontend**: Vite + React + TypeScript
- **Backend**: FastAPI + Python
- **Database**: Supabase (PostgreSQL)
- **AI**: OpenAI GPT-3.5-turbo

## Setup

### 1. Clone and Install Dependencies

```bash
# Frontend
cd frontend
npm install

# Backend
cd ../backend
python3 -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install -r requirements.txt
```

### 2. Set up Supabase

1. Create a new Supabase project at https://supabase.com
2. Run the SQL in `backend/database.sql` in the Supabase SQL editor
3. Get your project URL and anon key from Supabase settings

### 3. Environment Variables

Create `.env` file in `backend/`:

```bash
cp .env.example .env
```

Edit `.env` with your credentials:

```env
SUPABASE_URL=your_supabase_url
SUPABASE_KEY=your_supabase_anon_key
OPENAI_API_KEY=your_openai_api_key  # Optional - will use dummy suggestions without it
```

### 4. Run the App

Start both servers:

```bash
# Backend (in terminal 1)
cd backend
source venv/bin/activate
python main.py

# Frontend (in terminal 2)
cd frontend
npm run dev
```

The app will be available at:
- Frontend: http://localhost:5173
- Backend API: http://localhost:8000

## API Endpoints

- `POST /dumps` - Save a new thought dump
- `GET /dumps` - Get recent dumps
- `POST /suggest` - Get AI goal suggestion from dump text
- `POST /goals` - Create a new goal
- `GET /goals` - Get active goals

## Features

- ✅ Big textarea for thought dumping
- ✅ Instant AI goal suggestions (max 1 per dump)
- ✅ Accept/Deny buttons for immediate decisions
- ✅ Active goals list (title + timestamp)
- ✅ Recent dumps list with previews
- ✅ No backlog clutter - suggestions are accepted or vanish forever
- ✅ Works without OpenAI key (dummy suggestions for testing)

## Philosophy

This MVP focuses on:
- **Zero delayed decisions** - suggestions are acted on immediately
- **No decision debt** - nothing lingers in a "maybe" backlog
- **Ultra-low maintenance** - goals are just a list of things you once cared about
- **High signal suggestions** - AI suggests at most one goal, never spam

## Future Enhancements

Once the core loop feels good:
- Add subtasks/breakdowns to active goals
- Light tracking (done/skipped)
- Real backlog for paused goals
- Goal analytics and insights
