import { useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { StoryForm } from './components/StoryForm/StoryForm';
import { BookViewer } from './components/Book/BookViewer';
import { LoadingMagic } from './components/LoadingMagic/LoadingMagic';
import { StoryHistory } from './components/StoryHistory/StoryHistory';
import { ErrorBanner } from './components/UI/ErrorBanner';
import { useStoryGenerator } from './hooks/useStoryGenerator';
import { HE } from './i18n/he';
import './styles/globals.css';
import './styles/animations.css';

type AppView = 'form' | 'history';

export default function App() {
  const { status, story, images, error, generate, loadStory, reset } = useStoryGenerator();
  const [view, setView] = useState<AppView>('form');

  const isLoading = status === 'generating-story' || status === 'generating-images';
  const isDone = status === 'done';
  const showForm = (status === 'idle' || status === 'error') && view === 'form';
  const showHistory = view === 'history' && !isLoading && !isDone;

  function handleNewStory(): void {
    reset();
    setView('form');
  }

  return (
    <main className="app-root" dir="rtl">
      <AnimatePresence mode="wait">
        {showForm && (
          <StoryForm
            key="form"
            onSubmit={generate}
            disabled={isLoading}
            onShowHistory={() => setView('history')}
          />
        )}

        {isLoading && (
          <LoadingMagic key="loading" status={status} />
        )}

        {isDone && story !== null && (
          <BookViewer
            key="book"
            story={story.story}
            images={images}
            onNewStory={handleNewStory}
          />
        )}

        {showHistory && (
          <StoryHistory
            key="history"
            onOpen={(s, imgs) => { loadStory(s, imgs); setView('form'); }}
            onClose={() => setView('form')}
          />
        )}
      </AnimatePresence>

      {!showHistory && <ErrorBanner message={error} onRetry={reset} />}
    </main>
  );
}
