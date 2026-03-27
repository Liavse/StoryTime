import { useState } from 'react';
import { motion } from 'framer-motion';
import type { HeroGender, StoryRequest } from '../../types/story';
import { HE } from '../../i18n/he';
import { MAX_HERO_NAMES, MIN_CHILD_AGE, MAX_CHILD_AGE, STORY_THEME_SUGGESTIONS, buildStoryPrompt } from '../../lib/prompts';
import { getAgeGroupLabel } from '../../lib/age-groups';
import { MagicButton } from '../UI/MagicButton';
import { StarParticles } from '../UI/StarParticles';
import './StoryForm.css';

interface StoryFormProps {
  onSubmit: (req: StoryRequest) => void;
  disabled?: boolean;
  onShowHistory?: () => void;
}

const GENDER_OPTIONS: { value: HeroGender; label: string }[] = [
  { value: 'male',   label: HE.heroGenderMale },
  { value: 'female', label: HE.heroGenderFemale },
  { value: 'auto',   label: HE.heroGenderAuto },
];

export function StoryForm({ onSubmit, disabled = false, onShowHistory }: StoryFormProps) {
  const [heroNames, setHeroNames] = useState<string[]>(['']);
  const [heroGenders, setHeroGenders] = useState<HeroGender[]>(['auto']);
  const [heroAutoNames, setHeroAutoNames] = useState<boolean[]>([false]);
  const [theme, setTheme] = useState('');
  const [childAge, setChildAge] = useState(6);

  function addHero(): void {
    if (heroNames.length < MAX_HERO_NAMES) {
      setHeroNames(prev => [...prev, '']);
      setHeroGenders(prev => [...prev, 'auto']);
      setHeroAutoNames(prev => [...prev, false]);
    }
  }

  function updateHero(index: number, value: string): void {
    setHeroNames(prev => prev.map((n, i) => (i === index ? value : n)));
  }

  function updateGender(index: number, gender: HeroGender): void {
    setHeroGenders(prev => prev.map((g, i) => (i === index ? gender : g)));
  }

  function toggleAutoName(index: number): void {
    setHeroAutoNames(prev => prev.map((a, i) => (i === index ? !a : a)));
    // Clear the typed name when switching to auto
    if (!heroAutoNames[index]) {
      setHeroNames(prev => prev.map((n, i) => (i === index ? '' : n)));
    }
  }

  function removeHero(index: number): void {
    if (heroNames.length > 1) {
      setHeroNames(prev => prev.filter((_, i) => i !== index));
      setHeroGenders(prev => prev.filter((_, i) => i !== index));
      setHeroAutoNames(prev => prev.filter((_, i) => i !== index));
    }
  }

  function canSubmit(): boolean {
    const hasHero = heroNames.some((n, i) => heroAutoNames[i] || n.trim().length > 0);
    return hasHero && theme.trim().length > 0;
  }

  function handleSubmit(e: React.FormEvent): void {
    e.preventDefault();
    if (!canSubmit()) return;
    onSubmit(buildStoryPrompt(heroNames, heroGenders, theme, childAge));
  }

  const ageLabel = getAgeGroupLabel(childAge);

  return (
    <div className="story-form-container" dir="rtl">
      <StarParticles />

      <motion.div
        className="story-form-card"
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: 'easeOut' }}
      >
        <div className="form-top-bar">
          <h1 className="story-form-title">{HE.formTitle}</h1>
          {onShowHistory !== undefined && (
            <button type="button" className="history-btn" onClick={onShowHistory}>
              {HE.myStoriesButton}
            </button>
          )}
        </div>

        <form onSubmit={handleSubmit} noValidate>
          {/* Hero names + gender */}
          <div className="form-field">
            <label className="field-label">{HE.heroNamesLabel}</label>
            {heroNames.map((name, i) => (
              <motion.div
                key={i}
                className="hero-block"
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.08 }}
              >
                <div className="hero-input-row">
                  <input
                    type="text"
                    value={name}
                    placeholder={heroAutoNames[i] ? HE.heroAutoNamePlaceholder : HE.heroNamePlaceholder(i + 1)}
                    onChange={e => updateHero(i, e.target.value)}
                    className={`magic-input${heroAutoNames[i] ? ' auto-name' : ''}`}
                    maxLength={30}
                    autoComplete="off"
                    disabled={heroAutoNames[i]}
                  />
                  {heroNames.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeHero(i)}
                      className="remove-hero-btn"
                      aria-label={HE.removeHero}
                    >
                      ✕
                    </button>
                  )}
                </div>
                <div className="hero-meta-row">
                <div className="gender-toggle" role="group" aria-label="מגדר">
                  {GENDER_OPTIONS.map(({ value, label }) => (
                    <button
                      key={value}
                      type="button"
                      className={`gender-btn${heroGenders[i] === value ? ' active' : ''}`}
                      onClick={() => updateGender(i, value)}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                  <button
                    type="button"
                    className={`auto-name-btn${heroAutoNames[i] ? ' active' : ''}`}
                    onClick={() => toggleAutoName(i)}
                  >
                    {heroAutoNames[i] ? HE.heroAutoNameOff : HE.heroAutoNameOn}
                  </button>
                </div>
              </motion.div>
            ))}
            {heroNames.length < MAX_HERO_NAMES && (
              <button type="button" onClick={addHero} className="add-hero-btn">
                {HE.addHero}
              </button>
            )}
          </div>

          {/* Theme */}
          <div className="form-field">
            <label className="field-label">{HE.themeLabel}</label>
            <input
              type="text"
              value={theme}
              placeholder={HE.themePlaceholder}
              onChange={e => setTheme(e.target.value)}
              className="magic-input"
              maxLength={120}
              required
            />
            <div className="theme-chips">
              {STORY_THEME_SUGGESTIONS.map(suggestion => (
                <motion.button
                  key={suggestion}
                  type="button"
                  className={`theme-chip ${theme === suggestion ? 'active' : ''}`}
                  onClick={() => setTheme(prev => (prev === suggestion ? '' : suggestion))}
                  whileHover={{ scale: 1.07 }}
                  whileTap={{ scale: 0.95 }}
                  transition={{ type: 'spring', stiffness: 400, damping: 17 }}
                >
                  {suggestion}
                </motion.button>
              ))}
            </div>
          </div>

          {/* Age slider */}
          <div className="form-field">
            <label className="field-label">
              {HE.childAgeLabel}: <strong>{childAge}</strong>{' '}
              <span className="age-group-badge">{ageLabel}</span>
            </label>
            <input
              type="range"
              min={MIN_CHILD_AGE}
              max={MAX_CHILD_AGE}
              value={childAge}
              onChange={e => setChildAge(Number(e.target.value))}
              className="age-slider"
              aria-label={HE.childAgeLabel}
            />
            <div className="age-range-labels">
              <span>{MIN_CHILD_AGE}</span>
              <span>{MAX_CHILD_AGE}</span>
            </div>
          </div>

          <MagicButton type="submit" disabled={disabled || !canSubmit()}>
            {HE.generateButton}
          </MagicButton>
        </form>
      </motion.div>
    </div>
  );
}
