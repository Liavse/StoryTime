import type {
  HistoryListResponse,
  ImageRequest,
  ImageResponse,
  SavedStory,
  SaveRequest,
  StoryRequest,
  StoryResponse,
  ApiError,
} from '../types/story';

const BASE_URL = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? 'http://localhost:8000';

async function post<TReq, TRes>(path: string, body: TReq): Promise<TRes> {
  const response = await fetch(`${BASE_URL}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => null) as
      | { detail?: { code?: string; message?: string } | string }
      | null;

    const detail = typeof errorData?.detail === 'object' ? errorData?.detail : null;
    const message = detail?.message ?? (typeof errorData?.detail === 'string' ? errorData.detail : null) ?? response.statusText;
    const err = new Error(message) as ApiError;
    err.status = response.status;
    err.code = detail?.code ?? 'unknown';
    throw err;
  }

  return response.json() as Promise<TRes>;
}

async function get<TRes>(path: string): Promise<TRes> {
  const response = await fetch(`${BASE_URL}${path}`, {
    method: 'GET',
    headers: { 'Content-Type': 'application/json' },
  });

  if (!response.ok) {
    const err = new Error(response.statusText) as ApiError;
    err.status = response.status;
    err.code = 'unknown';
    throw err;
  }

  return response.json() as Promise<TRes>;
}

async function del(path: string): Promise<void> {
  const response = await fetch(`${BASE_URL}${path}`, { method: 'DELETE' });
  if (!response.ok) {
    const err = new Error(response.statusText) as ApiError;
    err.status = response.status;
    err.code = 'unknown';
    throw err;
  }
}

export const apiClient = {
  generateStory: (req: StoryRequest): Promise<StoryResponse> =>
    post<StoryRequest, StoryResponse>('/api/generate-story', req),

  generateImages: (req: ImageRequest): Promise<ImageResponse> =>
    post<ImageRequest, ImageResponse>('/api/generate-images', req),

  saveStory: (req: SaveRequest): Promise<{ id: string; saved_at: string }> =>
    post<SaveRequest, { id: string; saved_at: string }>('/api/history', req),

  listHistory: (): Promise<HistoryListResponse> =>
    get<HistoryListResponse>('/api/history'),

  getStory: (id: string): Promise<SavedStory> =>
    get<SavedStory>(`/api/history/${id}`),

  deleteStory: (id: string): Promise<void> =>
    del(`/api/history/${id}`),
};
