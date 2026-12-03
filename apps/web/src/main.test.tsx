import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

describe('main', () => {
  it('monte l’application dans #root', async () => {
    const root = document.createElement('div');
    root.id = 'root';
    document.body.append(root);
    await import('./main');
    expect(await screen.findByRole('heading', { level: 1 })).toBeInTheDocument();
    root.remove();
  });
});
