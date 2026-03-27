import { motion } from 'framer-motion';
import type { GeneratorStatus } from '../../hooks/useStoryGenerator';
import { HE } from '../../i18n/he';
import { StarParticles } from '../UI/StarParticles';

interface LoadingMagicProps {
  status: GeneratorStatus;
}

interface LoadingStep {
  status: GeneratorStatus;
  label: string;
}

const LOADING_STEPS: readonly LoadingStep[] = [
  { status: 'generating-story', label: HE.loadingStory },
  { status: 'generating-images', label: HE.loadingImages },
  { status: 'done', label: HE.loadingAlmost },
] as const;

export function LoadingMagic({ status }: LoadingMagicProps) {
  const currentIndex = LOADING_STEPS.findIndex(s => s.status === status);

  return (
    <motion.div
      className="loading-overlay"
      dir="rtl"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.4 }}
    >
      <StarParticles />

      {/* Animated wand */}
      <motion.div
        className="loading-wand"
        animate={{ rotate: [0, 15, -15, 0], scale: [1, 1.1, 1] }}
        transition={{ repeat: Infinity, duration: 2, ease: 'easeInOut' }}
        aria-hidden="true"
      >
        🪄
      </motion.div>

      {/* Progress steps */}
      <div className="loading-steps" role="status" aria-live="polite">
        {LOADING_STEPS.map((step, i) => (
          <motion.div
            key={step.status}
            className={`loading-step ${i <= currentIndex ? 'active' : 'pending'}`}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.25, duration: 0.4 }}
          >
            <span className="step-dot">{i < currentIndex ? '✓' : i === currentIndex ? '●' : '○'}</span>
            <span className="step-label">{step.label}</span>
          </motion.div>
        ))}
      </div>
    </motion.div>
  );
}
