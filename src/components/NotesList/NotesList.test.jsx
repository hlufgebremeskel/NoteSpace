import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import NotesList from './NotesList';

describe('NotesList', () => {
  it('renders empty state when search has no matching notes and clears on click', async () => {
    const user = userEvent.setup();
    const onClearSearch = vi.fn();

    render(
      <NotesList
        heading="All Notes"
        activeNav="all"
        notes={[]}
        searchQuery="architecture"
        onSearchChange={vi.fn()}
        onClearSearch={onClearSearch}
      />
    );

    expect(screen.getByRole('heading', { name: /no matching notes/i })).toBeInTheDocument();
    expect(screen.getByText('0 results')).toBeInTheDocument();
    const clearButtons = screen.getAllByRole('button', { name: 'Clear search' });
    expect(clearButtons).toHaveLength(2);

    await user.click(clearButtons[0]);
    expect(onClearSearch).toHaveBeenCalledTimes(1);
  });

  it('displays active category filter chip, combined search empty state, and clears category', async () => {
    const user = userEvent.setup();
    const onClearCategory = vi.fn();
    const category = { id: 'cat-eng', name: 'Engineering', color: '#2563eb' };

    const { rerender } = render(
      <NotesList
        heading="Engineering"
        activeNav="all"
        notes={[]}
        selectedCategory={category}
        searchQuery=""
        onSearchChange={vi.fn()}
        onClearSearch={vi.fn()}
        onClearCategory={onClearCategory}
      />
    );

    expect(screen.getByRole('heading', { name: 'No notes in Engineering' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Clear Engineering filter' }));
    expect(onClearCategory).toHaveBeenCalledTimes(1);

    rerender(
      <NotesList
        heading="Engineering"
        activeNav="all"
        notes={[]}
        selectedCategory={category}
        searchQuery="dijkstra"
        onSearchChange={vi.fn()}
        onClearSearch={vi.fn()}
        onClearCategory={onClearCategory}
      />
    );

    expect(
      screen.getByText(/no notes in "Engineering" matched "dijkstra"/i)
    ).toBeInTheDocument();
  });
});
