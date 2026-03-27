from __future__ import annotations

import json
import logging

from fastapi import HTTPException
from google import genai
from google.genai import types
from google.genai.errors import ClientError

from app.config import settings
from app.models.schemas import Story, StoryPage, StoryRequest
from app.prompts.story_prompt import (
    STORY_SYSTEM_PROMPT,
    STORY_SYSTEM_PROMPT_STRICT,
    build_story_user_prompt,
)

logger = logging.getLogger(__name__)

_client = genai.Client(api_key=settings.gemini_api_key)


async def generate_story(request: StoryRequest) -> Story:
    """
    Call Gemini to generate a structured Hebrew children's story.
    Retries once with a stricter prompt if JSON parsing fails.
    """
    user_prompt = build_story_user_prompt(
        hero_names=request.hero_names,
        theme=request.theme,
        age_group=request.age_group.value,
        hero_genders=request.hero_genders or None,
    )

    raw = await _call_gemini(STORY_SYSTEM_PROMPT, user_prompt)
    story = _parse_story(raw, request)

    if story is None:
        logger.warning("First parse attempt failed; retrying with strict prompt.")
        raw = await _call_gemini(STORY_SYSTEM_PROMPT_STRICT, user_prompt)
        story = _parse_story(raw, request)

    if story is None:
        raise HTTPException(
            status_code=500,
            detail={"code": "parse_error", "message": "לא הצלחנו לעבד את הסיפור. אנא נסה שוב."},
        )

    return story


async def _call_gemini(system_prompt: str, user_prompt: str) -> str:
    """Send a Gemini chat completion request and return the raw text content."""
    try:
        response = await _client.aio.models.generate_content(
            model=settings.story_model,
            contents=user_prompt,
            config=types.GenerateContentConfig(
                system_instruction=system_prompt,
                response_mime_type="application/json",
                temperature=0.85,
                max_output_tokens=8000,
                thinking_config=types.ThinkingConfig(thinking_budget=0),
            ),
        )
        return response.text or ""
    except ClientError as exc:
        if exc.code == 429:
            raise HTTPException(
                status_code=429,
                headers={"Retry-After": "60"},
                detail={"code": "rate_limited", "message": "עברנו את מגבלת הבקשות. אנא נסה שוב בעוד דקה."},
            ) from exc
        logger.error("Gemini story error: %s", exc)
        raise HTTPException(
            status_code=502,
            detail={"code": "gemini_error", "message": "שגיאה בשירות ה-AI. אנא נסה שוב."},
        ) from exc
    except Exception as exc:
        logger.error("Gemini story unexpected error: %s", exc)
        raise HTTPException(
            status_code=502,
            detail={"code": "gemini_error", "message": "שגיאה בשירות ה-AI. אנא נסה שוב."},
        ) from exc


def _parse_story(raw: str, request: StoryRequest) -> Story | None:
    """Parse the raw Gemini JSON response into a Story model. Returns None on failure."""
    try:
        data = json.loads(raw)
        char_desc = data.get("character_description", "").strip()

        # Prepend the character description to every image_prompt so the image
        # model receives identical character anchoring on every parallel call.
        pages = [
            StoryPage(
                page_number=p["page_number"],
                text=p["text"],
                image_prompt=(
                    f"{char_desc}. {p['image_prompt']}" if char_desc else p["image_prompt"]
                ),
            )
            for p in data["pages"][: settings.max_pages]
        ]
        return Story(
            title=data["title"],
            age_group=request.age_group,
            hero_names=request.hero_names,
            character_description=char_desc,
            pages=pages,
        )
    except Exception as exc:
        logger.warning("Story parse error: %s | raw=%s", exc, raw[:200])
        return None
