import { CATEGORY_COLORS } from './categoryHelpers';
import { DEFAULT_SORT_BY, normalizeSortBy } from './noteHelpers';

export const STORAGE_KEYS = {
  NOTES: 'notespace-notes',
  CATEGORIES: 'notespace-categories',
  PREFERENCES: 'notespace-preferences',
};

export const DEFAULT_PREFERENCES = {
  theme: 'light',
  sortBy: DEFAULT_SORT_BY,
};

/**
 * Validates and sanitizes parsed notes data loaded from localStorage.
 * Returns null if the top-level value is not an array so callers can fall back.
 * An empty array [] is valid (e.g., user deleted all notes).
 */
export function sanitizeStoredNotes(rawValue) {
  if (!Array.isArray(rawValue)) {
    return null;
  }

  const fallbackTimestamp = new Date().toISOString();

  return rawValue
    .filter((item) => item && typeof item === 'object' && typeof item.id === 'string' && item.id.trim())
    .map((note) => ({
      id: note.id,
      title: typeof note.title === 'string' ? note.title : 'Untitled Note',
      content: typeof note.content === 'string' ? note.content : '',
      categoryId: typeof note.categoryId === 'string' && note.categoryId.trim() ? note.categoryId : null,
      createdAt:
        typeof note.createdAt === 'string' && !Number.isNaN(new Date(note.createdAt).getTime())
          ? note.createdAt
          : fallbackTimestamp,
      updatedAt:
        typeof note.updatedAt === 'string' && !Number.isNaN(new Date(note.updatedAt).getTime())
          ? note.updatedAt
          : fallbackTimestamp,
      isFavorite: Boolean(note.isFavorite),
      isArchived: Boolean(note.isArchived),
    }));
}

/**
 * Validates and sanitizes parsed categories data loaded from localStorage.
 * Returns null if the top-level value is not an array so callers can fall back.
 * An empty array [] is valid (e.g., user deleted all categories).
 */
export function sanitizeStoredCategories(rawValue) {
  if (!Array.isArray(rawValue)) {
    return null;
  }

  const fallbackTimestamp = new Date().toISOString();

  return rawValue
    .filter(
      (item) =>
        item &&
        typeof item === 'object' &&
        typeof item.id === 'string' &&
        item.id.trim() &&
        typeof item.name === 'string' &&
        item.name.trim()
    )
    .map((category) => ({
      id: category.id,
      name: category.name.trim(),
      color:
        typeof category.color === 'string' && category.color.trim()
          ? category.color.trim()
          : CATEGORY_COLORS[0].value,
      createdAt:
        typeof category.createdAt === 'string' && !Number.isNaN(new Date(category.createdAt).getTime())
          ? category.createdAt
          : fallbackTimestamp,
    }));
}

/**
 * Validates and sanitizes parsed user preferences loaded from localStorage.
 * Returns null if the top-level value is not a plain object.
 */
export function sanitizeStoredPreferences(rawValue) {
  if (!rawValue || typeof rawValue !== 'object' || Array.isArray(rawValue)) {
    return null;
  }

  return {
    ...DEFAULT_PREFERENCES,
    theme: rawValue.theme === 'dark' ? 'dark' : 'light',
    sortBy: normalizeSortBy(rawValue.sortBy),
  };
}
