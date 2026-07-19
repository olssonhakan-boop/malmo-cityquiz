jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {
    getItem: jest.fn(),
    setItem: jest.fn(),
    removeItem: jest.fn(),
    multiGet: jest.fn(),
  },
}));

import {getDistance, UNLOCK_RADIUS, NEARBY_RADIUS} from '../src/utils/geo';
import {t, categoryLabel, LANGUAGES} from '../src/utils/i18n';
import {
  makeProgressId,
  isLocationComplete,
  locationProgress,
} from '../src/hooks/useLocations';
import {parseCategories} from '../src/hooks/useCategories';

describe('geo', () => {
  test('exports sensible radius constants', () => {
    expect(UNLOCK_RADIUS).toBe(30);
    expect(NEARBY_RADIUS).toBe(100);
  });

  test('returns 0 for identical coordinates', () => {
    expect(getDistance(55.605, 13.0038, 55.605, 13.0038)).toBe(0);
  });

  test('handles one degree of latitude', () => {
    const d = getDistance(55.605, 13.0038, 56.605, 13.0038);
    expect(d).toBeGreaterThan(110000);
    expect(d).toBeLessThan(112000);
  });

  test('scales longitude by latitude', () => {
    const d = getDistance(55.605, 13.0038, 55.605, 14.0038);
    expect(d).toBeGreaterThan(62000);
    expect(d).toBeLessThan(64000);
  });
});

describe('i18n', () => {
  test('lists three supported languages', () => {
    expect(LANGUAGES.map(l => l.code)).toEqual(['sv', 'en', 'de']);
  });

  test('falls back to Swedish when a key is missing', () => {
    expect(t('de', 'freeQuestions')).toBe('Malmö-Fragen');
    expect(t('xx', 'score')).toBe('Poäng');
  });

  test('categoryLabel returns localized labels and falls back to key', () => {
    expect(categoryLabel('en', 'historia')).toBe('History');
    expect(categoryLabel('sv', 'arkitektur')).toBe('Arkitektur');
    expect(categoryLabel('sv', 'unknown')).toBe('unknown');
  });
});

describe('useLocations progress helpers', () => {
  const location = {
    id: 'l1',
    questions: [{id: 'q1'}, {id: 'q2'}, {id: 'q3'}],
  };

  test('makeProgressId builds stable composite ids', () => {
    expect(makeProgressId('l1', 'q1')).toBe('l1:q1');
  });

  test('locationProgress counts completed questions', () => {
    const completed = new Set(['l1:q1', 'l1:q3']);
    expect(locationProgress(location, completed)).toEqual({done: 2, total: 3});
  });

  test('isLocationComplete is true only when all questions are answered', () => {
    expect(isLocationComplete(location, new Set(['l1:q1']))).toBe(false);
    expect(
      isLocationComplete(location, new Set(['l1:q1', 'l1:q2', 'l1:q3'])),
    ).toBe(true);
  });
});

describe('useCategories parsing', () => {
  test('parseCategories converts hex codepoints to icon strings', () => {
    const raw = {
      historia: {codepoint: 'e0f0', color: '#C62828'},
      kuriosa: {codepoint: 'e4f3', color: '#1565C0'},
    };
    const parsed = parseCategories(raw);
    expect(parsed.historia.icon).toBe(String.fromCodePoint(0xe0f0));
    expect(parsed.historia.color).toBe('#C62828');
    expect(parsed.kuriosa.icon).toBe(String.fromCodePoint(0xe4f3));
  });
});
