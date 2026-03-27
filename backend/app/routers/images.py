from fastapi import APIRouter
from app.models.schemas import ImageRequest, ImageResponse
from app.services.image_service import generate_images

router = APIRouter()


@router.post("/generate-images", response_model=ImageResponse)
async def create_images(request: ImageRequest) -> ImageResponse:
    """Generate Gemini images for all story pages in parallel."""
    return await generate_images(request)
