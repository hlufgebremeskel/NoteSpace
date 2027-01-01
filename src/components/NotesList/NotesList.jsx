import React from 'react';
import {
  Menu,
  Plus,
  Search,
  FileText,
  Star,
  Clock,
  Archive,
  Folder,
  X,
  ArrowUpDown,
} from 'lucide-react';
import SearchBar from '../SearchBar/SearchBar';
import EmptyState from '../EmptyState/EmptyState';
import NoteCard from '../NoteCard/NoteCard';
import { DEFAULT_SORT_BY, SORT_OPTIONS, resolveCategory } from '../../utils/noteHelpers';
import './NotesList.css';

const EMPTY_STATE_CONFIG = {
  all: {
    icon: FileText,
    title: 'No notes yet',
    description: 'Create your first note to start capturing ideas in Markdown.',
  },
  favorites: {
    icon: Star,
    title: 'No favorite notes',
    description: 'Star important notes to keep them pinned in your Favorites view.',
  },
  recent: {
    icon: Clock,
    title: 'No recently updated notes',
    description: 'Notes you create or modify will appear here in chronological order.',
  },
  archived: {
    icon: Archive,
    title: 'Archive is empty',
    description: 'Archived notes are stored separately here and hidden from All Notes.',
  },
};

/**
 * Middle column displaying the current view heading, search bar, active filter
 * status, and filtered notes list.
 */
export default function NotesList({
  heading = 'All Notes',
  activeNav = 'all',
  notes = [],
  categories = [],
  selectedCategory = null,
  selectedNoteId = null,
  searchQuery = '',
  sortBy = DEFAULT_SORT_BY,
  onChangeSort,
  onSearchChange,
  onClearSearch,
  onClearCategory,
  onSelectNote,
  onNewNote,
  onOpenSidebar,
  searchInputRef = null,
  renderNoteCard,
}) {
  const trimmedQuery = searchQuery.trim();
  const hasSearch = Boolean(trimmedQuery);
  const isRecentView = activeNav === 'recent' && !selectedCategory;

  let emptyConfig;
  if (hasSearch) {
    emptyConfig = {
      icon: Search,
      title: 'No matching notes',
      description: selectedCategory
        ? `No notes in "${selectedCategory.name}" matched "${trimmedQuery}". Try a different keyword.`
        : `No notes matched "${trimmedQuery}". Try a different keyword.`,
    };
  } else if (selectedCategory) {
    emptyConfig = {
      icon: Folder,
      title: `No notes in ${selectedCategory.name}`,
      description: 'No notes are currently assigned to this category.',
    };
  } else {
    emptyConfig = EMPTY_STATE_CONFIG[activeNav] || EMPTY_STATE_CONFIG.all;
  }

  const canCreateInView = !hasSearch && (Boolean(selectedCategory) || activeNav === 'all');

  return (
    <section className="notes-list-panel" aria-label="Notes list">
      <header className="notes-list-header">
        <div className="notes-list-header-left">
          <button
            type="button"
            className="btn-icon mobile-only-btn"
            onClick={onOpenSidebar}
            aria-label="Open navigation menu"
            title="Open menu"
          >
            <Menu size={18} />
          </button>
          <h1 className="notes-list-title">{heading}</h1>
          <span className="notes-list-count" aria-label={`${notes.length} notes`}>
            ({notes.length})
          </span>
        </div>

        <button
          type="button"
          className="btn-icon"
          onClick={onNewNote}
          aria-label="Create new note"
          title="New note (Ctrl+N)"
        >
          <Plus size={18} />
        </button>
      </header>

      <div className="notes-list-search">
        <SearchBar
          value={searchQuery}
          onChange={onSearchChange}
          onClear={onClearSearch}
          inputRef={searchInputRef}
        />

        {onChangeSort && (
          <div className="notes-list-sort-row">
            <span className="notes-list-sort-label">
              <ArrowUpDown size={12} aria-hidden="true" />
              <span>{isRecentView ? 'Sorted by recently updated' : 'Sort by'}</span>
            </span>

            {!isRecentView && (
              <select
                className="notes-list-sort-select"
                value={sortBy}
                onChange={(e) => onChangeSort(e.target.value)}
                aria-label="Sort notes"
              >
                {SORT_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            )}
          </div>
        )}

        {(selectedCategory || hasSearch) && (
          <div className="notes-list-active-filters">
            {selectedCategory && (
              <span className="active-filter-chip" aria-label={`Filtered by ${selectedCategory.name}`}>
                <span
                  className="active-filter-dot"
                  style={{ backgroundColor: selectedCategory.color || 'var(--color-accent)' }}
                  aria-hidden="true"
                />
                <span className="active-filter-label">{selectedCategory.name}</span>
                {onClearCategory && (
                  <button
                    type="button"
                    className="active-filter-clear"
                    onClick={onClearCategory}
                    aria-label={`Clear ${selectedCategory.name} filter`}
                    title="Show all notes"
                  >
                    <X size={12} />
                  </button>
                )}
              </span>
            )}

            {hasSearch && (
              <span className="notes-list-search-status" role="status" aria-live="polite">
                {notes.length} {notes.length === 1 ? 'result' : 'results'}
              </span>
            )}
          </div>
        )}
      </div>

      <div className="notes-list-body">
        {notes.length === 0 ? (
          <EmptyState
            icon={emptyConfig.icon}
            title={emptyConfig.title}
            description={emptyConfig.description}
            actionLabel={hasSearch ? 'Clear search' : canCreateInView ? 'Create Note' : undefined}
            onAction={hasSearch ? onClearSearch : canCreateInView ? onNewNote : undefined}
          />
        ) : (
          <div className="notes-list-items" role="list">
            {notes.map((note) =>
              renderNoteCard ? (
                renderNoteCard(note)
              ) : (
                <div key={note.id} role="listitem">
                  <NoteCard
                    note={note}
                    category={resolveCategory(categories, note.categoryId)}
                    isSelected={selectedNoteId === note.id}
                    onSelect={onSelectNote}
                  />
                </div>
              )
            )}
          </div>
        )}
      </div>
    </section>
  );
}
