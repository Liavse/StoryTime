import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { apiClient } from '../../api/client';
import type { ImageResponse, Story, StorySummary } from '../../types/story';
import { HE } from '../../i18n/he';
import { StoryHistoryCard } from './StoryHistoryCard';
import { StarParticles } from '../UI/StarParticles';
import './StoryHistory.css';

interface StoryHistoryProps {
  onOpen: (story: Story, images: ImageResponse) => void;
  onClose: () => void;
}

export function StoryHistory({ onOpen, onClose }: StoryHistoryProps) {
  const [stories, setStories] = useState<StorySummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    apiClient
      .listHistory()
      .then((res) => { setStories(res.stories); setLoading(false); })
      .catch(() => { setError(true); setLoading(false); });
  }, []);

  async function handleOpen(id: string): Promise<void> {
    try {
      const saved = await apiClient.getStory(id);
      onOpen(saved.story, saved.images);
    } catch {
      setError(true);
    }
  }

  async function handleDelete(id: string): Promise<void> {
    try {
      await apiClient.deleteStory(id);
      setStories((prev) => prev.filter((s) => s.id !== id));
    } catch {
      setError(true);
    }
  }

  return (
    <motion.div
      className="history-container"
      dir="rtl"
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 30 }}
      transition={{ duration: 0.4 }}
    >
      <StarParticles />

      <div className="history-header">
        <h1 className="history-title">{HE.historyTitle}</h1>
        <button type="button" className="history-back-btn" onClick={onClose}>
          {HE.historyBack}
        </button>
      </div>

      {loading && <p className="history-loading">{HE.historyLoading}</p>}

      {error && !loading && <p className="history-empty">{HE.historyError}</p>}

      {!loading && !error && stories.length === 0 && (
        <p className="history-empty">{HE.historyEmpty}</p>
      )}

      {!loading && !error && stories.length > 0 && (
        <div className="history-grid">
          {stories.map((s) => (
            <StoryHistoryCard
              key={s.id}
              summary={s}
              onOpen={(id) => { void handleOpen(id); }}
              onDelete={(id) => { void handleDelete(id); }}
            />
          ))}
        </div>
      )}
    </motion.div>
  );
}
