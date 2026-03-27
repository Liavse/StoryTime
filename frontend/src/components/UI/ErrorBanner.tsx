import { AnimatePresence, motion } from 'framer-motion';
import { HE } from '../../i18n/he';

interface ErrorBannerProps {
  message: string | null;
  onRetry?: () => void;
}

export function ErrorBanner({ message, onRetry }: ErrorBannerProps) {
  return (
    <AnimatePresence>
      {message !== null && (
        <motion.div
          className="error-banner"
          dir="rtl"
          role="alert"
          aria-live="assertive"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          transition={{ duration: 0.3 }}
        >
          <span className="error-message">{message}</span>
          {onRetry !== undefined && (
            <button onClick={onRetry} className="retry-btn" type="button">
              {HE.retryButton}
            </button>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
