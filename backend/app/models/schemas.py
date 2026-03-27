from __future__ import annotations
from enum import Enum
from typing import Annotated, Literal
from pydantic import BaseModel, Field, field_validator, model_validator

HeroGender = Literal["male", "female", "auto"]


# ── Enums ────────────────────────────────────────────────────────────────────

class AgeGroup(str, Enum):
    TODDLER = "פעוט"   # 2-4
    CHILD   = "ילד"    # 5-7
    OLDER   = "גדול"   # 8-10


# ── Domain Models ─────────────────────────────────────────────────────────────

class StoryPage(BaseModel):
    page_number: Annotated[int, Field(ge=1, le=10)]
    text: str                          # Hebrew story text for this page
    image_prompt: str                  # English prompt for DALL-E 3


class Story(BaseModel):
    title: str                         # Hebrew story title
    age_group: AgeGroup
    hero_names: list[str]
    character_description: str         # English visual description of all characters (for DALL-E consistency)
    pages: list[StoryPage]


# ── Request Models ────────────────────────────────────────────────────────────

class StoryRequest(BaseModel):
    hero_names: Annotated[list[str], Field(min_length=1, max_length=3)]
    hero_genders: list[HeroGender] = []   # parallel to hero_names; empty → all "auto"
    theme: Annotated[str, Field(min_length=2, max_length=120)]
    child_age: Annotated[int, Field(ge=2, le=10)]

    @field_validator("hero_names")
    @classmethod
    def strip_names(cls, v: list[str]) -> list[str]:
        # Empty string is allowed — it means "let the model invent a name"
        return [n.strip() for n in v]

    @model_validator(mode="after")
    def genders_match_names(self) -> StoryRequest:
        if self.hero_genders and len(self.hero_genders) != len(self.hero_names):
            raise ValueError("hero_genders must be the same length as hero_names")
        return self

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


# ── Response Models ───────────────────────────────────────────────────────────

class StoryResponse(BaseModel):
    story: Story


class PageImage(BaseModel):
    page_number: int
    image_url: str | None              # None if this page's generation failed
    revised_prompt: str | None = None  # DALL-E may revise the prompt
    error: str | None = None           # Set when image_url is None


class ImageResponse(BaseModel):
    images: list[PageImage]


# ── Error Models ──────────────────────────────────────────────────────────────

class ErrorDetail(BaseModel):
    code: str
    message: str
    field: str | None = None


class ErrorResponse(BaseModel):
    error: ErrorDetail


# ── History Models ─────────────────────────────────────────────────────────────

class SaveRequest(BaseModel):
    story: Story
    images: ImageResponse


class StorySummary(BaseModel):
    id: str
    saved_at: str                   # ISO-8601 UTC string
    title: str
    hero_names: list[str]
    age_group: AgeGroup
    page_count: int
    cover_image_url: str | None     # base64 data URL of page 1 for thumbnail


class HistoryListResponse(BaseModel):
    stories: list[StorySummary]


class SavedStory(BaseModel):
    id: str
    saved_at: str
    story: Story
    images: ImageResponse
