import type { EventCategory } from '../../types/database';

export interface CategoryMeta {
  label: string;
  icon: string;
}

export const CATEGORIES: Record<EventCategory, CategoryMeta> = {
  party: { label: 'Party / Sozial', icon: '🎉' },
  sport: { label: 'Sport & Bewegung', icon: '⚽' },
  lerngruppe: { label: 'Lerngruppe', icon: '📚' },
  ankuendigung: { label: 'Ankündigung', icon: '📢' },
  sonstiges: { label: 'Sonstiges', icon: '💬' },
};

export const CATEGORY_ORDER: EventCategory[] = [
  'party',
  'sport',
  'lerngruppe',
  'ankuendigung',
  'sonstiges',
];
