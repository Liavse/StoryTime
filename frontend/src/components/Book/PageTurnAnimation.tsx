import type { ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';

export type PageDirection = 'forward' | 'back';

interface PageTurnAnimationProps {
  pageKey: number;
  direction: PageDirection;
  children: ReactNode;
}

// Respect prefers-reduced-motion: use simple fade instead of 3D flip.
const prefersReducedMotion =
  typeof window !== 'undefined'
    ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
    : false;

const flipVariants = {
  enter: (dir: PageDirection) => ({
    rotateY: dir === 'forward' ? 90 : -90,
    opacity: 0,
  }),
  center: {
    rotateY: 0,
    opacity: 1,
  },
  exit: (dir: PageDirection) => ({
    rotateY: dir === 'forward' ? -90 : 90,
    opacity: 0,
  }),
};

const fadeVariants = {
  enter: { opacity: 0 },
  center: { opacity: 1 },
  exit: { opacity: 0 },
};

export function PageTurnAnimation({ pageKey, direction, children }: PageTurnAnimationProps) {
  const variants = prefersReducedMotion ? fadeVariants : flipVariants;

  return (
    <div style={{ perspective: prefersReducedMotion ? undefined : 1200 }}>
      <AnimatePresence mode="wait" custom={direction}>
        <motion.div
          key={pageKey}
          custom={direction}
          variants={variants}
          initial="enter"
          animate="center"
          exit="exit"
          transition={{ duration: 0.6, ease: 'easeInOut' }}
          style={{ transformStyle: prefersReducedMotion ? undefined : 'preserve-3d' }}
        >
          {children}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
