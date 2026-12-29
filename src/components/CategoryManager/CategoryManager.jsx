import React, { useState, useEffect, useRef } from 'react';
import { Check, Pencil, Plus, Trash2, X } from 'lucide-react';
import {
  CATEGORY_COLORS,
  validateCategoryName,
} from '../../utils/categoryHelpers';
import './CategoryManager.css';

function ColorPicker({ value, onChange, label = 'Category color' }) {
  return (
    <div className="category-color-picker" role="radiogroup" aria-label={label}>
      {CATEGORY_COLORS.map((swatch) => {
        const isSelected = value.toLowerCase() === swatch.value.toLowerCase();
        return (
          <button
            key={swatch.value}
            type="button"
            role="radio"
            aria-checked={isSelected}
            aria-label={swatch.name}
            title={swatch.name}
            className={`category-color-swatch ${isSelected ? 'is-selected' : ''}`}
            style={{ backgroundColor: swatch.value }}
            onClick={() => onChange(swatch.value)}
          >
            {isSelected && <Check size={12} aria-hidden="true" />}
          </button>
        );
      })}
    </div>
  );
}

/**
 * Modal dialog for creating, renaming, recoloring, and deleting categories.
 */
export default function CategoryManager({
  isOpen,
  categories = [],
  totalCategoryCounts = {},
  autoFocusNew = false,
  pauseEscape = false,
  onCreateCategory,
  onUpdateCategory,
  onRequestDeleteCategory,
  onClose,
}) {
  const [newName, setNewName] = useState('');
  const [newColor, setNewColor] = useState(CATEGORY_COLORS[0].value);
  const [createError, setCreateError] = useState('');

  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState('');
  const [editColor, setEditColor] = useState(CATEGORY_COLORS[0].value);
  const [editError, setEditError] = useState('');

  const newNameInputRef = useRef(null);
  const editNameInputRef = useRef(null);

  useEffect(() => {
    if (!isOpen) {
      setNewName('');
      setNewColor(CATEGORY_COLORS[0].value);
      setCreateError('');
      setEditingId(null);
      setEditName('');
      setEditError('');
      return;
    }

    if (autoFocusNew) {
      setTimeout(() => newNameInputRef.current?.focus(), 0);
    }
  }, [isOpen, autoFocusNew]);

  useEffect(() => {
    if (editingId) {
      setTimeout(() => {
        editNameInputRef.current?.focus();
        editNameInputRef.current?.select();
      }, 0);
    }
  }, [editingId]);

  useEffect(() => {
    if (!isOpen || pauseEscape) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        if (editingId) {
          setEditingId(null);
          setEditError('');
        } else {
          onClose?.();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, pauseEscape, editingId, onClose]);

  if (!isOpen) return null;

  const handleCreateSubmit = (event) => {
    event.preventDefault();
    const validation = validateCategoryName(newName, categories);
    if (!validation.valid) {
      setCreateError(validation.error);
      return;
    }

    onCreateCategory?.({ name: validation.trimmedName, color: newColor });
    setNewName('');
    setCreateError('');
  };

  const handleStartEdit = (category) => {
    setEditingId(category.id);
    setEditName(category.name);
    setEditColor(category.color || CATEGORY_COLORS[0].value);
    setEditError('');
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setEditName('');
    setEditError('');
  };

  const handleEditSubmit = (event) => {
    event.preventDefault();
    if (!editingId) return;

    const validation = validateCategoryName(editName, categories, editingId);
    if (!validation.valid) {
      setEditError(validation.error);
      return;
    }

    onUpdateCategory?.(editingId, {
      name: validation.trimmedName,
      color: editColor,
    });
    setEditingId(null);
    setEditName('');
    setEditError('');
  };

  return (
    <div
      className="category-modal-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <div
        className="category-modal-surface"
        role="dialog"
        aria-modal="true"
        aria-labelledby="category-manager-title"
      >
        <div className="category-modal-header">
          <h2 id="category-manager-title" className="category-modal-title">
            Manage Categories
          </h2>
          <button
            type="button"
            className="btn-icon"
            onClick={onClose}
            aria-label="Close category manager"
            title="Close"
          >
            <X size={18} />
          </button>
        </div>

        <div className="category-modal-body">
          <form className="category-create-form" onSubmit={handleCreateSubmit} noValidate>
            <label htmlFor="new-category-name" className="category-form-label">
              Create Category
            </label>
            <div className="category-create-row">
              <input
                ref={newNameInputRef}
                id="new-category-name"
                type="text"
                className={`category-text-input ${createError ? 'has-error' : ''}`}
                value={newName}
                onChange={(e) => {
                  setNewName(e.target.value);
                  if (createError) setCreateError('');
                }}
                placeholder="e.g., Research, Work, Journal"
                aria-label="New category name"
                aria-invalid={Boolean(createError)}
                aria-describedby={createError ? 'new-category-error' : undefined}
              />
              <button type="submit" className="btn btn-primary">
                <Plus size={15} aria-hidden="true" />
                <span>Add</span>
              </button>
            </div>

            <ColorPicker
              value={newColor}
              onChange={setNewColor}
              label="New category color"
            />

            {createError && (
              <p id="new-category-error" className="category-error-text" role="alert">
                {createError}
              </p>
            )}
          </form>

          <section className="category-list-section" aria-label="Existing categories">
            <h3 className="category-list-heading">
              Existing Categories ({categories.length})
            </h3>

            {categories.length === 0 ? (
              <p className="category-empty-text">
                No categories yet. Create your first category above.
              </p>
            ) : (
              <ul className="category-list">
                {categories.map((category) => {
                  const isEditing = editingId === category.id;
                  const noteCount = totalCategoryCounts[category.id] ?? 0;

                  return (
                    <li key={category.id} className="category-item">
                      {isEditing ? (
                        <form
                          className="category-edit-form"
                          onSubmit={handleEditSubmit}
                          noValidate
                        >
                          <div className="category-edit-row">
                            <input
                              ref={editNameInputRef}
                              type="text"
                              className={`category-text-input ${editError ? 'has-error' : ''}`}
                              value={editName}
                              onChange={(e) => {
                                setEditName(e.target.value);
                                if (editError) setEditError('');
                              }}
                              aria-label="Edit category name"
                              aria-invalid={Boolean(editError)}
                              aria-describedby={editError ? 'edit-category-error' : undefined}
                            />
                          </div>

                          <ColorPicker
                            value={editColor}
                            onChange={setEditColor}
                            label={`Color for ${category.name}`}
                          />

                          {editError && (
                            <p id="edit-category-error" className="category-error-text" role="alert">
                              {editError}
                            </p>
                          )}

                          <div className="category-edit-actions">
                            <button
                              type="button"
                              className="btn btn-secondary"
                              onClick={handleCancelEdit}
                            >
                              Cancel
                            </button>
                            <button type="submit" className="btn btn-primary">
                              Save
                            </button>
                          </div>
                        </form>
                      ) : (
                        <>
                          <div className="category-item-info">
                            <span
                              className="category-item-dot"
                              style={{ backgroundColor: category.color || CATEGORY_COLORS[0].value }}
                              aria-hidden="true"
                            />
                            <span className="category-item-name">{category.name}</span>
                            <span className="category-item-count">
                              {noteCount} {noteCount === 1 ? 'note' : 'notes'}
                            </span>
                          </div>
                          <div className="category-item-actions">
                            <button
                              type="button"
                              className="btn-icon"
                              onClick={() => handleStartEdit(category)}
                              aria-label={`Edit ${category.name}`}
                              title={`Edit ${category.name}`}
                            >
                              <Pencil size={15} />
                            </button>
                            <button
                              type="button"
                              className="btn-icon btn-icon-danger"
                              onClick={() => onRequestDeleteCategory?.(category)}
                              aria-label={`Delete ${category.name}`}
                              title={`Delete ${category.name}`}
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>

        <div className="category-modal-footer">
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
