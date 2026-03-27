// Age group logic lives ONLY here.
// Do not duplicate this mapping in components or hooks.

import type { AgeGroup } from './types';

export interface AgeGroupConfig {
  label: AgeGroup;
  minAge: number;
  maxAge: number;
  minPages: number;
  maxPages: number;
  description: string;
}

export const AGE_GROUPS: readonly AgeGroupConfig[] = [
  {
    label: 'פעוט',
    minAge: 2,
    maxAge: 4,
    minPages: 3,
    maxPages: 5,
    description: 'משפטים פשוטים, חזרות וצלילים',
  },
  {
    label: 'ילד',
    minAge: 5,
    maxAge: 7,
    minPages: 5,
    maxPages: 8,
    description: 'הרפתקה קלה עם סיום שמח',
  },
  {
    label: 'גדול',
    minAge: 8,
    maxAge: 10,
    minPages: 7,
    maxPages: 10,
    description: 'עלילה עשירה עם אתגר ורגש',
  },
] as const;

export function getAgeGroup(age: number): AgeGroupConfig {
  const group = AGE_GROUPS.find(g => age >= g.minAge && age <= g.maxAge);
  return group ?? AGE_GROUPS[1];
}

export function getAgeGroupLabel(age: number): AgeGroup {
  return getAgeGroup(age).label;
}
