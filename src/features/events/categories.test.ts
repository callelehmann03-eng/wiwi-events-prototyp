import { describe, it, expect } from 'vitest';
import { CATEGORIES, CATEGORY_ORDER } from './categories';

describe('CATEGORIES', () => {
  it('has metadata for every category in CATEGORY_ORDER', () => {
    for (const category of CATEGORY_ORDER) {
      expect(CATEGORIES[category]).toBeDefined();
      expect(CATEGORIES[category].label).toBeTruthy();
      expect(CATEGORIES[category].icon).toBeTruthy();
    }
  });

  it('contains exactly the 5 categories from the spec', () => {
    expect(CATEGORY_ORDER).toEqual([
      'party',
      'sport',
      'lerngruppe',
      'ankuendigung',
      'sonstiges',
    ]);
  });
});
