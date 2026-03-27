// Re-export barrel — canonical types live in ../lib/types.
// Existing imports of '../types/story' continue to work unchanged.
export type {
  AgeGroup,
  HeroGender,
  StoryPage,
  Story,
  StoryRequest,
  StoryResponse,
  ImageRequest,
  PageImage,
  ImageResponse,
  ErrorDetail,
  ApiError,
  StorySummary,
  HistoryListResponse,
  SavedStory,
  SaveRequest,
} from '../lib/types';
