# MyStory — Claude Code Guide

## Stack
- **Backend**: Python 3.11+, FastAPI, Pydantic v2, google-genai SDK
- **Frontend**: React 19, Vite, TypeScript (strict), Tailwind CSS v3, Framer Motion
- **AI**: `gemini-2.5-flash` (story), `gemini-2.5-flash-image` (images, base64 data URLs)

## Commands

### Frontend
```bash
cd frontend
npm run dev          # dev server → http://localhost:5173
npm run build        # production build (runs tsc -b first)
npx tsc --noEmit     # type-check only (run after every change)
```

### Backend
```bash
cd backend
source .venv/bin/activate   # Windows: .venv\Scripts\activate
uvicorn app.main:app --reload --port 8000
```

### First-time setup
```bash
# Backend
cd backend && python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env          # add GEMINI_API_KEY

# Frontend
cd frontend && npm install
echo "VITE_API_BASE_URL=http://localhost:8000" > .env.local
```

## Project Layout (key paths)
```
backend/app/
  main.py            ← FastAPI app + CORS
  config.py          ← env vars (pydantic-settings)
  models/schemas.py  ← all Pydantic models
  routers/           ← story.py, images.py
  services/          ← story_service.py, image_service.py
  prompts/           ← story_prompt.py, image_prompt.py  ← ALL backend prompts

frontend/src/
  types/story.ts     ← TypeScript mirrors of Pydantic models
  lib/prompts.ts     ← ALL frontend prompt constants/config
  lib/age-groups.ts  ← ONLY place for age group logic
  api/client.ts      ← typed fetch wrappers (no OpenAI calls)
  hooks/             ← useStoryGenerator.ts, usePageFlip.ts
  components/        ← StoryForm/, Book/, LoadingMagic/, UI/
  i18n/he.ts         ← ALL Hebrew UI strings
```

## Rules (enforced — do not break)

### 1. No AI SDK on the client
The frontend MUST NOT import or call the google-genai SDK.
All AI calls happen in `backend/app/services/`.
The frontend only calls `/api/generate-story` and `/api/generate-images`.

### 2. All prompts in their canonical files
- Backend prompt strings → `backend/app/prompts/story_prompt.py` and `image_prompt.py`
- Frontend prompt-related constants → `frontend/src/lib/prompts.ts`
Never embed prompt strings inline in service files, components, or hooks.

### 3. Images always generated in parallel
In `image_service.py`, always use `asyncio.gather()` for Gemini image calls.
Never loop images sequentially — this would add ~60 s of latency per story.

### 4. Hebrew RTL on all components
Every component file must render with `dir="rtl"` (or inherit it from `<html dir="rtl">`).
All user-facing strings come from `frontend/src/i18n/he.ts`.
Never hardcode Hebrew text inline in component JSX.

### 5. Age group logic only in `lib/age-groups.ts`
The mapping age → (label, page range, style) lives exclusively in
`frontend/src/lib/age-groups.ts` (frontend) and `StoryRequest.age_group`
property (backend). Do not duplicate this logic elsewhere.

## TypeScript rules
- `strict: true` — no `any`, no type assertions without justification
- `verbatimModuleSyntax: true` — use `import type` for type-only imports
- `erasableSyntaxOnly: true` — no TypeScript enums; use `as const` objects
- Run `npx tsc --noEmit` and fix all errors before finishing any feature

## app running  
- every time you change something that influence on the app - re run the app yourself using /dev