from __future__ import annotations

import asyncio
import base64
import logging

from google import genai
from google.genai import types
from google.genai.errors import ClientError

from app.config import settings
from app.models.schemas import ImageRequest, ImageResponse, PageImage
from app.prompts.image_prompt import build_image_prompt

logger = logging.getLogger(__name__)

_client = genai.Client(api_key=settings.gemini_api_key)


async def generate_images(request: ImageRequest) -> ImageResponse:
    """
    Generate Gemini images for all pages in parallel.
    Pages that fail individually return image_url=None with an error field.
    Images are returned as base64 data URLs (data:image/png;base64,...).
    """
    tasks = [
        _generate_single_image(page.page_number, page.image_prompt, request.art_style)
        for page in request.pages
    ]
    images = await asyncio.gather(*tasks)
    return ImageResponse(images=list(images))


async def _generate_single_image(
    page_number: int,
    image_prompt: str,
    art_style: str,
) -> PageImage:
    """Generate one image via Gemini. Returns a base64 data URL on success."""
    full_prompt = build_image_prompt(image_prompt, art_style)
    try:
        response = await _client.aio.models.generate_content(
            model=settings.image_model,
            contents=full_prompt,
            config=types.GenerateContentConfig(
                response_modalities=["IMAGE"],
            ),
        )
        for candidate in response.candidates:
            for part in candidate.content.parts:
                if part.inline_data is not None:
                    raw = part.inline_data.data
                    mime = part.inline_data.mime_type or "image/png"
                    # SDK may return bytes or a base64 string depending on version
                    b64 = (
                        base64.b64encode(raw).decode()
                        if isinstance(raw, bytes)
                        else raw
                    )
                    data_url = f"data:{mime};base64,{b64}"
                    return PageImage(page_number=page_number, image_url=data_url)

        raise ValueError("No image data found in Gemini response")

    except ClientError as exc:
        msg = "עברנו את מגבלת הבקשות." if exc.code == 429 else "שגיאה ביצירת התמונה. אנא נסה שוב."
        logger.warning("Gemini image ClientError page %d (%d): %s", page_number, exc.code, exc)
        return PageImage(page_number=page_number, image_url=None, error=msg)
    except Exception as exc:
        logger.warning("Gemini image failed for page %d: %s", page_number, exc)
        return PageImage(
            page_number=page_number,
            image_url=None,
            error="שגיאה ביצירת התמונה. אנא נסה שוב.",
        )
