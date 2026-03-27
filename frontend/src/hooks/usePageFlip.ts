import { useState } from 'react';

export interface UsePageFlipResult {
  currentPage: number;
  totalPages: number;
  canGoNext: boolean;
  canGoPrev: boolean;
  goNext: () => void;
  goPrev: () => void;
  goToPage: (page: number) => void;
}

export function usePageFlip(totalPages: number): UsePageFlipResult {
  const [currentPage, setCurrentPage] = useState(0);

  const canGoNext = currentPage < totalPages - 1;
  const canGoPrev = currentPage > 0;

  function goNext(): void {
    if (canGoNext) setCurrentPage(p => p + 1);
  }

  function goPrev(): void {
    if (canGoPrev) setCurrentPage(p => p - 1);
  }

  function goToPage(page: number): void {
    if (page >= 0 && page < totalPages) setCurrentPage(page);
  }

  return { currentPage, totalPages, canGoNext, canGoPrev, goNext, goPrev, goToPage };
}
