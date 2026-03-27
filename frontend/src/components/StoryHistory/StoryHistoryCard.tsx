import { motion } from 'framer-motion';
import type { StorySummary } from '../../types/story';
import { HE } from '../../i18n/he';

interface StoryHistoryCardProps {
  summary: StorySummary;
  onOpen: (id: string) => void;
  onDelete: (id: string) => void;
}

export function StoryHistoryCard({ summary, onOpen, onDelete }: StoryHistoryCardProps) {
  const dateStr = new Date(summary.saved_at).toLocaleDateString('he-IL', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  function handleDelete(e: React.MouseEvent): void {
    e.stopPropagation();
    if (window.confirm(summary.title + ' — למחוק?')) {
      onDelete(summary.id);
    }
  }

  return (
    <motion.div
      className="history-card"
      whileHover={{ scale: 1.03 }}
      whileTap={{ scale: 0.98 }}
      transition={{ type: 'spring', stiffness: 400, damping: 20 }}
      onClick={() => onOpen(summary.id)}
      dir="rtl"
    >
      <div className="card-thumbnail">
        {summary.cover_image_url !== null ? (
          <img src={summary.cover_image_url} alt={summary.title} />
        ) : (
          '📖'
        )}
      </div>

      <div className="card-body">
        <div className="card-title">{summary.title}</div>
        <div className="card-meta">{HE.historyHeroes(summary.hero_names)}</div>
        <div className="card-meta">
          {HE.historyPageCount(summary.page_count)} · {HE.historySavedAt(dateStr)}
        </div>
      </div>

      <div className="card-footer">
        <button
          type="button"
          className="card-delete-btn"
          onClick={handleDelete}
          aria-label={HE.historyDeleteStory}
        >
          🗑
        </button>
        <button
          type="button"
          className="card-open-btn"
          onClick={(e) => { e.stopPropagation(); onOpen(summary.id); }}
          aria-label={HE.historyOpenStory}
        >
          {HE.historyOpenStory}
        </button>
      </div>
    </motion.div>
  );
}
