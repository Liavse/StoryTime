// Canonical TypeScript types — mirror of backend/app/models/schemas.py
// Keep in sync with the Python Pydantic models.
// Import from here in all new code; src/types/story.ts re-exports for compatibility.

export type AgeGroup = 'פעוט' | 'ילד' | 'גדול';

export interface StoryPage {
  page_number: number;
  text: string;
  image_prompt: string;
}

export interface Story {
  title: string;
  age_group: AgeGroup;
  hero_names: string[];
  character_description: string;
  pages: StoryPage[];
}

export type HeroGender = 'male' | 'female' | 'auto';

export interface StoryRequest {
  hero_names: string[];
  hero_genders: HeroGender[];
  theme: string;
  child_age: number;
}

export interface StoryResponse {
  story: Story;
}

export interface ImageRequest {
  pages: StoryPage[];
  art_style?: string;
}

export interface PageImage {
  page_number: number;
  image_url: string | null;
  revised_prompt?: string | null;
  error?: string | null;
}

export interface ImageResponse {
  images: PageImage[];
}

export interface ErrorDetail {
  code: string;
  message: string;
  field?: string | null;
}

export interface ApiError extends Error {
  status: number;
  code: string;
}

// ── History Types ──────────────────────────────────────────────────────────────

export interface StorySummary {
  id: string;
  saved_at: string;
  title: string;
  hero_names: string[];
  age_group: AgeGroup;
  page_count: number;
  cover_image_url: string | null;
}

export interface HistoryListResponse {
  stories: StorySummary[];
}

export interface SavedStory {
  id: string;
  saved_at: string;
  story: Story;
  images: ImageResponse;
}

export interface SaveRequest {
  story: Story;
  images: ImageResponse;
}
