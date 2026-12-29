import { v4 as uuidv4 } from 'uuid';

export const CATEGORY_COLORS = [
  { name: 'Blue', value: '#2563eb' },
  { name: 'Violet', value: '#7c3aed' },
  { name: 'Emerald', value: '#059669' },
  { name: 'Amber', value: '#d97706' },
  { name: 'Red', value: '#dc2626' },
  { name: 'Cyan', value: '#0891b2' },
  { name: 'Pink', value: '#db2777' },
  { name: 'Indigo', value: '#4f46e5' },
];

export const MAX_CATEGORY_NAME_LENGTH = 40;

/**
 * Normalizes a category name for case-insensitive duplicate comparison.
 */
export function normalizeCategoryName(name = '') {
  if (typeof name !== 'string') {
    return '';
  }
  return name.trim().toLowerCase();
}

/**
 * Validates a category name against emptiness, max length, and duplicates
 * (ignoring capitalization and surrounding whitespace).
 */
export function validateCategoryName(name = '', categories = [], excludeId = null) {
  const trimmedName = typeof name === 'string' ? name.trim() : '';

  if (!trimmedName) {
    return {
      valid: false,
      trimmedName: '',
      error: 'Category name is required.',
    };
  }

  if (trimmedName.length > MAX_CATEGORY_NAME_LENGTH) {
    return {
      valid: false,
      trimmedName,
      error: `Category name must be ${MAX_CATEGORY_NAME_LENGTH} characters or fewer.`,
    };
  }

  const normalizedCandidate = normalizeCategoryName(trimmedName);
  const hasDuplicate =
    Array.isArray(categories) &&
    categories.some(
      (cat) =>
        cat &&
        cat.id !== excludeId &&
        normalizeCategoryName(cat.name) === normalizedCandidate
    );

  if (hasDuplicate) {
    return {
      valid: false,
      trimmedName,
      error: 'A category with this name already exists.',
    };
  }

  return {
    valid: true,
    trimmedName,
    error: '',
  };
}

/**
 * Creates a new category adhering to the canonical NoteSpace data model.
 */
export function createCategory({
  name,
  color = CATEGORY_COLORS[0].value,
  id = uuidv4(),
  now = new Date().toISOString(),
}) {
  const trimmedName = typeof name === 'string' ? name.trim() : '';
  const validColor =
    typeof color === 'string' && color.trim()
      ? color.trim()
      : CATEGORY_COLORS[0].value;

  return {
    id,
    name: trimmedName,
    color: validColor,
    createdAt: now,
  };
}

/**
 * Immutably updates a category's name and/or color, preserving id and createdAt.
 */
export function updateCategoryInList(categories = [], categoryId, updates = {}) {
  return categories.map((category) => {
    if (category.id !== categoryId) {
      return category;
    }

    const nextName =
      typeof updates.name === 'string' ? updates.name.trim() : category.name;
    const nextColor =
      typeof updates.color === 'string' && updates.color.trim()
        ? updates.color.trim()
        : category.color;

    return {
      ...category,
      name: nextName,
      color: nextColor,
    };
  });
}

/**
 * Immutably removes a category from the list by ID.
 */
export function deleteCategoryFromList(categories = [], categoryId) {
  return categories.filter((category) => category.id !== categoryId);
}

/**
 * Preserves all notes belonging to a deleted category by setting their
 * categoryId to null. Unchanged notes retain their original references.
 */
export function unassignCategoryFromNotes(notes = [], categoryId) {
  return notes.map((note) =>
    note.categoryId === categoryId ? { ...note, categoryId: null } : note
  );
}

/**
 * Counts all notes (active and archived) referencing each categoryId.
 */
export function getTotalCategoryCounts(notes = []) {
  return notes.reduce((counts, note) => {
    if (note.categoryId) {
      counts[note.categoryId] = (counts[note.categoryId] || 0) + 1;
    }
    return counts;
  }, {});
}
