// Frontend-side prompt configuration constants.
// Actual prompt strings live in backend/app/prompts/.
// This file holds UI hints, defaults, and utility functions referenced on the client.

import type { HeroGender, ImageRequest, StoryPage, StoryRequest, StoryResponse } from './types';

export const DEFAULT_ART_STYLE =
  "watercolor children's book illustration, soft pastel colors";

export const STORY_THEME_SUGGESTIONS = [
  'הרפתקה',
  'אהבה',
  'חברות',
  'קסם',
  'ספורט',
] as const;

export type StoryThemeSuggestion = (typeof STORY_THEME_SUGGESTIONS)[number];

export const MAX_HERO_NAMES = 3;
export const MIN_CHILD_AGE = 2;
export const MAX_CHILD_AGE = 10;
export const MAX_PAGES = 10;
export const MAX_THEME_LENGTH = 120;

// ---------------------------------------------------------------------------
// Request builders
// Token targets: story input <80 tokens, image prompt <60 tokens
// ---------------------------------------------------------------------------

/** Build a compact StoryRequest from raw form values. */
export function buildStoryPrompt(
  heroNames: string[],
  heroGenders: HeroGender[],
  theme: string,
  childAge: number,
): StoryRequest {
  // Keep empty strings — they mean "model invents the name". Only slice to max.
  const trimmedNames = heroNames.map(n => n.trim()).slice(0, MAX_HERO_NAMES);
  return {
    hero_names: trimmedNames,
    hero_genders: heroGenders.slice(0, trimmedNames.length),
    theme: theme.trim().slice(0, MAX_THEME_LENGTH),
    child_age: Math.min(MAX_CHILD_AGE, Math.max(MIN_CHILD_AGE, childAge)),
  };
}

/** Combine a page's image_prompt with an art style. (<60 tokens) */
export function buildImagePrompt(imagePrompt: string, artStyle?: string): string {
  const style = artStyle ?? DEFAULT_ART_STYLE;
  return `${imagePrompt}, ${style}, no text, child-safe`;
}

/** Build an ImageRequest from the story's pages. */
export function buildImageRequest(pages: StoryPage[], artStyle?: string): ImageRequest {
  return { pages, art_style: artStyle ?? DEFAULT_ART_STYLE };
}

/** Extract the ordered pages array from a StoryResponse. */
export function extractPages(response: StoryResponse): StoryPage[] {
  return response.story.pages;
}
