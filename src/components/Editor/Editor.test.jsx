import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Editor from './Editor';

describe('Editor - Phase 5 Markdown Editor & Preview', () => {
  const sampleNote = {
    id: 'note-1',
    title: 'Design Notes',
    content: '# Hello World',
    categoryId: null,
    createdAt: '2026-11-09T10:00:00.000Z',
    updatedAt: '2026-11-09T10:00:00.000Z',
    isFavorite: false,
    isArchived: false,
  };

  it('renders empty state when no note is selected', () => {
    render(<Editor note={null} />);
    expect(screen.getByRole('heading', { name: /no note selected/i })).toBeInTheDocument();
  });

  it('renders live GFM preview in split mode and switches between Edit and Preview tabs', async () => {
    const user = userEvent.setup();
    render(<Editor note={sampleNote} onChangeTitle={vi.fn()} onChangeContent={vi.fn()} />);

    expect(screen.getByRole('textbox', { name: /note title/i })).toHaveValue('Design Notes');
    expect(screen.getByRole('textbox', { name: /markdown editor/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'Hello World' })).toBeInTheDocument();
    expect(screen.getByText('3 words')).toBeInTheDocument();
    expect(screen.getByText('13 characters')).toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: /preview/i }));
    expect(screen.queryByRole('textbox', { name: /markdown editor/i })).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'Hello World' })).toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: /edit/i }));
    expect(screen.getByRole('textbox', { name: /markdown editor/i })).toBeInTheDocument();
  });

  it('applies toolbar formatting to selected text via textarea ref', async () => {
    const user = userEvent.setup();
    const onChangeContent = vi.fn();

    render(
      <Editor
        note={{ ...sampleNote, content: 'Hello World' }}
        onChangeTitle={vi.fn()}
        onChangeContent={onChangeContent}
      />
    );

    const textarea = screen.getByRole('textbox', { name: /markdown editor/i });
    textarea.focus();
    textarea.setSelectionRange(6, 11);

    await user.click(screen.getByRole('button', { name: 'Bold (Ctrl+B)' }));
    expect(onChangeContent).toHaveBeenCalledWith('Hello **World**');
  });

  it('supports Ctrl+B and Ctrl+I formatting inside the Markdown textarea only', async () => {
    const user = userEvent.setup();
    const onChangeContent = vi.fn();

    const { rerender } = render(
      <Editor
        note={{ ...sampleNote, content: 'Hello World' }}
        onChangeTitle={vi.fn()}
        onChangeContent={onChangeContent}
      />
    );

    const textarea = screen.getByRole('textbox', { name: /markdown editor/i });
    textarea.focus();
    textarea.setSelectionRange(6, 11);

    await user.keyboard('{Control>}b{/Control}');
    expect(onChangeContent).toHaveBeenLastCalledWith('Hello **World**');

    textarea.setSelectionRange(0, 5);
    await user.keyboard('{Control>}i{/Control}');
    expect(onChangeContent).toHaveBeenLastCalledWith('*Hello* World');

    // Focusing title input must NOT trigger Markdown bold/italic formatting
    onChangeContent.mockClear();
    const titleInput = screen.getByRole('textbox', { name: /note title/i });
    titleInput.focus();
    await user.keyboard('{Control>}b{/Control}');
    expect(onChangeContent).not.toHaveBeenCalled();

    // Read-only editor ignores Ctrl+B
    rerender(
      <Editor
        note={{ ...sampleNote, content: 'Hello World' }}
        readOnly
        onChangeTitle={vi.fn()}
        onChangeContent={onChangeContent}
      />
    );
    const readonlyTextarea = screen.getByRole('textbox', { name: /markdown editor/i });
    readonlyTextarea.focus();
    readonlyTextarea.setSelectionRange(0, 5);
    await user.keyboard('{Control>}b{/Control}');
    expect(onChangeContent).not.toHaveBeenCalled();
  });

  it('reflects favorite and archived states on header action buttons', async () => {
    const user = userEvent.setup();
    const onToggleFavorite = vi.fn();
    const onToggleArchive = vi.fn();

    render(
      <Editor
        note={{ ...sampleNote, isFavorite: true, isArchived: true }}
        onToggleFavorite={onToggleFavorite}
        onToggleArchive={onToggleArchive}
      />
    );

    const favButton = screen.getByRole('button', { name: 'Remove from favorites' });
    expect(favButton).toHaveAttribute('aria-pressed', 'true');
    expect(favButton).toHaveClass('is-active');
    await user.click(favButton);
    expect(onToggleFavorite).toHaveBeenCalledTimes(1);

    const restoreButton = screen.getByRole('button', { name: 'Restore note' });
    expect(restoreButton).toHaveClass('is-active');
    await user.click(restoreButton);
    expect(onToggleArchive).toHaveBeenCalledTimes(1);
  });
});
