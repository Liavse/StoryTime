from fastapi import APIRouter, HTTPException
from app.models.schemas import (
    HistoryListResponse,
    SavedStory,
    SaveRequest,
)
from app.services import story_store

router = APIRouter()


@router.get("/history", response_model=HistoryListResponse)
async def list_history() -> HistoryListResponse:
    """Return summaries of all saved stories, newest first."""
    return await story_store.list_stories()


@router.get("/history/{story_id}", response_model=SavedStory)
async def get_history_item(story_id: str) -> SavedStory:
    """Return a full saved story including images."""
    saved = await story_store.get_story(story_id)
    if saved is None:
        raise HTTPException(status_code=404, detail="Story not found")
    return saved


@router.post("/history", status_code=201)
async def save_to_history(req: SaveRequest) -> dict[str, str]:
    """Save a completed story + images to local history."""
    story_id, saved_at = await story_store.save_story(req.story, req.images)
    return {"id": story_id, "saved_at": saved_at}


@router.delete("/history/{story_id}", status_code=200)
async def delete_history_item(story_id: str) -> dict[str, bool]:
    """Delete a saved story by ID."""
    deleted = await story_store.delete_story(story_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Story not found")
    return {"deleted": True}
