from fastapi import APIRouter
from app.models.schemas import StoryRequest, StoryResponse
from app.services.story_service import generate_story

router = APIRouter()


@router.post("/generate-story", response_model=StoryResponse)
async def create_story(request: StoryRequest) -> StoryResponse:
    """Generate a Hebrew children's story using Gemini."""
    story = await generate_story(request)
    return StoryResponse(story=story)
