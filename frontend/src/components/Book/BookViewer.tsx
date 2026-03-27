import { useState } from 'react';
import { motion } from 'framer-motion';
import type { ImageResponse, Story } from '../../types/story';
import { BookPage } from './BookPage';
import { PageTurnAnimation } from './PageTurnAnimation';
import type { PageDirection } from './PageTurnAnimation';
import { usePageFlip } from '../../hooks/usePageFlip';
import { HE } from '../../i18n/he';
import './Book.css';

interface BookViewerProps {
  story: Story;
  images: ImageResponse | null;
  onNewStory?: () => void;
}

export function BookViewer({ story, images, onNewStory }: BookViewerProps) {
  const { currentPage, totalPages, canGoNext, canGoPrev, goNext, goPrev, goToPage } =
    usePageFlip(story.pages.length);

  const [direction, setDirection] = useState<PageDirection>('forward');

  function handleNext(): void {
    setDirection('forward');
    goNext();
  }

  function handlePrev(): void {
    setDirection('back');
    goPrev();
  }

  const page = story.pages[currentPage];
  const image = images?.images.find(img => img.page_number === page.page_number);

  return (
    <div className="book-viewer" dir="rtl">
      {/* Title */}
      <motion.h1
        className="book-title"
        initial={{ opacity: 0, y: -24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 260, damping: 20 }}
      >
        {story.title}
      </motion.h1>

      {/* Book page with 3D flip */}
      <PageTurnAnimation pageKey={currentPage} direction={direction}>
        <BookPage page={page} image={image} isVisible />
      </PageTurnAnimation>

      {/* Navigation arrows */}
      <div className="book-nav">
        {/* RTL: "next" (→) is on the left, "prev" (←) is on the right */}
        <button
          className="nav-btn"
          onClick={handlePrev}
          disabled={!canGoPrev}
          aria-label={HE.previousPage}
          type="button"
        >
          ›
        </button>

        <span className="page-indicator">
          {HE.pageOf(currentPage + 1, totalPages)}
        </span>

        <button
          className="nav-btn"
          onClick={handleNext}
          disabled={!canGoNext}
          aria-label={HE.nextPage}
          type="button"
        >
          ‹
        </button>
      </div>

      {/* New story button */}
      {onNewStory !== undefined && (
        <motion.button
          className="new-story-btn"
          onClick={onNewStory}
          type="button"
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.97 }}
          transition={{ type: 'spring', stiffness: 400, damping: 17 }}
        >
          {HE.startNewStory} ✨
        </motion.button>
      )}

      {/* Dot indicators */}
      <div className="page-dots" role="tablist" aria-label={HE.pageDotsLabel}>
        {story.pages.map((_, i) => (
          <motion.button
            key={i}
            type="button"
            role="tab"
            aria-selected={i === currentPage}
            aria-label={HE.pageTabLabel(i + 1)}
            className={`dot ${i === currentPage ? 'active' : ''}`}
            animate={i === currentPage ? { scale: 1.4 } : { scale: 1 }}
            transition={{ type: 'spring', stiffness: 400, damping: 17 }}
            onClick={() => {
              setDirection(i > currentPage ? 'forward' : 'back');
              goToPage(i);
            }}
          />
        ))}
      </div>
    </div>
  );
}
