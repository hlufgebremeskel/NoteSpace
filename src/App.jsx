import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { X } from 'lucide-react';
import Sidebar from './components/Sidebar/Sidebar';
import NotesList from './components/NotesList/NotesList';
import Editor from './components/Editor/Editor';
import SettingsDialog from './components/SettingsDialog/SettingsDialog';
import ConfirmDialog from './components/ConfirmDialog/ConfirmDialog';
import CategoryManager from './components/CategoryManager/CategoryManager';
import { INITIAL_NOTES, INITIAL_CATEGORIES } from './data/initialData';
import { useLocalStorage } from './hooks/useLocalStorage';
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts';
import {
  STORAGE_KEYS,
  DEFAULT_PREFERENCES,
  sanitizeStoredNotes,
  sanitizeStoredCategories,
  sanitizeStoredPreferences,
} from './utils/storageHelpers';
import {
  DEFAULT_SORT_BY,
  normalizeSortBy,
  createNewNote,
  updateNoteInList,
  deleteNoteFromList,
  getNavCounts,
  getCategoryCounts,
  resolveCategory,
} from './utils/noteHelpers';
import {
  createCategory,
  updateCategoryInList,
  deleteCategoryFromList,
  unassignCategoryFromNotes,
  getTotalCategoryCounts,
} from './utils/categoryHelpers';
import { filterAndSearchNotes } from './utils/searchNotes';
import './styles/layout.css';

const NAV_HEADINGS = {
  all: 'All Notes',
  favorites: 'Favorites',
  recent: 'Recently Updated',
  archived: 'Archived',
};

/**
 * NoteSpace Root Application Component
 * Phase 9: Favorites, Archive/Restore, persistent sorting, theme quick-toggle,
 * and keyboard shortcuts layered on top of localStorage persistence.
 */
export default function App() {
  const [
    notes,
    setNotes,
    { storageError: notesStorageError, clearStorageError: clearNotesStorageError },
  ] = useLocalStorage(STORAGE_KEYS.NOTES, INITIAL_NOTES, {
    validate: sanitizeStoredNotes,
  });
  const [
    categories,
    setCategories,
    {
      storageError: categoriesStorageError,
      clearStorageError: clearCategoriesStorageError,
    },
  ] = useLocalStorage(STORAGE_KEYS.CATEGORIES, INITIAL_CATEGORIES, {
    validate: sanitizeStoredCategories,
  });
  const [
    preferences,
    setPreferences,
    {
      storageError: preferencesStorageError,
      clearStorageError: clearPreferencesStorageError,
    },
  ] = useLocalStorage(STORAGE_KEYS.PREFERENCES, DEFAULT_PREFERENCES, {
    validate: sanitizeStoredPreferences,
  });

  const [activeNav, setActiveNav] = useState('all');
  const [selectedCategoryId, setSelectedCategoryId] = useState(null);
  const [selectedNoteId, setSelectedNoteId] = useState(() => {
    const firstActive = notes.find((note) => !note.isArchived);
    return firstActive?.id ?? notes[0]?.id ?? null;
  });
  const [searchQuery, setSearchQuery] = useState('');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [mobileView, setMobileView] = useState('list');
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isCategoryManagerOpen, setIsCategoryManagerOpen] = useState(false);
  const [focusNewCategory, setFocusNewCategory] = useState(false);
  const [deleteCandidateId, setDeleteCandidateId] = useState(null);
  const [deleteCategoryCandidateId, setDeleteCategoryCandidateId] = useState(null);
  const [statusNotice, setStatusNotice] = useState('');

  const theme = preferences.theme;
  const sortBy = normalizeSortBy(preferences.sortBy || DEFAULT_SORT_BY);
  const activeStorageError =
    notesStorageError || categoriesStorageError || preferencesStorageError;
  const isModalOpen =
    isSettingsOpen ||
    isCategoryManagerOpen ||
    Boolean(deleteCandidateId) ||
    Boolean(deleteCategoryCandidateId);

  const handleChangeTheme = useCallback(
    (nextTheme) => {
      setPreferences((prev) => ({
        ...prev,
        theme: nextTheme === 'dark' ? 'dark' : 'light',
      }));
    },
    [setPreferences]
  );

  const handleToggleTheme = useCallback(() => {
    setPreferences((prev) => ({
      ...prev,
      theme: prev.theme === 'dark' ? 'light' : 'dark',
    }));
  }, [setPreferences]);

  const handleChangeSort = useCallback(
    (nextSortBy) => {
      setPreferences((prev) => ({
        ...prev,
        sortBy: normalizeSortBy(nextSortBy),
      }));
    },
    [setPreferences]
  );

  const handleDismissStorageError = useCallback(() => {
    clearNotesStorageError();
    clearCategoriesStorageError();
    clearPreferencesStorageError();
  }, [
    clearNotesStorageError,
    clearCategoriesStorageError,
    clearPreferencesStorageError,
  ]);

  const titleInputRef = useRef(null);
  const searchInputRef = useRef(null);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  useEffect(() => {
    if (!isSidebarOpen) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setIsSidebarOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isSidebarOpen]);

  useEffect(() => {
    if (!statusNotice) return undefined;
    const timer = setTimeout(() => setStatusNotice(''), 4000);
    return () => clearTimeout(timer);
  }, [statusNotice]);

  const navCounts = useMemo(() => getNavCounts(notes), [notes]);

  const categoryCounts = useMemo(() => getCategoryCounts(notes), [notes]);

  const totalCategoryCounts = useMemo(() => getTotalCategoryCounts(notes), [notes]);

  const selectedCategory = useMemo(
    () => resolveCategory(categories, selectedCategoryId),
    [categories, selectedCategoryId]
  );

  const visibleNotes = useMemo(
    () =>
      filterAndSearchNotes(notes, {
        activeNav,
        selectedCategoryId,
        searchQuery,
        sortBy,
      }),
    [notes, activeNav, selectedCategoryId, searchQuery, sortBy]
  );

  const selectedNote = useMemo(
    () => notes.find((note) => note.id === selectedNoteId) || null,
    [notes, selectedNoteId]
  );

  const notePendingDeletion = useMemo(
    () => notes.find((note) => note.id === deleteCandidateId) || null,
    [notes, deleteCandidateId]
  );

  const categoryPendingDeletion = useMemo(
    () => categories.find((cat) => cat.id === deleteCategoryCandidateId) || null,
    [categories, deleteCategoryCandidateId]
  );

  const currentHeading = useMemo(() => {
    if (selectedCategoryId) {
      return selectedCategory ? selectedCategory.name : 'Category';
    }
    return NAV_HEADINGS[activeNav] || 'All Notes';
  }, [activeNav, selectedCategoryId, selectedCategory]);

  const syncSelectionForView = useCallback(
    (nextNav, nextCategoryId, nextQuery = searchQuery) => {
      const nextList = filterAndSearchNotes(notes, {
        activeNav: nextNav,
        selectedCategoryId: nextCategoryId,
        searchQuery: nextQuery,
        sortBy,
      });
      const stillVisible = nextList.some((note) => note.id === selectedNoteId);
      if (!stillVisible) {
        setSelectedNoteId(nextList[0]?.id ?? null);
      }
    },
    [notes, selectedNoteId, searchQuery, sortBy]
  );

  const handleSelectNav = useCallback(
    (navId) => {
      setActiveNav(navId);
      setSelectedCategoryId(null);
      syncSelectionForView(navId, null);
      setMobileView('list');
      setIsSidebarOpen(false);
    },
    [syncSelectionForView]
  );

  const handleSelectCategory = useCallback(
    (categoryId) => {
      setActiveNav('all');
      setSelectedCategoryId(categoryId);
      syncSelectionForView('all', categoryId);
      setMobileView('list');
      setIsSidebarOpen(false);
    },
    [syncSelectionForView]
  );

  const handleClearCategory = useCallback(() => {
    setSelectedCategoryId(null);
    syncSelectionForView(activeNav, null);
  }, [activeNav, syncSelectionForView]);

  const handleSelectNote = useCallback((noteId) => {
    setSelectedNoteId(noteId);
    setMobileView('editor');
  }, []);

  const handleNewNote = useCallback(() => {
    const newNote = createNewNote({
      categoryId: selectedCategoryId || null,
    });

    setNotes((prev) => [newNote, ...prev]);
    setSelectedNoteId(newNote.id);
    setSearchQuery('');

    if (!selectedCategoryId && (activeNav === 'archived' || activeNav === 'favorites')) {
      setActiveNav('all');
    }

    setMobileView('editor');
    setIsSidebarOpen(false);

    setTimeout(() => {
      if (titleInputRef.current) {
        titleInputRef.current.focus();
        titleInputRef.current.select();
      }
    }, 0);
  }, [activeNav, selectedCategoryId]);

  const handleChangeTitle = useCallback(
    (title) => {
      if (!selectedNoteId) return;
      setNotes((prev) => updateNoteInList(prev, selectedNoteId, { title }));
    },
    [selectedNoteId]
  );

  const handleChangeContent = useCallback(
    (content) => {
      if (!selectedNoteId) return;
      setNotes((prev) => updateNoteInList(prev, selectedNoteId, { content }));
    },
    [selectedNoteId]
  );

  const handleChangeCategory = useCallback(
    (categoryId) => {
      if (!selectedNoteId) return;
      setNotes((prev) => updateNoteInList(prev, selectedNoteId, { categoryId }));
    },
    [selectedNoteId]
  );

  const handleToggleFavorite = useCallback(() => {
    if (!selectedNote) return;
    const nextFavorite = !selectedNote.isFavorite;
    setNotes((prev) =>
      updateNoteInList(prev, selectedNote.id, { isFavorite: nextFavorite })
    );
    setStatusNotice(nextFavorite ? 'Added to favorites' : 'Removed from favorites');
  }, [selectedNote, setNotes]);

  const handleToggleArchive = useCallback(() => {
    if (!selectedNote) return;
    const nextArchived = !selectedNote.isArchived;
    const nextNotes = updateNoteInList(notes, selectedNote.id, {
      isArchived: nextArchived,
    });
    setNotes((prev) =>
      updateNoteInList(prev, selectedNote.id, { isArchived: nextArchived })
    );

    const nextVisible = filterAndSearchNotes(nextNotes, {
      activeNav,
      selectedCategoryId,
      searchQuery,
      sortBy,
    });
    const stillVisible = nextVisible.some((note) => note.id === selectedNote.id);
    if (!stillVisible) {
      setSelectedNoteId(nextVisible[0]?.id ?? null);
      if (nextVisible.length === 0) {
        setMobileView('list');
      }
    }

    setStatusNotice(nextArchived ? 'Note archived' : 'Note restored');
  }, [
    selectedNote,
    notes,
    setNotes,
    activeNav,
    selectedCategoryId,
    searchQuery,
    sortBy,
  ]);

  const handleSaveShortcut = useCallback(() => {
    if (activeStorageError) return;
    setStatusNotice('All changes saved');
  }, [activeStorageError]);

  const handleFocusSearch = useCallback(() => {
    setMobileView('list');
    setIsSidebarOpen(false);
    setTimeout(() => {
      if (searchInputRef.current) {
        searchInputRef.current.focus();
        searchInputRef.current.select();
      }
    }, 0);
  }, []);

  useKeyboardShortcuts({
    onNewNote: handleNewNote,
    onSave: handleSaveShortcut,
    onFocusSearch: handleFocusSearch,
    isModalOpen,
  });

  const handleRequestDeleteNote = useCallback(() => {
    if (!selectedNoteId) return;
    setDeleteCandidateId(selectedNoteId);
  }, [selectedNoteId]);

  const handleConfirmDeleteNote = useCallback(() => {
    if (!deleteCandidateId) return;
    setNotes((prev) => deleteNoteFromList(prev, deleteCandidateId));
    if (selectedNoteId === deleteCandidateId) {
      setSelectedNoteId(null);
      setMobileView('list');
    }
    setDeleteCandidateId(null);
    setStatusNotice('Note deleted');
  }, [deleteCandidateId, selectedNoteId]);

  const handleOpenCreateCategory = useCallback(() => {
    setIsSidebarOpen(false);
    setFocusNewCategory(true);
    setIsCategoryManagerOpen(true);
  }, []);

  const handleOpenManageCategories = useCallback(() => {
    setIsSidebarOpen(false);
    setFocusNewCategory(false);
    setIsCategoryManagerOpen(true);
  }, []);

  const handleCreateCategory = useCallback(({ name, color }) => {
    const newCategory = createCategory({ name, color });
    setCategories((prev) => [...prev, newCategory]);
    setStatusNotice(`Category "${newCategory.name}" created`);
  }, []);

  const handleUpdateCategory = useCallback((categoryId, updates) => {
    setCategories((prev) => updateCategoryInList(prev, categoryId, updates));
    setStatusNotice('Category updated');
  }, []);

  const handleRequestDeleteCategory = useCallback((category) => {
    if (!category) return;
    setDeleteCategoryCandidateId(category.id);
  }, []);

  const handleConfirmDeleteCategory = useCallback(() => {
    if (!deleteCategoryCandidateId) return;

    const affectedCount = totalCategoryCounts[deleteCategoryCandidateId] ?? 0;
    const targetName = categoryPendingDeletion?.name || 'Category';

    setCategories((prev) => deleteCategoryFromList(prev, deleteCategoryCandidateId));
    setNotes((prev) => unassignCategoryFromNotes(prev, deleteCategoryCandidateId));

    if (selectedCategoryId === deleteCategoryCandidateId) {
      setSelectedCategoryId(null);
    }

    setDeleteCategoryCandidateId(null);
    setStatusNotice(
      affectedCount > 0
        ? `Category "${targetName}" deleted. ${affectedCount} ${affectedCount === 1 ? 'note' : 'notes'} marked Uncategorized.`
        : `Category "${targetName}" deleted`
    );
  }, [
    deleteCategoryCandidateId,
    totalCategoryCounts,
    categoryPendingDeletion,
    selectedCategoryId,
  ]);

  const handleOpenSettings = useCallback(() => {
    setIsSidebarOpen(false);
    setIsSettingsOpen(true);
  }, []);

  const deleteDisplayTitle =
    notePendingDeletion?.title && notePendingDeletion.title.trim()
      ? notePendingDeletion.title
      : 'Untitled Note';

  const deleteCategoryAffectedCount = categoryPendingDeletion
    ? totalCategoryCounts[categoryPendingDeletion.id] ?? 0
    : 0;
  const deleteCategoryMessage =
    deleteCategoryAffectedCount > 0
      ? `Are you sure you want to delete "${categoryPendingDeletion?.name}"? Its ${deleteCategoryAffectedCount} ${deleteCategoryAffectedCount === 1 ? 'note' : 'notes'} will be kept and marked as Uncategorized.`
      : `Are you sure you want to delete "${categoryPendingDeletion?.name}"? This action cannot be undone.`;

  return (
    <div className="app-shell" data-mobile-view={mobileView}>
      <div
        className={`sidebar-backdrop ${isSidebarOpen ? 'is-visible' : ''}`}
        onClick={() => setIsSidebarOpen(false)}
        aria-hidden="true"
      />

      <div className={`sidebar-wrapper ${isSidebarOpen ? 'is-open' : ''}`}>
        <Sidebar
          activeNav={activeNav}
          selectedCategoryId={selectedCategoryId}
          categories={categories}
          counts={navCounts}
          categoryCounts={categoryCounts}
          onSelectNav={handleSelectNav}
          onSelectCategory={handleSelectCategory}
          onNewNote={handleNewNote}
          onCreateCategory={handleOpenCreateCategory}
          onManageCategories={handleOpenManageCategories}
          onOpenSettings={handleOpenSettings}
          theme={theme}
          onToggleTheme={handleToggleTheme}
          onClose={() => setIsSidebarOpen(false)}
        />
      </div>

      <div className="notes-list-wrapper">
        <NotesList
          heading={currentHeading}
          activeNav={activeNav}
          notes={visibleNotes}
          categories={categories}
          selectedCategory={selectedCategory}
          selectedNoteId={selectedNoteId}
          searchQuery={searchQuery}
          sortBy={sortBy}
          onChangeSort={handleChangeSort}
          onSearchChange={setSearchQuery}
          onClearSearch={() => setSearchQuery('')}
          onClearCategory={handleClearCategory}
          onSelectNote={handleSelectNote}
          onNewNote={handleNewNote}
          onOpenSidebar={() => setIsSidebarOpen(true)}
          searchInputRef={searchInputRef}
        />
      </div>

      <div className="editor-wrapper">
        <Editor
          note={selectedNote}
          categories={categories}
          onChangeTitle={handleChangeTitle}
          onChangeContent={handleChangeContent}
          onChangeCategory={handleChangeCategory}
          onToggleFavorite={selectedNote ? handleToggleFavorite : undefined}
          onToggleArchive={selectedNote ? handleToggleArchive : undefined}
          onDeleteNote={selectedNote ? handleRequestDeleteNote : undefined}
          onNewNote={handleNewNote}
          onBackToList={() => setMobileView('list')}
          onOpenSidebar={() => setIsSidebarOpen(true)}
          saveStatus={activeStorageError ? 'Not saved' : 'Saved'}
          isSaveError={Boolean(activeStorageError)}
          titleInputRef={titleInputRef}
        />
      </div>

      <CategoryManager
        isOpen={isCategoryManagerOpen}
        categories={categories}
        totalCategoryCounts={totalCategoryCounts}
        autoFocusNew={focusNewCategory}
        pauseEscape={Boolean(categoryPendingDeletion)}
        onCreateCategory={handleCreateCategory}
        onUpdateCategory={handleUpdateCategory}
        onRequestDeleteCategory={handleRequestDeleteCategory}
        onClose={() => setIsCategoryManagerOpen(false)}
      />

      <ConfirmDialog
        isOpen={Boolean(notePendingDeletion)}
        title="Delete Note"
        message={`Are you sure you want to delete "${deleteDisplayTitle}"? This action cannot be undone.`}
        confirmLabel="Delete"
        cancelLabel="Cancel"
        variant="danger"
        onConfirm={handleConfirmDeleteNote}
        onCancel={() => setDeleteCandidateId(null)}
      />

      <ConfirmDialog
        isOpen={Boolean(categoryPendingDeletion)}
        title="Delete Category"
        message={deleteCategoryMessage}
        confirmLabel="Delete"
        cancelLabel="Cancel"
        variant="danger"
        onConfirm={handleConfirmDeleteCategory}
        onCancel={() => setDeleteCategoryCandidateId(null)}
      />

      <SettingsDialog
        isOpen={isSettingsOpen}
        theme={theme}
        onChangeTheme={handleChangeTheme}
        onClose={() => setIsSettingsOpen(false)}
      />

      {activeStorageError ? (
        <div className="status-toast is-error" role="alert">
          <span className="status-toast-message">{activeStorageError.message}</span>
          <button
            type="button"
            className="status-toast-close"
            onClick={handleDismissStorageError}
            aria-label="Dismiss storage error"
          >
            <X size={14} />
          </button>
        </div>
      ) : (
        statusNotice && (
          <div className="status-toast" role="status" aria-live="polite">
            <span className="status-toast-message">{statusNotice}</span>
            <button
              type="button"
              className="status-toast-close"
              onClick={() => setStatusNotice('')}
              aria-label="Dismiss notification"
            >
              <X size={14} />
            </button>
          </div>
        )
      )}
    </div>
  );
}
