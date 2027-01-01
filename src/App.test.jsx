import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, within, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from './App';
import { STORAGE_KEYS } from './utils/storageHelpers';

describe('App - Phase 9 Advanced Features & Core Workflows', () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.removeAttribute('data-theme');
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('creates a new note at the top of the list and selects it in the editor', async () => {
    const user = userEvent.setup();
    render(<App />);

    const notesRegion = screen.getByRole('region', { name: /notes list/i });
    expect(within(notesRegion).getAllByRole('listitem')).toHaveLength(4);

    await user.click(screen.getByRole('button', { name: 'New Note' }));

    const listItems = within(notesRegion).getAllByRole('listitem');
    expect(listItems).toHaveLength(5);

    const firstCard = within(listItems[0]).getByRole('button');
    expect(firstCard).toHaveClass('is-selected');
    expect(firstCard).toHaveTextContent('Untitled Note');

    expect(screen.getByRole('textbox', { name: /note title/i })).toHaveValue('Untitled Note');
    expect(screen.getByRole('textbox', { name: /markdown editor/i })).toHaveValue('');
  });

  it('updates note title, content, and category immutably and handles blank title fallback', async () => {
    const user = userEvent.setup();
    render(<App />);

    const titleInput = screen.getByRole('textbox', { name: /note title/i });
    await user.clear(titleInput);

    const notesRegion = screen.getByRole('region', { name: /notes list/i });
    const firstCard = within(within(notesRegion).getAllByRole('listitem')[0]).getByRole('button');
    expect(firstCard).toHaveTextContent('Untitled Note');

    await user.type(titleInput, 'Architecture Decisions');
    expect(firstCard).toHaveTextContent('Architecture Decisions');

    const editorInput = screen.getByRole('textbox', { name: /markdown editor/i });
    await user.clear(editorInput);
    await user.type(editorInput, 'Updated body content');
    expect(editorInput).toHaveValue('Updated body content');
    expect(firstCard).toHaveTextContent('Updated body content');

    const categorySelect = screen.getByRole('combobox', { name: /note category/i });
    await user.selectOptions(categorySelect, 'cat-engineering');
    expect(categorySelect).toHaveValue('cat-engineering');
    expect(firstCard).toHaveTextContent('Engineering');
  });

  it('confirms deletion via ConfirmDialog, clears selection, and handles deleting the final note', async () => {
    const user = userEvent.setup();
    render(<App />);

    // Cancel deletion keeps the note
    await user.click(screen.getByRole('button', { name: /delete note/i }));
    expect(screen.getByRole('alertdialog')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: /note title/i })).toHaveValue('Welcome to NoteSpace');

    // Confirm deletion removes note and clears selection
    await user.click(screen.getByRole('button', { name: /delete note/i }));
    await user.click(screen.getByRole('button', { name: 'Delete' }));
    expect(screen.getByRole('heading', { name: /no note selected/i })).toBeInTheDocument();

    const notesRegion = screen.getByRole('region', { name: /notes list/i });
    expect(within(notesRegion).getAllByRole('listitem')).toHaveLength(3);

    // Delete remaining 3 active notes one by one until none remain
    for (let i = 0; i < 3; i += 1) {
      const remainingCards = within(notesRegion).getAllByRole('listitem');
      await user.click(within(remainingCards[0]).getByRole('button'));
      await user.click(screen.getByRole('button', { name: /delete note/i }));
      await user.click(screen.getByRole('button', { name: 'Delete' }));
    }

    expect(screen.getByRole('heading', { name: /no notes yet/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /no note selected/i })).toBeInTheDocument();
  });

  it('navigates between notes and switches sidebar views cleanly', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(
      screen.getByRole('button', { name: /React State & Storage Architecture/i })
    );
    expect(screen.getByRole('textbox', { name: /note title/i })).toHaveValue(
      'React State & Storage Architecture'
    );

    const sidebar = screen.getByRole('complementary', { name: /primary sidebar/i });
    await user.click(within(sidebar).getByRole('button', { name: /favorites/i }));
    expect(screen.getByRole('heading', { name: 'Favorites' })).toBeInTheDocument();

    await user.click(within(sidebar).getByRole('button', { name: /archived/i }));
    expect(screen.getByRole('heading', { name: 'Archived' })).toBeInTheDocument();
  });

  it('opens settings modal, switches themes, and toggles mobile sidebar drawer', async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);

    await user.click(screen.getByRole('button', { name: /open settings/i }));
    const settingsDialog = screen.getByRole('dialog', { name: /workspace settings/i });
    await user.click(within(settingsDialog).getByRole('button', { name: 'Dark' }));
    expect(document.documentElement).toHaveAttribute('data-theme', 'dark');
    await user.keyboard('{Escape}');

    const sidebarWrapper = container.querySelector('.sidebar-wrapper');
    const openButtons = screen.getAllByRole('button', { name: /open navigation menu/i });
    await user.click(openButtons[0]);
    expect(sidebarWrapper).toHaveClass('is-open');
    await user.click(screen.getByRole('button', { name: /close navigation menu/i }));
    expect(sidebarWrapper).not.toHaveClass('is-open');
  });

  it('filters notes live by title and content case-insensitively and ignores outer whitespace', async () => {
    const user = userEvent.setup();
    render(<App />);

    const notesRegion = screen.getByRole('region', { name: /notes list/i });
    const searchInput = screen.getByRole('searchbox', { name: /search notes/i });

    // Search by title (uppercase + whitespace)
    await user.type(searchInput, '  ALGORITHMS  ');
    expect(within(notesRegion).getAllByRole('listitem')).toHaveLength(1);
    expect(within(notesRegion).getByText('Algorithms Study Plan — Week 7')).toBeInTheDocument();
    expect(within(notesRegion).getByText('1 result')).toBeInTheDocument();

    // Clear with Escape key inside search bar
    await user.keyboard('{Escape}');
    expect(searchInput).toHaveValue('');
    expect(within(notesRegion).getAllByRole('listitem')).toHaveLength(4);

    // Search by Markdown body content
    await user.type(searchInput, 'kahn');
    expect(within(notesRegion).getAllByRole('listitem')).toHaveLength(1);
    expect(within(notesRegion).getByText('Algorithms Study Plan — Week 7')).toBeInTheDocument();

    // No matches shows empty state and clear button restores notes
    await user.clear(searchInput);
    await user.type(searchInput, 'zzzz-no-such-note');
    expect(within(notesRegion).getByRole('heading', { name: /no matching notes/i })).toBeInTheDocument();
    await user.click(within(notesRegion).getAllByRole('button', { name: 'Clear search' })[0]);
    expect(within(notesRegion).getAllByRole('listitem')).toHaveLength(4);
  });

  it('combines category, navigation view, and search filters accurately', async () => {
    const user = userEvent.setup();
    render(<App />);

    const sidebar = screen.getByRole('complementary', { name: /primary sidebar/i });
    const notesRegion = screen.getByRole('region', { name: /notes list/i });
    const searchInput = screen.getByRole('searchbox', { name: /search notes/i });

    // Select Engineering category (1 active note; archived Q3 retro excluded)
    await user.click(within(sidebar).getByRole('button', { name: /Engineering/i }));
    expect(within(notesRegion).getByRole('heading', { name: 'Engineering' })).toBeInTheDocument();
    expect(within(notesRegion).getAllByRole('listitem')).toHaveLength(1);
    expect(within(notesRegion).getByLabelText('Filtered by Engineering')).toBeInTheDocument();

    // Search for a note that belongs to University — should show 0 results in Engineering
    await user.type(searchInput, 'dijkstra');
    expect(within(notesRegion).getByRole('heading', { name: /no matching notes/i })).toBeInTheDocument();
    expect(
      within(notesRegion).getByText(/no notes in "Engineering" matched "dijkstra"/i)
    ).toBeInTheDocument();

    // Clearing category filter expands the active search across all active notes
    await user.click(within(notesRegion).getByRole('button', { name: 'Clear Engineering filter' }));
    expect(within(notesRegion).getByRole('heading', { name: 'All Notes' })).toBeInTheDocument();
    expect(within(notesRegion).getAllByRole('listitem')).toHaveLength(1);
    expect(within(notesRegion).getByText('Algorithms Study Plan — Week 7')).toBeInTheDocument();

    // Switching to Archived while search is active finds only matching archived notes
    await user.clear(searchInput);
    await user.type(searchInput, 'retrospective');
    expect(within(notesRegion).getByRole('heading', { name: /no matching notes/i })).toBeInTheDocument();
    await user.click(within(sidebar).getByRole('button', { name: /archived/i }));
    expect(within(notesRegion).getAllByRole('listitem')).toHaveLength(1);
    expect(within(notesRegion).getByText('Q3 Sprint Retrospective (Archived)')).toBeInTheDocument();
  });

  it('clears search when creating a new note so the new note stays visible', async () => {
    const user = userEvent.setup();
    render(<App />);

    const notesRegion = screen.getByRole('region', { name: /notes list/i });
    const searchInput = screen.getByRole('searchbox', { name: /search notes/i });

    await user.type(searchInput, 'dijkstra');
    expect(within(notesRegion).getAllByRole('listitem')).toHaveLength(1);

    await user.click(screen.getByRole('button', { name: 'New Note' }));
    expect(searchInput).toHaveValue('');
    const firstCard = within(within(notesRegion).getAllByRole('listitem')[0]).getByRole('button');
    expect(firstCard).toHaveTextContent('Untitled Note');
  });

  it('creates, renames, recolors, and assigns categories across Sidebar, NotesList, and Editor', async () => {
    const user = userEvent.setup();
    render(<App />);

    const sidebar = screen.getByRole('complementary', { name: /primary sidebar/i });
    const categorySelect = screen.getByRole('combobox', { name: /note category/i });

    // Open CategoryManager via "+" button
    await user.click(within(sidebar).getByRole('button', { name: 'Create category' }));
    const dialog = screen.getByRole('dialog', { name: /manage categories/i });

    // Create "Research"
    await user.type(within(dialog).getByRole('textbox', { name: /new category name/i }), 'Research');
    await user.click(within(dialog).getByRole('radio', { name: 'Cyan' }));
    await user.click(within(dialog).getByRole('button', { name: 'Add' }));
    expect(within(dialog).getByText('Research')).toBeInTheDocument();

    // Rename "Personal" -> "Journal"
    await user.click(within(dialog).getByRole('button', { name: 'Edit Personal' }));
    const editInput = within(dialog).getByRole('textbox', { name: /edit category name/i });
    await user.clear(editInput);
    await user.type(editInput, 'Journal');
    await user.click(within(dialog).getByRole('button', { name: 'Save' }));

    await user.click(within(dialog).getByRole('button', { name: 'Done' }));

    // Updated name appears in Sidebar and Editor selector
    expect(within(sidebar).getByRole('button', { name: /Journal/i })).toBeInTheDocument();
    expect(within(sidebar).getByRole('button', { name: /Research/i })).toBeInTheDocument();

    // Assign selected note to the newly created category
    const researchOption = within(categorySelect).getByRole('option', { name: 'Research' });
    await user.selectOptions(categorySelect, researchOption);
    expect(screen.getByRole('combobox', { name: /note category/i })).toHaveDisplayValue('Research');
  });

  it('preserves notes and unassigns categoryId when deleting a filtered category', async () => {
    const user = userEvent.setup();
    render(<App />);

    const sidebar = screen.getByRole('complementary', { name: /primary sidebar/i });
    const notesRegion = screen.getByRole('region', { name: /notes list/i });

    // Filter by Engineering (1 active note; 1 archived note also belongs to Engineering)
    await user.click(within(sidebar).getByRole('button', { name: /Engineering/i }));
    expect(within(notesRegion).getByRole('heading', { name: 'Engineering' })).toBeInTheDocument();
    expect(within(notesRegion).getAllByRole('listitem')).toHaveLength(1);

    // Open CategoryManager and delete Engineering
    await user.click(within(sidebar).getByRole('button', { name: 'Manage categories' }));
    const dialog = screen.getByRole('dialog', { name: /manage categories/i });
    await user.click(within(dialog).getByRole('button', { name: 'Delete Engineering' }));

    // Confirmation dialog warns about both notes (active + archived)
    const confirmDialog = screen.getByRole('alertdialog');
    expect(confirmDialog).toHaveTextContent(/2 notes will be kept and marked as Uncategorized/i);

    // Escape closes ConfirmDialog while leaving CategoryManager open
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    expect(screen.getByRole('dialog', { name: /manage categories/i })).toBeInTheDocument();

    // Delete for real
    await user.click(within(dialog).getByRole('button', { name: 'Delete Engineering' }));
    await user.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Delete' }));
    await user.click(within(dialog).getByRole('button', { name: 'Done' }));

    // Filter cleared back to All Notes; all 4 active notes remain preserved
    expect(within(notesRegion).getByRole('heading', { name: 'All Notes' })).toBeInTheDocument();
    expect(within(notesRegion).getAllByRole('listitem')).toHaveLength(4);
    expect(within(sidebar).queryByRole('button', { name: /Engineering/i })).not.toBeInTheDocument();

    // Note that belonged to Engineering is now Uncategorized in the Editor
    await user.click(
      within(notesRegion).getByRole('button', { name: /React State & Storage Architecture/i })
    );
    expect(screen.getByRole('combobox', { name: /note category/i })).toHaveValue('');
  });

  it('persists notes, categories, and theme preference across simulated browser refresh', async () => {
    const user = userEvent.setup();
    const { unmount } = render(<App />);

    // Create a new note and edit its title & content
    await user.click(screen.getByRole('button', { name: 'New Note' }));
    const titleInput = screen.getByRole('textbox', { name: /note title/i });
    await user.clear(titleInput);
    await user.type(titleInput, 'Persisted Meeting Notes');

    const editorInput = screen.getByRole('textbox', { name: /markdown editor/i });
    await user.type(editorInput, 'Saved across reload');

    // Create a new category and assign it
    const sidebar = screen.getByRole('complementary', { name: /primary sidebar/i });
    await user.click(within(sidebar).getByRole('button', { name: 'Create category' }));
    const catDialog = screen.getByRole('dialog', { name: /manage categories/i });
    await user.type(within(catDialog).getByRole('textbox', { name: /new category name/i }), 'Work');
    await user.click(within(catDialog).getByRole('button', { name: 'Add' }));
    await user.click(within(catDialog).getByRole('button', { name: 'Done' }));

    const categorySelect = screen.getByRole('combobox', { name: /note category/i });
    const workOption = within(categorySelect).getByRole('option', { name: 'Work' });
    await user.selectOptions(categorySelect, workOption);

    // Switch theme to dark
    await user.click(screen.getByRole('button', { name: /open settings/i }));
    const settingsDialog = screen.getByRole('dialog', { name: /workspace settings/i });
    await user.click(within(settingsDialog).getByRole('button', { name: 'Dark' }));
    await user.keyboard('{Escape}');

    // Separate storage keys populated
    expect(window.localStorage.getItem(STORAGE_KEYS.NOTES)).toBeTruthy();
    expect(window.localStorage.getItem(STORAGE_KEYS.CATEGORIES)).toBeTruthy();
    expect(JSON.parse(window.localStorage.getItem(STORAGE_KEYS.PREFERENCES))).toEqual({
      theme: 'dark',
      sortBy: 'updated-desc',
    });

    // Simulate browser refresh by unmounting and mounting fresh App
    unmount();
    document.documentElement.removeAttribute('data-theme');
    render(<App />);

    expect(document.documentElement).toHaveAttribute('data-theme', 'dark');
    expect(screen.getByRole('textbox', { name: /note title/i })).toHaveValue(
      'Persisted Meeting Notes'
    );
    expect(screen.getByRole('textbox', { name: /markdown editor/i })).toHaveValue(
      'Saved across reload'
    );
    expect(screen.getByRole('combobox', { name: /note category/i })).toHaveDisplayValue('Work');
    const refreshedSidebar = screen.getByRole('complementary', { name: /primary sidebar/i });
    expect(within(refreshedSidebar).getByRole('button', { name: /Work/i })).toBeInTheDocument();
  });

  it('recovers from invalid localStorage JSON and surfaces quota errors cleanly', async () => {
    const user = userEvent.setup();
    window.localStorage.setItem(STORAGE_KEYS.NOTES, '{corrupt json');
    window.localStorage.setItem(STORAGE_KEYS.CATEGORIES, 'not-an-array');

    const { unmount } = render(<App />);
    expect(screen.getByRole('textbox', { name: /note title/i })).toHaveValue(
      'Welcome to NoteSpace'
    );
    expect(screen.getByRole('alert')).toBeInTheDocument();
    unmount();

    // Verify quota error surfaces in both alert toast and editor footer
    window.localStorage.clear();
    const quotaError = new Error('Quota exceeded');
    quotaError.name = 'QuotaExceededError';
    vi.spyOn(window.localStorage, 'setItem').mockImplementation(() => {
      throw quotaError;
    });

    render(<App />);
    await user.type(screen.getByRole('textbox', { name: /note title/i }), '!');

    expect(screen.getByRole('alert')).toHaveTextContent(/storage is full/i);
    expect(screen.getByText(/Not saved/i)).toBeInTheDocument();
  });

  it('toggles favorites and archive/restore states and persists them across refresh', async () => {
    const user = userEvent.setup();
    const { unmount } = render(<App />);

    const sidebar = screen.getByRole('complementary', { name: /primary sidebar/i });
    const notesRegion = screen.getByRole('region', { name: /notes list/i });

    // Select Algorithms note (initially not favorite) and star it
    await user.click(
      within(notesRegion).getByRole('button', { name: /Algorithms Study Plan/i })
    );
    const favBtn = screen.getByRole('button', { name: 'Add to favorites' });
    await user.click(favBtn);
    expect(screen.getByRole('button', { name: 'Remove from favorites' })).toHaveAttribute(
      'aria-pressed',
      'true'
    );
    expect(screen.getByRole('status')).toHaveTextContent('Added to favorites');

    // Favorites count increments from 2 -> 3
    expect(within(sidebar).getByRole('button', { name: /favorites/i })).toHaveTextContent('3');

    // Un-star from Favorites view removes it from the list
    await user.click(within(sidebar).getByRole('button', { name: /favorites/i }));
    expect(within(notesRegion).getAllByRole('listitem')).toHaveLength(3);
    await user.click(screen.getByRole('button', { name: 'Remove from favorites' }));
    expect(within(notesRegion).getAllByRole('listitem')).toHaveLength(2);

    // Return to All Notes and archive the first note (Welcome to NoteSpace)
    await user.click(within(sidebar).getByRole('button', { name: /all notes/i }));
    await user.click(
      within(notesRegion).getByRole('button', { name: /Welcome to NoteSpace/i })
    );
    await user.click(screen.getByRole('button', { name: 'Archive note' }));
    expect(within(notesRegion).getAllByRole('listitem')).toHaveLength(3);
    expect(within(notesRegion).queryByText('Welcome to NoteSpace')).not.toBeInTheDocument();
    expect(within(sidebar).getByRole('button', { name: /archived/i })).toHaveTextContent('2');
    // Auto-selects next visible note in editor (Algorithms moved to top when its updatedAt changed)
    expect(screen.getByRole('textbox', { name: /note title/i })).toHaveValue(
      'Algorithms Study Plan — Week 7'
    );

    // Simulate reload and confirm archived state persists
    unmount();
    render(<App />);
    const refreshedSidebar = screen.getByRole('complementary', { name: /primary sidebar/i });
    const refreshedNotes = screen.getByRole('region', { name: /notes list/i });
    expect(within(refreshedNotes).getAllByRole('listitem')).toHaveLength(3);

    // Open Archived view and restore Welcome to NoteSpace
    await user.click(within(refreshedSidebar).getByRole('button', { name: /archived/i }));
    await user.click(
      within(refreshedNotes).getByRole('button', { name: /Welcome to NoteSpace/i })
    );
    await user.click(screen.getByRole('button', { name: 'Restore note' }));
    expect(within(refreshedNotes).getAllByRole('listitem')).toHaveLength(1);

    await user.click(within(refreshedSidebar).getByRole('button', { name: /all notes/i }));
    expect(within(refreshedNotes).getAllByRole('listitem')).toHaveLength(4);
    expect(within(refreshedNotes).getByText('Welcome to NoteSpace')).toBeInTheDocument();
  });

  it('sorts notes across all modes, respects fixed recent order, and persists sort preference', async () => {
    const user = userEvent.setup();
    const { unmount } = render(<App />);

    const notesRegion = screen.getByRole('region', { name: /notes list/i });
    const sortSelect = screen.getByRole('combobox', { name: /sort notes/i });

    const getVisibleTitles = () =>
      within(notesRegion)
        .getAllByRole('listitem')
        .map((item) => item.querySelector('.note-card-title')?.textContent);

    expect(getVisibleTitles()).toEqual([
      'Welcome to NoteSpace',
      'React State & Storage Architecture',
      'Algorithms Study Plan — Week 7',
      'Version 2.0 Feature Backlog',
    ]);

    await user.selectOptions(sortSelect, 'updated-asc');
    expect(getVisibleTitles()).toEqual([
      'Version 2.0 Feature Backlog',
      'Algorithms Study Plan — Week 7',
      'React State & Storage Architecture',
      'Welcome to NoteSpace',
    ]);

    await user.selectOptions(sortSelect, 'created-asc');
    expect(getVisibleTitles()[0]).toBe('Version 2.0 Feature Backlog');

    await user.selectOptions(sortSelect, 'created-desc');
    expect(getVisibleTitles()[0]).toBe('Welcome to NoteSpace');

    await user.selectOptions(sortSelect, 'title-asc');
    expect(getVisibleTitles()).toEqual([
      'Algorithms Study Plan — Week 7',
      'React State & Storage Architecture',
      'Version 2.0 Feature Backlog',
      'Welcome to NoteSpace',
    ]);

    // Recently Updated view always orders by updatedAt descending
    const sidebar = screen.getByRole('complementary', { name: /primary sidebar/i });
    await user.click(within(sidebar).getByRole('button', { name: /recently updated/i }));
    expect(screen.queryByRole('combobox', { name: /sort notes/i })).not.toBeInTheDocument();
    expect(getVisibleTitles()[0]).toBe('Welcome to NoteSpace');

    // Reload preserves title-asc preference in All Notes
    unmount();
    render(<App />);
    const refreshedNotes = screen.getByRole('region', { name: /notes list/i });
    expect(screen.getByRole('combobox', { name: /sort notes/i })).toHaveValue('title-asc');
    expect(
      within(refreshedNotes)
        .getAllByRole('listitem')
        .map((item) => item.querySelector('.note-card-title')?.textContent)[0]
    ).toBe('Algorithms Study Plan — Week 7');
  });

  it('supports keyboard shortcuts, sidebar theme quick-toggle, and shortcuts guide in Settings', async () => {
    const user = userEvent.setup();
    render(<App />);

    // Sidebar quick theme toggle switches light <-> dark
    const sidebar = screen.getByRole('complementary', { name: /primary sidebar/i });
    await user.click(within(sidebar).getByRole('button', { name: 'Switch to dark theme' }));
    expect(document.documentElement).toHaveAttribute('data-theme', 'dark');
    await user.click(within(sidebar).getByRole('button', { name: 'Switch to light theme' }));
    expect(document.documentElement).toHaveAttribute('data-theme', 'light');

    // Settings dialog documents keyboard shortcuts
    await user.click(within(sidebar).getByRole('button', { name: /open settings/i }));
    const settingsDialog = screen.getByRole('dialog', { name: /workspace settings/i });
    expect(within(settingsDialog).getByText('Keyboard Shortcuts')).toBeInTheDocument();
    expect(within(settingsDialog).getByText('Ctrl / Cmd + N')).toBeInTheDocument();
    expect(within(settingsDialog).getByText('Ctrl / Cmd + B')).toBeInTheDocument();

    // Ctrl+N is ignored while a modal is open
    const notesRegion = screen.getByRole('region', { name: /notes list/i });
    await user.keyboard('{Control>}n{/Control}');
    expect(within(notesRegion).getAllByRole('listitem')).toHaveLength(4);

    // Escape closes Settings dialog
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    // Ctrl+F focuses search bar
    const searchInput = screen.getByRole('searchbox', { name: /search notes/i });
    await user.keyboard('{Control>}f{/Control}');
    await waitFor(() => expect(searchInput).toHaveFocus());

    // Ctrl+S triggers save confirmation toast
    await user.keyboard('{Control>}s{/Control}');
    expect(screen.getByRole('status')).toHaveTextContent('All changes saved');

    // Ctrl+N creates a new note
    await user.keyboard('{Control>}n{/Control}');
    expect(within(notesRegion).getAllByRole('listitem')).toHaveLength(5);
    expect(screen.getByRole('textbox', { name: /note title/i })).toHaveValue('Untitled Note');

    // Ctrl+B and Ctrl+I format selected text inside Markdown editor
    const editorInput = screen.getByRole('textbox', { name: /markdown editor/i });
    await user.type(editorInput, 'hello world');
    editorInput.setSelectionRange(0, 5);
    await user.keyboard('{Control>}b{/Control}');
    expect(editorInput).toHaveValue('**hello** world');

    editorInput.setSelectionRange(10, 15);
    await user.keyboard('{Control>}i{/Control}');
    expect(editorInput).toHaveValue('**hello** *world*');
  });
});
