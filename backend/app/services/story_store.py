from __future__ import annotations

import asyncio
import base64
import json
import logging
import re
import uuid as uuid_module
from datetime import datetime, timezone
from pathlib import Path

import httpx

from app.config import settings
from app.models.schemas import (
    HistoryListResponse,
    ImageResponse,
    PageImage,
    SavedStory,
    Story,
    StorySummary,
)

logger = logging.getLogger(__name__)

_ID_RE = re.compile(r"^[0-9a-f-]{36}$")  # UUID v4 format
_STORIES_DIR = Path(__file__).parent.parent.parent / "data" / "stories"
_INDEX_FILE = _STORIES_DIR / "index.json"
_STORAGE_BUCKET = "story-images"


# ── Local JSON file storage ────────────────────────────────────────────────────

def _ensure_dir() -> None:
    _STORIES_DIR.mkdir(parents=True, exist_ok=True)


def _read_index() -> list[dict]:
    if not _INDEX_FILE.exists():
        return []
    with _INDEX_FILE.open(encoding="utf-8") as f:
        return json.load(f)


def _write_index(entries: list[dict]) -> None:
    _ensure_dir()
    with _INDEX_FILE.open("w", encoding="utf-8") as f:
        json.dump(entries, f, ensure_ascii=False)


def _local_save(story_id: str, saved_at: str, summary: dict, story: Story, images: ImageResponse) -> None:
    _ensure_dir()

    # Write full story file
    story_file = _STORIES_DIR / f"{story_id}.json"
    with story_file.open("w", encoding="utf-8") as f:
        json.dump(
            {
                "id": story_id,
                "saved_at": saved_at,
                "story": story.model_dump(mode="json"),
                "images": images.model_dump(mode="json"),
            },
            f,
            ensure_ascii=False,
        )

    # Prepend to index
    entries = _read_index()
    entries.insert(0, summary)
    _write_index(entries)


def _local_list() -> list[StorySummary]:
    entries = sorted(_read_index(), key=lambda e: e.get("saved_at", ""), reverse=True)
    return [StorySummary(**e) for e in entries[:50]]


def _local_get(story_id: str) -> SavedStory | None:
    story_file = _STORIES_DIR / f"{story_id}.json"
    if not story_file.exists():
        return None
    with story_file.open(encoding="utf-8") as f:
        data = json.load(f)
    return SavedStory(
        id=data["id"],
        saved_at=data["saved_at"],
        story=data["story"],
        images=data["images"],
    )


def _local_delete(story_id: str) -> bool:
    story_file = _STORIES_DIR / f"{story_id}.json"
    if not story_file.exists():
        return False
    story_file.unlink()
    entries = [e for e in _read_index() if e.get("id") != story_id]
    _write_index(entries)
    return True


# ── Supabase helpers ───────────────────────────────────────────────────────────

def _headers(prefer: str | None = None) -> dict[str, str]:
    h = {
        "apikey": settings.supabase_service_key,
        "Authorization": f"Bearer {settings.supabase_service_key}",
        "Content-Type": "application/json",
    }
    if prefer:
        h["Prefer"] = prefer
    return h


def _url(path: str = "") -> str:
    return f"{settings.supabase_url}/rest/v1/stories{path}"


def _validate_id(story_id: str) -> bool:
    return bool(_ID_RE.match(story_id))


# ── Supabase Storage helpers ───────────────────────────────────────────────────

_HE_TO_LATIN: dict[str, str] = {
    "א": "a", "ב": "b", "ג": "g", "ד": "d", "ה": "h", "ו": "v",
    "ז": "z", "ח": "ch", "ט": "t", "י": "y", "כ": "k", "ך": "k",
    "ל": "l", "מ": "m", "ם": "m", "נ": "n", "ן": "n", "ס": "s",
    "ע": "a", "פ": "p", "ף": "f", "צ": "ts", "ץ": "ts", "ק": "k",
    "ר": "r", "ש": "sh", "ת": "t",
}


def _transliterate(text: str) -> str:
    """Transliterate Hebrew characters to ASCII-safe Latin equivalents."""
    result = []
    for ch in text:
        if ch in _HE_TO_LATIN:
            result.append(_HE_TO_LATIN[ch])
        elif ch == " ":
            result.append("_")
        elif ch.isascii() and (ch.isalnum() or ch in "_-"):
            result.append(ch)
    return "".join(result) or "story"


def _storage_folder(title: str, story_id: str) -> str:
    """Build the Storage folder name: transliterated title + first 8 chars of ID for uniqueness."""
    slug = _transliterate(title.strip())[:40]  # cap length
    return f"{slug}_{story_id[:8]}"


async def _upload_single_image(
    client: httpx.AsyncClient,
    folder: str,
    page_img: PageImage,
) -> PageImage:
    """Upload one base64 data URL to Storage and return PageImage with public URL.
    Retries up to 3 times on transient errors (5xx / connection failures).
    """
    if not page_img.image_url or not page_img.image_url.startswith("data:"):
        return page_img

    header, b64data = page_img.image_url.split(",", 1)
    mime = header.split(":")[1].split(";")[0]  # e.g. "image/png"
    ext = mime.split("/")[-1]                  # e.g. "png"
    image_bytes = base64.b64decode(b64data)

    path = f"{folder}/page_{page_img.page_number}.{ext}"
    upload_url = f"{settings.supabase_url}/storage/v1/object/{_STORAGE_BUCKET}/{path}"
    headers = {
        "apikey": settings.supabase_service_key,
        "Authorization": f"Bearer {settings.supabase_service_key}",
        "Content-Type": mime,
    }

    for attempt in range(1, 4):  # up to 3 attempts
        try:
            resp = await client.post(upload_url, headers=headers, content=image_bytes)
            if resp.is_success:
                public_url = f"{settings.supabase_url}/storage/v1/object/public/{_STORAGE_BUCKET}/{path}"
                return PageImage(
                    page_number=page_img.page_number,
                    image_url=public_url,
                    revised_prompt=page_img.revised_prompt,
                    error=page_img.error,
                )
            elif resp.status_code < 500:
                # 4xx = client error (e.g. InvalidKey) — no point retrying
                logger.error("Storage upload failed page %s: %s %s", page_img.page_number, resp.status_code, resp.text[:200])
                break
            else:
                # 5xx = transient server error — retry
                logger.warning("Storage upload attempt %s/3 failed page %s: %s", attempt, page_img.page_number, resp.status_code)
        except Exception as exc:
            logger.warning("Storage upload attempt %s/3 error page %s: %s", attempt, page_img.page_number, exc)

        if attempt < 3:
            await asyncio.sleep(2 ** (attempt - 1))  # 1s, then 2s

    return page_img  # fall back to original after all retries exhausted


async def _images_to_storage(
    client: httpx.AsyncClient, folder: str, images: ImageResponse
) -> ImageResponse:
    """Upload all base64 images to Storage in parallel, return new ImageResponse with URLs."""
    uploaded = await asyncio.gather(*[
        _upload_single_image(client, folder, page_img)
        for page_img in images.images
    ])
    return ImageResponse(images=list(uploaded))


async def _delete_storage_images(title: str, story_id: str, page_count: int) -> None:
    """Delete all images for a story from Supabase Storage."""
    folder = _storage_folder(title, story_id)
    paths = [
        f"{folder}/page_{p}.{ext}"
        for p in range(1, page_count + 1)
        for ext in ("png", "jpeg", "jpg", "webp")
    ]
    try:
        async with httpx.AsyncClient(timeout=15.0) as client:
            resp = await client.request(
                "DELETE",
                f"{settings.supabase_url}/storage/v1/object/{_STORAGE_BUCKET}",
                headers={
                    "apikey": settings.supabase_service_key,
                    "Authorization": f"Bearer {settings.supabase_service_key}",
                    "Content-Type": "application/json",
                },
                json={"prefixes": paths},
            )
            if not resp.is_success:
                logger.warning("Storage delete failed: %s %s", resp.status_code, resp.text[:200])
    except Exception as exc:
        logger.warning("Storage delete error: %s", exc)


# ── Public async API ──────────────────────────────────────────────────────────

async def save_story(story: Story, images: ImageResponse) -> tuple[str, str]:
    """Save locally (always) + sync to Supabase with Storage images (best-effort)."""
    story_id = str(uuid_module.uuid4())
    saved_at = datetime.now(timezone.utc).isoformat()
    cover_url: str | None = images.images[0].image_url if images.images else None

    local_summary = {
        "id": story_id,
        "saved_at": saved_at,
        "title": story.title,
        "hero_names": story.hero_names,
        "age_group": story.age_group.value,
        "page_count": len(story.pages),
        "cover_image_url": cover_url,  # base64 kept for local offline use
    }

    # 1. Save locally — always reliable
    _local_save(story_id, saved_at, local_summary, story, images)
    logger.info("Saved story locally %s: %s", story_id, story.title)

    # 2. Sync to Supabase — best effort
    try:
        async with httpx.AsyncClient(timeout=120.0) as client:
            # Upload images to Storage, get back URL-based ImageResponse
            folder = _storage_folder(story.title, story_id)
            url_images = await _images_to_storage(client, folder, images)
            storage_cover = url_images.images[0].image_url if url_images.images else None

            supabase_summary = {**local_summary, "cover_image_url": storage_cover}
            payload = {
                **supabase_summary,
                "story_data": story.model_dump(mode="json"),
                "images_data": url_images.model_dump(mode="json"),
            }
            resp = await client.post(
                _url(),
                headers=_headers(prefer="return=representation"),
                json=payload,
            )
            if not resp.is_success:
                logger.error("Supabase save failed %s: %s", resp.status_code, resp.text[:300])
            else:
                logger.info("Synced to Supabase %s", story_id)
    except Exception as exc:
        logger.warning("Supabase sync failed (story saved locally): %s", exc)

    return story_id, saved_at


async def list_stories() -> HistoryListResponse:
    """List stories — Supabase first, fall back to local."""
    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            resp = await client.get(
                _url(),
                headers=_headers(),
                params={
                    "select": "id,saved_at,title,hero_names,age_group,page_count,cover_image_url",
                    "order": "saved_at.desc",
                    "limit": "50",
                },
            )
            resp.raise_for_status()
        summaries = [
            StorySummary(
                id=row["id"],
                saved_at=row["saved_at"],
                title=row["title"],
                hero_names=row["hero_names"],
                age_group=row["age_group"],
                page_count=row["page_count"],
                cover_image_url=row.get("cover_image_url"),
            )
            for row in resp.json()
        ]
        return HistoryListResponse(stories=summaries)
    except Exception as exc:
        logger.warning("Supabase list failed, falling back to local: %s", exc)
        return HistoryListResponse(stories=_local_list())


async def get_story(story_id: str) -> SavedStory | None:
    """Get story — Supabase first, fall back to local."""
    if not _validate_id(story_id):
        return None

    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            resp = await client.get(
                _url(),
                headers=_headers(),
                params={
                    "select": "id,saved_at,story_data,images_data",
                    "id": f"eq.{story_id}",
                    "limit": "1",
                },
            )
            resp.raise_for_status()
        rows = resp.json()
        if rows:
            row = rows[0]
            return SavedStory(
                id=row["id"],
                saved_at=row["saved_at"],
                story=row["story_data"],
                images=row["images_data"],
            )
    except Exception as exc:
        logger.warning("Supabase get failed, falling back to local: %s", exc)

    return _local_get(story_id)


async def delete_story(story_id: str) -> bool:
    """Delete from local, Supabase DB, and Supabase Storage."""
    if not _validate_id(story_id):
        return False

    # Get title + page count before deleting locally (needed for Storage cleanup)
    local = _local_get(story_id)
    page_count = len(local.story.pages) if local else 10
    title = local.story.title if local else ""

    local_deleted = _local_delete(story_id)

    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            resp = await client.delete(
                _url(),
                headers=_headers(prefer="return=representation"),
                params={"id": f"eq.{story_id}"},
            )
            resp.raise_for_status()
    except Exception as exc:
        logger.warning("Supabase delete failed (deleted locally): %s", exc)

    await _delete_storage_images(title, story_id, page_count)

    return local_deleted
