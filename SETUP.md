# Complete Setup Guide

## 1. Prerequisites
- Node.js (v18+)
- Python 3.8+
- Supabase account
- OpenAI API key (optional)

## 2. Frontend Setup (with shadcn/ui)

```bash
cd frontend
npm install
```

The frontend is now set up with:
- ✅ Vite + React + TypeScript
- ✅ Tailwind CSS
- ✅ shadcn/ui components (Button, Card, Textarea)
- ✅ Path aliases (@/*)

## 3. Backend Setup

```bash
cd backend
python3 -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install -r requirements.txt
```

## 4. Database Setup (Supabase)

1. Create a new project at https://supabase.com
2. Go to SQL Editor → New Query
3. Paste and run the contents of `backend/database.sql`
4. Get your credentials from Settings → API:
   - Project URL
   - anon/public key

## 5. Environment Variables

Create `backend/.env`:
```bash
cp backend/.env.example backend/.env
```

Edit with your credentials:
```env
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_KEY=your-anon-key
OPENAI_API_KEY=your-openai-key  # Optional
```

## 6. Run the App

### Terminal 1 - Backend:
```bash
cd backend
source venv/bin/activate
python main.py
```
Backend runs on: http://localhost:8000

### Terminal 2 - Frontend:
```bash
cd frontend
npm run dev
```
Frontend runs on: http://localhost:5173

## 7. Test the Core Loop

1. Open http://localhost:5173
2. Type thoughts in the textarea
3. Click "Save"
4. See AI suggestion (dummy if no OpenAI key)
5. Accept/Deny immediately
6. Check Active Goals and Recent Dumps sections

## Troubleshooting

### Frontend Issues:
- If shadcn components don't work: `cd frontend && npx shadcn@latest add button card textarea`
- If Tailwind classes don't apply: Restart the dev server
- Path alias issues: Make sure `tsconfig.json` has the paths configured

### Backend Issues:
- Module not found: Make sure virtual environment is activated
- Supabase connection: Check .env variables
- CORS errors: Backend should allow localhost:5173

### Database Issues:
- Run the SQL setup script in Supabase
- Check table names match exactly
- Verify RLS policies aren't blocking inserts

## Features Working

✅ **Core Loop**: Dump → AI Suggest → Accept/Deny → Goal
✅ **shadcn/ui**: Beautiful, accessible components  
✅ **Responsive Design**: Works on mobile and desktop
✅ **Type Safety**: Full TypeScript coverage
✅ **Fallback Mode**: Works without OpenAI key
✅ **Clean Architecture**: Separated frontend/backend

## Next Steps

Once you confirm this works:
1. Add real OpenAI integration
2. Implement goal archiving
3. Add user authentication
4. Deploy to production
