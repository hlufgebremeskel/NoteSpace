import { describe, it, expect } from 'vitest';
import {
  DEFAULT_PREFERENCES,
  sanitizeStoredNotes,
  sanitizeStoredCategories,
  sanitizeStoredPreferences,
} from './storageHelpers';

describe('storageHelpers', () => {
  it('sanitizes stored notes and rejects non-array payloads', () => {
    expect(sanitizeStoredNotes(null)).toBeNull();
    expect(sanitizeStoredNotes({ id: 'n1' })).toBeNull();
    expect(sanitizeStoredNotes('invalid')).toBeNull();
    expect(sanitizeStoredNotes([])).toEqual([]);

    const cleaned = sanitizeStoredNotes([
      null,
      { title: 'Missing ID' },
      {
        id: 'n1',
        title: 'Valid Note',
        content: 'Hello',
        categoryId: 'cat-1',
        createdAt: '2026-11-01T10:00:00.000Z',
        updatedAt: 'invalid-date',
        isFavorite: 1,
      },
    ]);

    expect(cleaned).toHaveLength(1);
    expect(cleaned[0].id).toBe('n1');
    expect(cleaned[0].title).toBe('Valid Note');
    expect(cleaned[0].content).toBe('Hello');
    expect(cleaned[0].categoryId).toBe('cat-1');
    expect(cleaned[0].createdAt).toBe('2026-11-01T10:00:00.000Z');
    expect(Number.isNaN(new Date(cleaned[0].updatedAt).getTime())).toBe(false);
    expect(cleaned[0].isFavorite).toBe(true);
    expect(cleaned[0].isArchived).toBe(false);
  });

  it('sanitizes stored categories and rejects invalid shapes', () => {
    expect(sanitizeStoredCategories(null)).toBeNull();
    expect(sanitizeStoredCategories('oops')).toBeNull();
    expect(sanitizeStoredCategories([])).toEqual([]);

    const cleaned = sanitizeStoredCategories([
      { id: '', name: 'Blank ID' },
      { id: 'c1', name: '   ' },
      { id: 'c2', name: '  Research  ', color: '' },
    ]);

    expect(cleaned).toHaveLength(1);
    expect(cleaned[0].id).toBe('c2');
    expect(cleaned[0].name).toBe('Research');
    expect(cleaned[0].color).toBeTruthy();
  });

  it('sanitizes stored preferences with theme and sortBy fallbacks', () => {
    expect(sanitizeStoredPreferences(null)).toBeNull();
    expect(sanitizeStoredPreferences([])).toBeNull();
    expect(sanitizeStoredPreferences({ theme: 'dark', sortBy: 'title-asc' })).toEqual({
      theme: 'dark',
      sortBy: 'title-asc',
    });
    expect(sanitizeStoredPreferences({ theme: 'dark' })).toEqual({
      theme: 'dark',
      sortBy: 'updated-desc',
    });
    expect(sanitizeStoredPreferences({ theme: 'sepia', sortBy: 'invalid' })).toEqual(
      DEFAULT_PREFERENCES
    );
  });
});
