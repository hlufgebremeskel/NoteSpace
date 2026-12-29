import { describe, it, expect, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import CategoryManager from './CategoryManager';

describe('CategoryManager', () => {
  const categories = [
    { id: 'c1', name: 'Engineering', color: '#2563eb', createdAt: '2026-11-01T00:00:00.000Z' },
    { id: 'c2', name: 'University', color: '#7c3aed', createdAt: '2026-11-02T00:00:00.000Z' },
  ];

  it('renders nothing when closed', () => {
    render(
      <CategoryManager
        isOpen={false}
        categories={categories}
        onCreateCategory={vi.fn()}
        onUpdateCategory={vi.fn()}
        onRequestDeleteCategory={vi.fn()}
        onClose={vi.fn()}
      />
    );
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('creates a new category with selected color and blocks duplicate/blank names', async () => {
    const user = userEvent.setup();
    const onCreateCategory = vi.fn();

    render(
      <CategoryManager
        isOpen={true}
        categories={categories}
        totalCategoryCounts={{ c1: 2, c2: 1 }}
        onCreateCategory={onCreateCategory}
        onUpdateCategory={vi.fn()}
        onRequestDeleteCategory={vi.fn()}
        onClose={vi.fn()}
      />
    );

    const nameInput = screen.getByRole('textbox', { name: /new category name/i });
    const addButton = screen.getByRole('button', { name: 'Add' });

    // Empty name blocked
    await user.click(addButton);
    expect(screen.getByRole('alert')).toHaveTextContent(/required/i);
    expect(onCreateCategory).not.toHaveBeenCalled();

    // Case-insensitive trimmed duplicate blocked
    await user.type(nameInput, '  ENGINEERING  ');
    await user.click(addButton);
    expect(screen.getByRole('alert')).toHaveTextContent(/already exists/i);
    expect(onCreateCategory).not.toHaveBeenCalled();

    // Unique name + chosen color succeeds
    await user.clear(nameInput);
    await user.type(nameInput, '  Research  ');
    const colorGroup = screen.getByRole('radiogroup', { name: /new category color/i });
    await user.click(within(colorGroup).getByRole('radio', { name: 'Emerald' }));
    await user.click(addButton);

    expect(onCreateCategory).toHaveBeenCalledWith({
      name: 'Research',
      color: '#059669',
    });
    expect(nameInput).toHaveValue('');
  });

  it('renames and recolors an existing category and prevents colliding with another', async () => {
    const user = userEvent.setup();
    const onUpdateCategory = vi.fn();

    render(
      <CategoryManager
        isOpen={true}
        categories={categories}
        totalCategoryCounts={{ c1: 2, c2: 1 }}
        onCreateCategory={vi.fn()}
        onUpdateCategory={onUpdateCategory}
        onRequestDeleteCategory={vi.fn()}
        onClose={vi.fn()}
      />
    );

    await user.click(screen.getByRole('button', { name: 'Edit Engineering' }));
    const editInput = screen.getByRole('textbox', { name: /edit category name/i });
    expect(editInput).toHaveValue('Engineering');

    // Colliding with University fails
    await user.clear(editInput);
    await user.type(editInput, ' university ');
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(screen.getByRole('alert')).toHaveTextContent(/already exists/i);
    expect(onUpdateCategory).not.toHaveBeenCalled();

    // Valid rename + color change saves
    await user.clear(editInput);
    await user.type(editInput, 'Software');
    const editColorGroup = screen.getByRole('radiogroup', { name: /color for engineering/i });
    await user.click(within(editColorGroup).getByRole('radio', { name: 'Amber' }));
    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(onUpdateCategory).toHaveBeenCalledWith('c1', {
      name: 'Software',
      color: '#d97706',
    });
  });

  it('requests deletion and respects pauseEscape when confirmation dialog is stacked', async () => {
    const user = userEvent.setup();
    const onRequestDeleteCategory = vi.fn();
    const onClose = vi.fn();

    const { rerender } = render(
      <CategoryManager
        isOpen={true}
        categories={categories}
        totalCategoryCounts={{ c1: 2, c2: 1 }}
        pauseEscape={true}
        onCreateCategory={vi.fn()}
        onUpdateCategory={vi.fn()}
        onRequestDeleteCategory={onRequestDeleteCategory}
        onClose={onClose}
      />
    );

    await user.click(screen.getByRole('button', { name: 'Delete Engineering' }));
    expect(onRequestDeleteCategory).toHaveBeenCalledWith(categories[0]);

    await user.keyboard('{Escape}');
    expect(onClose).not.toHaveBeenCalled();

    rerender(
      <CategoryManager
        isOpen={true}
        categories={categories}
        totalCategoryCounts={{ c1: 2, c2: 1 }}
        pauseEscape={false}
        onCreateCategory={vi.fn()}
        onUpdateCategory={vi.fn()}
        onRequestDeleteCategory={onRequestDeleteCategory}
        onClose={onClose}
      />
    );

    await user.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
