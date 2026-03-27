# MyStory — Children's Story Generator: Project Spec

## Overview

A web app that generates personalised, illustrated Hebrew children's stories.
The user fills a short form; the backend produces a structured story (JSON) via
GPT-4o-mini, then generates one DALL-E 3 illustration per page.
The frontend renders the result as an animated, RTL picture-book.

---

## Tech Stack

| Layer     | Technology                        |
|-----------|-----------------------------------|
| Backend   | Python 3.11+, FastAPI, Pydantic v2 |
| Frontend  | React 18, Vite, TypeScript        |
| AI        | OpenAI `gpt-4o-mini` (story), `dall-e-3` (images) |
| Styling   | Tailwind CSS + Framer Motion      |
| Fonts     | Google Fonts: Heebo (Hebrew UI), Fredoka One (display) |

---

## Folder Structure

```
MyStory/                          ← repo root (monorepo)
├── backend/
│   ├── app/
│   │   ├── __init__.py
│   │   ├── main.py               ← FastAPI app, CORS, router mounts
│   │   ├── routers/
│   │   │   ├── __init__.py
│   │   │   ├── story.py          ← POST /api/generate-story
│   │   │   └── images.py         ← POST /api/generate-images
│   │   ├── services/
│   │   │   ├── __init__.py
│   │   │   ├── story_service.py  ← GPT-4o-mini prompt + parse
│   │   │   └── image_service.py  ← DALL-E 3 generation (async parallel)
│   │   ├── models/
│   │   │   ├── __init__.py
│   │   │   └── schemas.py        ← All Pydantic models
│   │   ├── prompts/
│   │   │   ├── story_prompt.py   ← Story prompt templates
│   │   │   └── image_prompt.py   ← Image prompt templates
│   │   └── config.py             ← Settings (env vars via pydantic-settings)
│   ├── requirements.txt
│   └── .env.example
│
├── frontend/
│   ├── public/
│   │   └── fonts/                ← Self-hosted fallback fonts (optional)
│   ├── src/
│   │   ├── main.tsx              ← React root, RTL provider
│   │   ├── App.tsx               ← Router (React Router v6)
│   │   ├── components/
│   │   │   ├── StoryForm/
│   │   │   │   ├── StoryForm.tsx ← Hero names, theme, age inputs
│   │   │   │   └── StoryForm.css
│   │   │   ├── Book/
│   │   │   │   ├── BookViewer.tsx      ← Page-flip controller
│   │   │   │   ├── BookPage.tsx        ← Single page (image + text)
│   │   │   │   ├── PageTurnAnimation.tsx
│   │   │   │   └── Book.css
│   │   │   ├── LoadingMagic/
│   │   │   │   └── LoadingMagic.tsx    ← Animated "magic" loading screen
│   │   │   └── UI/
│   │   │       ├── StarParticles.tsx   ← Background particle effect
│   │   │       ├── MagicButton.tsx
│   │   │       └── ErrorBanner.tsx
│   │   ├── hooks/
│   │   │   ├── useStoryGenerator.ts    ← Orchestrates both API calls
│   │   │   └── usePageFlip.ts          ← Page navigation state
│   │   ├── api/
│   │   │   └── client.ts              ← Typed fetch wrappers
│   │   ├── types/
│   │   │   └── story.ts               ← TypeScript mirrors of Pydantic models
│   │   ├── i18n/
│   │   │   └── he.ts                  ← Hebrew UI strings
│   │   ├── styles/
│   │   │   ├── globals.css            ← RTL base, Tailwind directives
│   │   │   └── animations.css         ← Keyframe definitions
│   │   └── utils/
│   │       └── ageGroup.ts            ← Age → label helper
│   ├── index.html
│   ├── vite.config.ts
│   ├── tailwind.config.ts
│   ├── tsconfig.json
│   └── package.json
│
├── SPEC.md
└── README.md
```

---

## Age Groups

| Label (Hebrew) | Age Range | Page Count | Language Style              |
|----------------|-----------|------------|-----------------------------|
| פעוט           | 2–4       | 3–5 pages  | Very simple sentences, repetition, onomatopoeia |
| ילד            | 5–7       | 5–8 pages  | Short paragraphs, mild adventure, clear resolution |
| גדול           | 8–10      | 7–10 pages | Richer vocabulary, subplot, emotional depth |

---

## Pydantic Models (`backend/app/models/schemas.py`)

```python
from __future__ import annotations
from enum import Enum
from typing import Annotated
from pydantic import BaseModel, Field, field_validator


# ── Enums ────────────────────────────────────────────────────────────────────

class AgeGroup(str, Enum):
    TODDLER = "פעוט"   # 2-4
    CHILD   = "ילד"    # 5-7
    OLDER   = "גדול"   # 8-10


# ── Request Models ────────────────────────────────────────────────────────────

class StoryRequest(BaseModel):
    hero_names: Annotated[list[str], Field(min_length=1, max_length=3)]
    theme: Annotated[str, Field(min_length=2, max_length=120)]
    child_age: Annotated[int, Field(ge=2, le=10)]

    @field_validator("hero_names")
    @classmethod
    def names_not_empty(cls, v: list[str]) -> list[str]:
        for name in v:
            if not name.strip():
                raise ValueError("Hero name must not be blank")
        return [n.strip() for n in v]

    @property
    def age_group(self) -> AgeGroup:
        if self.child_age <= 4:
            return AgeGroup.TODDLER
        elif self.child_age <= 7:
            return AgeGroup.CHILD
        return AgeGroup.OLDER


class ImageRequest(BaseModel):
    pages: list[StoryPage]
    art_style: str = "watercolor children's book illustration, soft pastel colors"


# ── Domain Models ─────────────────────────────────────────────────────────────

class StoryPage(BaseModel):
    page_number: Annotated[int, Field(ge=1, le=10)]
    text: str                          # Hebrew story text for this page
    image_prompt: str                  # English prompt for DALL-E 3


class Story(BaseModel):
    title: str                         # Hebrew story title
    age_group: AgeGroup
    hero_names: list[str]
    pages: list[StoryPage]


# ── Response Models ───────────────────────────────────────────────────────────

class StoryResponse(BaseModel):
    story: Story


class PageImage(BaseModel):
    page_number: int
    image_url: str                     # DALL-E 3 URL (valid ~1 hour)
    revised_prompt: str | None = None  # DALL-E may revise the prompt


class ImageResponse(BaseModel):
    images: list[PageImage]


# ── Error Models ──────────────────────────────────────────────────────────────

class ErrorDetail(BaseModel):
    code: str
    message: str
    field: str | None = None


class ErrorResponse(BaseModel):
    error: ErrorDetail
```

---

## API Contracts

### `POST /api/generate-story`

Generates the story text + per-page image prompts.

**Request**
```json
{
  "hero_names": ["נועה", "לב"],
  "theme": "הרפתקה בתוך ספרייה קסומה",
  "child_age": 6
}
```

**Response 200**
```json
{
  "story": {
    "title": "הספרייה הקסומה של נועה ולב",
    "age_group": "ילד",
    "hero_names": ["נועה", "לב"],
    "pages": [
      {
        "page_number": 1,
        "text": "יום אחד נועה ולב נכנסו לספרייה ישנה...",
        "image_prompt": "Two children entering a magical glowing library, soft watercolor style, warm light, wonder expression"
      }
      // … up to 8 pages for age 6
    ]
  }
}
```

**Error Responses**

| Status | `code`               | Cause                              |
|--------|----------------------|------------------------------------|
| 422    | `validation_error`   | Invalid request body               |
| 502    | `openai_error`       | GPT API failure                    |
| 500    | `parse_error`        | GPT returned malformed JSON        |
| 429    | `rate_limited`       | OpenAI rate limit hit              |

---

### `POST /api/generate-images`

Generates DALL-E 3 images for all pages in parallel.

**Request**
```json
{
  "pages": [
    { "page_number": 1, "text": "...", "image_prompt": "Two children entering a magical glowing library..." }
  ],
  "art_style": "watercolor children's book illustration, soft pastel colors"
}
```

**Response 200**
```json
{
  "images": [
    {
      "page_number": 1,
      "image_url": "https://oaidalleapiprodscus.blob.core.windows.net/...",
      "revised_prompt": "..."
    }
  ]
}
```

**Error Responses**

| Status | `code`               | Cause                              |
|--------|----------------------|------------------------------------|
| 422    | `validation_error`   | Invalid request body               |
| 502    | `openai_error`       | DALL-E API failure on any page     |
| 429    | `rate_limited`       | DALL-E rate limit hit              |

> Images are returned as expiring OpenAI URLs (~1 hour TTL).
> The frontend should display them immediately and not cache long-term.

---

## Prompt Templates

### Story Prompt (`backend/app/prompts/story_prompt.py`)

```python
AGE_INSTRUCTIONS: dict[str, str] = {
    "פעוט": (
        "Use very simple Hebrew words. "
        "Short sentences (max 10 words). "
        "Lots of repetition and sounds (e.g. בום! זום!). "
        "3 to 5 pages."
    ),
    "ילד": (
        "Use clear, friendly Hebrew. "
        "Short paragraphs (2-3 sentences). "
        "Light adventure with a happy resolution. "
        "5 to 8 pages."
    ),
    "גדול": (
        "Use richer Hebrew vocabulary. "
        "Include a small subplot or challenge to overcome. "
        "Allow emotional depth and surprise. "
        "7 to 10 pages."
    ),
}

STORY_SYSTEM_PROMPT = """\
You are a creative Hebrew children's story writer.
Always respond with valid JSON only — no markdown, no explanation.
The JSON must match this exact schema:
{
  "title": "<Hebrew story title>",
  "pages": [
    {
      "page_number": <int>,
      "text": "<Hebrew story text for this page>",
      "image_prompt": "<English image description for DALL-E, 1-2 sentences>"
    }
  ]
}
Rules for image_prompt:
- Write in English
- Describe only what is visible (no abstract concepts)
- Do NOT include character names; describe appearance instead
- Always end with: "children's book illustration, soft watercolor style"
"""

def build_story_user_prompt(
    hero_names: list[str],
    theme: str,
    age_group: str,
) -> str:
    names = "، ".join(hero_names)   # Arabic comma looks natural in Hebrew context
    age_instructions = AGE_INSTRUCTIONS[age_group]
    return (
        f"כתוב סיפור ילדים בעברית.\n"
        f"גיבורים: {names}\n"
        f"נושא: {theme}\n"
        f"הוראות גיל: {age_instructions}\n"
        f"החזר JSON בלבד."
    )
```

### Image Prompt (`backend/app/prompts/image_prompt.py`)

```python
def build_image_prompt(page_image_prompt: str, art_style: str) -> str:
    """
    Wraps the per-page prompt with style and safety guardrails.
    Kept short to stay within DALL-E token budget.
    """
    return (
        f"{page_image_prompt}, {art_style}, "
        "no text or letters in image, child-safe, vibrant colors"
    )
```

---

## Error Handling Strategy

### Backend

1. **OpenAI failures** — catch `openai.OpenAIError`; return `502` with `openai_error` code.
2. **JSON parse failures** — if GPT response cannot be parsed to `Story`, retry once with a stricter prompt; on second failure return `500 parse_error`.
3. **Partial image failures** — if one DALL-E page fails in the parallel batch, return the successful images and mark the failed page with `image_url: null` and an `error` field. Frontend shows a placeholder illustration for that page.
4. **Rate limits** — catch `openai.RateLimitError`; return `429` with `Retry-After` header set to 60s.
5. **Validation** — Pydantic v2 handles request validation automatically; FastAPI returns `422`.

### Frontend

| Scenario | UI Behaviour |
|---|---|
| Story generation fails | Full-page friendly error banner (Hebrew), retry button |
| Single image fails | Placeholder watercolour texture shown for that page |
| Network timeout | Toast notification, retry option |
| All images pending | Per-page shimmer skeleton; images swap in as they resolve |

---

## Animation Plan

### Library / Tools
- **Framer Motion** — all page-level transitions, entrance animations
- **CSS keyframes** — particle effects, sparkle overlays, loading states
- **Tailwind** — utility-class micro-interactions (hover scale, tap feedback)

### Scenes

#### 1. Form Page — `StoryForm`
- Background: slow-drifting star particles (`StarParticles.tsx`, CSS `@keyframes float`)
- Input fields: gentle glow on focus (`box-shadow` pulse)
- Submit button (`MagicButton`): shimmer sweep on hover, scale bounce on click

#### 2. Loading Screen — `LoadingMagic`
- Full-screen overlay with animated magic wand drawing stars
- Framer Motion staggered text: "יוצרים את הסיפור שלך... ✨"
- Progress steps visible: "כותבים סיפור → מצייר תמונות → כמעט מוכן"

#### 3. Book Viewer — `BookViewer`
- **Page turn**: 3D CSS `perspective` + `rotateY` transform (Framer Motion `AnimatePresence`)
  - Forward: right page folds to left (`rotateY: 0 → -180deg`)
  - Back: left page unfolds to right
  - Duration: 600ms ease-in-out
- **Page entrance**: text slides up + fades in (delay after page turn completes)
- **Image reveal**: crossfade from shimmer skeleton to loaded image
- **Cover page**: bounces in with a "book dropping onto table" spring animation

#### 4. Navigation Controls
- Previous / Next arrows: appear on hover with spring entrance
- Page indicator dots: active dot pulses gently

#### 5. Accessibility / Reduced Motion
- All animations respect `prefers-reduced-motion` media query
- Simple crossfades replace 3D flips when reduced motion is on

---

## RTL / Hebrew Support

- `index.html`: `<html lang="he" dir="rtl">`
- Tailwind config: enable RTL variant (`rtl:` prefix)
- `globals.css`:
  ```css
  body { direction: rtl; font-family: 'Heebo', sans-serif; }
  ```
- All flex layouts use `flex-row-reverse` awareness via RTL utilities
- Page-turn direction reversed for RTL (Hebrew books open right-to-left)
- Error messages, labels, and placeholders all in Hebrew (see `i18n/he.ts`)

---

## How to Run Locally

### Prerequisites
- Python 3.11+
- Node.js 20+
- An OpenAI API key with access to `gpt-4o-mini` and `dall-e-3`

### Backend

```bash
cd backend

# 1. Create virtual environment
python -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate

# 2. Install dependencies
pip install -r requirements.txt

# 3. Configure environment
cp .env.example .env
# Edit .env and add: OPENAI_API_KEY=sk-...

# 4. Run dev server (port 8000, auto-reload)
uvicorn app.main:app --reload --port 8000
```

Backend available at: `http://localhost:8000`
Interactive docs: `http://localhost:8000/docs`

### Frontend

```bash
cd frontend

# 1. Install dependencies
npm install

# 2. Configure environment
echo "VITE_API_BASE_URL=http://localhost:8000" > .env.local

# 3. Run dev server (port 5173, HMR)
npm run dev
```

Frontend available at: `http://localhost:5173`

### Running Both Together (optional helper)

From the repo root, create a `Makefile`:
```makefile
dev:
	cd backend && source .venv/bin/activate && uvicorn app.main:app --reload --port 8000 &
	cd frontend && npm run dev
```
Then: `make dev`

---

## Environment Variables

### Backend (`.env`)

| Variable | Required | Description |
|---|---|---|
| `OPENAI_API_KEY` | Yes | OpenAI secret key |
| `CORS_ORIGINS` | No | Comma-separated allowed origins (default: `http://localhost:5173`) |
| `MAX_PAGES` | No | Hard cap on pages (default: `10`) |

### Frontend (`.env.local`)

| Variable | Required | Description |
|---|---|---|
| `VITE_API_BASE_URL` | Yes | Backend base URL |

---

## `requirements.txt`

```
fastapi>=0.111.0
uvicorn[standard]>=0.29.0
openai>=1.30.0
pydantic>=2.7.0
pydantic-settings>=2.2.0
python-dotenv>=1.0.0
httpx>=0.27.0
```

## `package.json` (key dependencies)

```json
{
  "dependencies": {
    "react": "^18.3.0",
    "react-dom": "^18.3.0",
    "react-router-dom": "^6.23.0",
    "framer-motion": "^11.2.0",
    "axios": "^1.7.0"
  },
  "devDependencies": {
    "@types/react": "^18.3.0",
    "@types/react-dom": "^18.3.0",
    "@vitejs/plugin-react": "^4.3.0",
    "typescript": "^5.4.0",
    "vite": "^5.2.0",
    "tailwindcss": "^3.4.0",
    "autoprefixer": "^10.4.0",
    "postcss": "^8.4.0"
  }
}
```

---

## Key Design Decisions

| Decision | Rationale |
|---|---|
| Story and image generation are **two separate API calls** | Story text appears instantly; images stream in page-by-page without blocking UX |
| Images generated **in parallel** (asyncio.gather) | Reduces total wait from ~60s sequential to ~10–15s for 10 pages |
| Image prompts generated by **GPT alongside story text** | Ensures visual coherence with the narrative; avoids a second LLM call |
| DALL-E URLs returned **as-is** (no server-side storage) | Keeps backend stateless; acceptable given ~1hr TTL for immediate display |
| **No database** | MVP scope; each session is ephemeral |
