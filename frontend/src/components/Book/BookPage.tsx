import { motion } from 'framer-motion';
import type { PageImage, StoryPage } from '../../types/story';
import { HE } from '../../i18n/he';

interface BookPageProps {
  page: StoryPage;
  image: PageImage | undefined;
  isVisible: boolean;
}

export function BookPage({ page, image, isVisible }: BookPageProps) {
  // image is undefined → still loading; null url → generation failed
  const imageUrl = image?.image_url ?? null;
  const imageLoaded = image !== undefined;

  return (
    <div className="book-page" dir="rtl">
      {/* Image area */}
      <div className="page-image-container">
        {!imageLoaded ? (
          <div className="image-skeleton" aria-label={HE.imageLoadingAlt} role="img" />
        ) : imageUrl !== null ? (
          <motion.img
            src={imageUrl}
            alt={HE.pageImageAlt(page.page_number)}
            className="page-image"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5 }}
            loading="lazy"
          />
        ) : (
          <div className="image-placeholder" role="img" aria-label={HE.imagePlaceholderAlt}>
            🎨
          </div>
        )}
      </div>

      {/* Text area */}
      <motion.p
        className="page-text"
        initial={{ opacity: 0, y: 16 }}
        animate={isVisible ? { opacity: 1, y: 0 } : { opacity: 0, y: 16 }}
        transition={{ delay: 0.35, duration: 0.4 }}
      >
        {page.text}
      </motion.p>
    </div>
  );
}
