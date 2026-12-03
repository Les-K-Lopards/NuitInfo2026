import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { expectNoAxeViolations } from '../lib/axe';
import { closeDialog, Dialog, openDialog } from './Dialog';

function Harness({ onClose }: Readonly<{ onClose?: () => void }>) {
  const [open, setOpen] = useState(false);
  const close = () => {
    onClose?.();
    setOpen(false);
  };
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Ouvrir
      </button>
      <Dialog
        open={open}
        onClose={close}
        title="Règles du jeu"
        description="Aucun argent réel."
        actions={<span>Action</span>}
      >
        <p>Les jetons ne s'achètent pas.</p>
      </Dialog>
    </>
  );
}

describe('Dialog', () => {
  it('s’ouvre, se ferme et rend le focus au déclencheur', async () => {
    const onClose = vi.fn();
    const { container } = render(<Harness onClose={onClose} />);
    const opener = screen.getByRole('button', { name: 'Ouvrir' });
    expect(screen.queryByRole('heading', { name: 'Règles du jeu' })).toBeNull();

    await userEvent.click(opener);
    expect(screen.getByRole('heading', { name: 'Règles du jeu' })).toBeTruthy();
    expect(screen.getByText('Aucun argent réel.')).toBeTruthy();
    await expectNoAxeViolations(container);

    await userEvent.click(screen.getByRole('button', { name: 'Fermer' }));
    expect(onClose).toHaveBeenCalledOnce();
    expect(screen.queryByRole('heading', { name: 'Règles du jeu' })).toBeNull();
    expect(document.activeElement).toBe(opener);
  });

  it('se ferme sur Échap (événement cancel)', async () => {
    const onClose = vi.fn();
    const { container } = render(<Harness onClose={onClose} />);
    await userEvent.click(screen.getByRole('button', { name: 'Ouvrir' }));
    const dialog = container.querySelector('dialog');
    expect(dialog).not.toBeNull();
    if (dialog) {
      fireEvent(dialog, new Event('cancel', { cancelable: true }));
    }
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('ouvre et ferme sans showModal ni close (navigateurs anciens)', () => {
    const legacy = document.createElement('div') as unknown as HTMLDialogElement;
    openDialog(legacy);
    expect(legacy.hasAttribute('open')).toBe(true);
    closeDialog(legacy);
    expect(legacy.hasAttribute('open')).toBe(false);
  });
});
