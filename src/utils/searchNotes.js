import { DEFAULT_SORT_BY, filterNotesByNav, sortNotes } from './noteHelpers';

/**
 * Normalizes a raw search query by trimming surrounding whitespace
 * and converting to lowercase for case-insensitive matching.
 */
export function normalizeSearchQuery(query = '') {
  if (typeof query !== 'string') {
    return '';
  }

  return query.trim().toLowerCase();
}

/**
 * Searches notes by title and Markdown content using case-insensitive
 * substring matching while ignoring leading and trailing whitespace.
 * Returns the original array when the normalized query is empty.
 */
export function searchNotes(notes = [], query = '') {
  if (!Array.isArray(notes)) {
    return [];
  }

  const normalizedQuery = normalizeSearchQuery(query);
  if (!normalizedQuery) {
    return notes;
  }

  return notes.filter((note) => {
    if (!note || typeof note !== 'object') {
      return false;
    }

    const title = typeof note.title === 'string' ? note.title.toLowerCase() : '';
    const content = typeof note.content === 'string' ? note.content.toLowerCase() : '';

    return title.includes(normalizedQuery) || content.includes(normalizedQuery);
  });
}

/**
 * Applies navigation view, optional category filter, and search query together
 * as a single reusable filtering pipeline.
 */
export function filterAndSearchNotes(
  notes = [],
  {
    activeNav = 'all',
    selectedCategoryId = null,
    searchQuery = '',
    sortBy = DEFAULT_SORT_BY,
  } = {}
) {
  if (!Array.isArray(notes)) {
    return [];
  }

  const viewFiltered = filterNotesByNav(notes, activeNav, selectedCategoryId);
  const searched = searchNotes(viewFiltered, searchQuery);

  if (activeNav === 'recent' && !selectedCategoryId) {
    return searched;
  }

  return sortNotes(searched, sortBy);
}
