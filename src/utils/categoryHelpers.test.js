import { describe, it, expect } from 'vitest';
import {
  CATEGORY_COLORS,
  normalizeCategoryName,
  validateCategoryName,
  createCategory,
  updateCategoryInList,
  deleteCategoryFromList,
  unassignCategoryFromNotes,
  getTotalCategoryCounts,
} from './categoryHelpers';

describe('categoryHelpers', () => {
  const categories = [
    {
      id: 'c1',
      name: 'Engineering',
      color: '#2563eb',
      createdAt: '2026-11-01T00:00:00.000Z',
    },
    {
      id: 'c2',
      name: 'Personal',
      color: '#059669',
      createdAt: '2026-11-02T00:00:00.000Z',
    },
  ];

  const notes = [
    { id: 'n1', categoryId: 'c1', isArchived: false },
    { id: 'n2', categoryId: 'c1', isArchived: true },
    { id: 'n3', categoryId: 'c2', isArchived: false },
    { id: 'n4', categoryId: null, isArchived: false },
  ];

  it('normalizes category names by trimming and lowercasing', () => {
    expect(normalizeCategoryName('  Engineering  ')).toBe('engineering');
    expect(normalizeCategoryName(null)).toBe('');
  });

  it('validates emptiness, max length, and case-insensitive duplicates', () => {
    expect(validateCategoryName('   ', categories).valid).toBe(false);
    expect(validateCategoryName('a'.repeat(41), categories).valid).toBe(false);
    expect(validateCategoryName('  engineering  ', categories).valid).toBe(false);
    expect(validateCategoryName('ENGINEERING', categories).error).toMatch(/already exists/i);

    // Renaming a category to the same casing or keeping its name is allowed when excludeId matches
    expect(validateCategoryName('engineering', categories, 'c1')).toEqual({
      valid: true,
      trimmedName: 'engineering',
      error: '',
    });

    // Still rejects colliding with another category
    expect(validateCategoryName('personal', categories, 'c1').valid).toBe(false);

    // Accepts a unique name
    expect(validateCategoryName('  Research  ', categories)).toEqual({
      valid: true,
      trimmedName: 'Research',
      error: '',
    });
  });

  it('creates categories with unique IDs, trimmed names, and default color fallback', () => {
    const a = createCategory({ name: '  Work  ', now: '2026-11-09T10:00:00.000Z' });
    const b = createCategory({ name: 'Journal', color: '#dc2626', now: '2026-11-09T10:00:01.000Z' });

    expect(a.id).toBeTruthy();
    expect(b.id).toBeTruthy();
    expect(a.id).not.toBe(b.id);
    expect(a.name).toBe('Work');
    expect(a.color).toBe(CATEGORY_COLORS[0].value);
    expect(b.color).toBe('#dc2626');
    expect(a.createdAt).toBe('2026-11-09T10:00:00.000Z');
  });

  it('immutably updates and deletes categories', () => {
    const updated = updateCategoryInList(categories, 'c1', {
      name: '  Software Eng  ',
      color: '#7c3aed',
    });

    expect(updated).not.toBe(categories);
    expect(categories[0].name).toBe('Engineering');
    expect(updated[0].name).toBe('Software Eng');
    expect(updated[0].color).toBe('#7c3aed');
    expect(updated[0].createdAt).toBe('2026-11-01T00:00:00.000Z');
    expect(updated[1]).toBe(categories[1]);

    const remaining = deleteCategoryFromList(categories, 'c1');
    expect(remaining).toHaveLength(1);
    expect(remaining[0].id).toBe('c2');
    expect(categories).toHaveLength(2);
  });

  it('unassigns deleted categoryId from both active and archived notes while preserving unchanged references', () => {
    const nextNotes = unassignCategoryFromNotes(notes, 'c1');
    expect(nextNotes.map((n) => n.categoryId)).toEqual([null, null, 'c2', null]);
    expect(nextNotes[2]).toBe(notes[2]);
    expect(nextNotes[3]).toBe(notes[3]);
    expect(notes[0].categoryId).toBe('c1');
  });

  it('counts total notes per category including archived notes', () => {
    expect(getTotalCategoryCounts(notes)).toEqual({
      c1: 2,
      c2: 1,
    });
  });
});
