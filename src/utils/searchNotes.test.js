import { describe, it, expect } from 'vitest';
import {
  normalizeSearchQuery,
  searchNotes,
  filterAndSearchNotes,
} from './searchNotes';

describe('searchNotes utility', () => {
  const notes = [
    {
      id: 'n1',
      title: 'React Architecture Notes',
      content: 'Use custom hooks and immutable state updates.',
      categoryId: 'cat-eng',
      createdAt: '2026-11-01T10:00:00.000Z',
      updatedAt: '2026-11-08T10:00:00.000Z',
      isFavorite: true,
      isArchived: false,
    },
    {
      id: 'n2',
      title: 'Algorithms Study Guide',
      content: 'Review Dijkstra shortest path and dynamic programming.',
      categoryId: 'cat-uni',
      createdAt: '2026-11-02T10:00:00.000Z',
      updatedAt: '2026-11-09T10:00:00.000Z',
      isFavorite: false,
      isArchived: false,
    },
    {
      id: 'n3',
      title: 'Weekend Checklist',
      content: 'Read React testing patterns and buy coffee [espresso].',
      categoryId: 'cat-eng',
      createdAt: '2026-11-03T10:00:00.000Z',
      updatedAt: '2026-11-07T10:00:00.000Z',
      isFavorite: false,
      isArchived: false,
    },
    {
      id: 'n4',
      title: 'Old React Draft',
      content: 'Archived React prototype notes.',
      categoryId: 'cat-eng',
      createdAt: '2026-10-01T10:00:00.000Z',
      updatedAt: '2026-10-15T10:00:00.000Z',
      isFavorite: true,
      isArchived: true,
    },
  ];

  it('normalizes search queries by trimming whitespace and lowercasing', () => {
    expect(normalizeSearchQuery('   React HOOKS  ')).toBe('react hooks');
    expect(normalizeSearchQuery('   ')).toBe('');
    expect(normalizeSearchQuery(null)).toBe('');
  });

  it('matches notes by title and content case-insensitively', () => {
    expect(searchNotes(notes, 'ALGORITHMS').map((n) => n.id)).toEqual(['n2']);
    expect(searchNotes(notes, 'dijkstra').map((n) => n.id)).toEqual(['n2']);
    expect(searchNotes(notes, '  react  ').map((n) => n.id)).toEqual(['n1', 'n3', 'n4']);
  });

  it('returns all notes when query is empty or whitespace-only', () => {
    expect(searchNotes(notes, '')).toBe(notes);
    expect(searchNotes(notes, '   \t  ')).toBe(notes);
  });

  it('returns an empty array when no notes match and handles special characters safely', () => {
    expect(searchNotes(notes, 'nonexistent-keyword')).toEqual([]);
    expect(searchNotes(notes, '[espresso]').map((n) => n.id)).toEqual(['n3']);
    expect(searchNotes(notes, '(.*+?')).toEqual([]);
  });

  it('handles malformed inputs gracefully without throwing', () => {
    expect(searchNotes(null, 'react')).toEqual([]);
    const messyNotes = [
      null,
      { id: 'bad-1', title: null, content: undefined },
      { id: 'ok-1', title: 'Valid', content: 'Match me' },
    ];
    expect(searchNotes(messyNotes, 'match').map((n) => n.id)).toEqual(['ok-1']);
  });

  it('combines navigation views, category filters, and search queries accurately', () => {
    // All Notes excludes archived even when searching
    expect(
      filterAndSearchNotes(notes, { activeNav: 'all', searchQuery: 'react' }).map((n) => n.id)
    ).toEqual(['n1', 'n3']);

    // Favorites + search
    expect(
      filterAndSearchNotes(notes, { activeNav: 'favorites', searchQuery: 'react' }).map((n) => n.id)
    ).toEqual(['n1']);

    // Archived + search
    expect(
      filterAndSearchNotes(notes, { activeNav: 'archived', searchQuery: 'react' }).map((n) => n.id)
    ).toEqual(['n4']);

    // Category + search (no match in cat-uni for "react")
    expect(
      filterAndSearchNotes(notes, {
        activeNav: 'all',
        selectedCategoryId: 'cat-uni',
        searchQuery: 'react',
      })
    ).toEqual([]);

    // Category + search (matches within cat-eng only, excluding archived)
    expect(
      filterAndSearchNotes(notes, {
        activeNav: 'all',
        selectedCategoryId: 'cat-eng',
        searchQuery: 'checklist',
      }).map((n) => n.id)
    ).toEqual(['n3']);

    // Recently updated + search keeps descending updatedAt order even if another sortBy is passed
    expect(
      filterAndSearchNotes(notes, {
        activeNav: 'recent',
        searchQuery: 'e',
        sortBy: 'title-asc',
      }).map((n) => n.id)
    ).toEqual(['n2', 'n1', 'n3']);

    // Other views apply the requested sortBy option after filtering
    expect(
      filterAndSearchNotes(notes, {
        activeNav: 'all',
        searchQuery: 'e',
        sortBy: 'title-asc',
      }).map((n) => n.id)
    ).toEqual(['n2', 'n1', 'n3']);

    expect(
      filterAndSearchNotes(notes, {
        activeNav: 'all',
        sortBy: 'created-asc',
      }).map((n) => n.id)
    ).toEqual(['n1', 'n2', 'n3']);
  });
});
