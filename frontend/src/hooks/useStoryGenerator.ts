import { useState } from 'react';
import { apiClient } from '../api/client';
import type { ImageResponse, Story, StoryRequest, StoryResponse } from '../types/story';

export type GeneratorStatus =
  | 'idle'
  | 'generating-story'
  | 'generating-images'
  | 'done'
  | 'error';

export interface UseStoryGeneratorResult {
  status: GeneratorStatus;
  story: StoryResponse | null;
  images: ImageResponse | null;
  error: string | null;
  generate: (req: StoryRequest) => Promise<void>;
  loadStory: (story: Story, images: ImageResponse) => void;
  reset: () => void;
}

export function useStoryGenerator(): UseStoryGeneratorResult {
  const [status, setStatus] = useState<GeneratorStatus>('idle');
  const [story, setStory] = useState<StoryResponse | null>(null);
  const [images, setImages] = useState<ImageResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function generate(req: StoryRequest): Promise<void> {
    setStatus('generating-story');
    setError(null);
    setStory(null);
    setImages(null);

    try {
      const storyRes = await apiClient.generateStory(req);
      setStory(storyRes);

      setStatus('generating-images');
      const imageRes = await apiClient.generateImages({ pages: storyRes.story.pages });
      setImages(imageRes);

      setStatus('done');

      // Fire-and-forget — save failure does not block the user
      void apiClient
        .saveStory({ story: storyRes.story, images: imageRes })
        .catch((err: unknown) => console.warn('Could not save story to history:', err));
    } catch (err) {
      const message = err instanceof Error ? err.message : 'שגיאה לא ידועה';
      setError(message);
      setStatus('error');
    }
  }

  function loadStory(storyData: Story, imagesData: ImageResponse): void {
    setStory({ story: storyData });
    setImages(imagesData);
    setError(null);
    setStatus('done');
  }

  function reset(): void {
    setStatus('idle');
    setStory(null);
    setImages(null);
    setError(null);
  }

  return { status, story, images, error, generate, loadStory, reset };
}
