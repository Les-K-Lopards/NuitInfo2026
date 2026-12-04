import { render, screen } from '@testing-library/react';
import { axe } from 'vitest-axe';
import { describe, expect, it } from 'vitest';
import { TableScroll } from './TableScroll';

describe('TableScroll', () => {
  it('donne une zone nommée, défilable et atteignable au clavier', async () => {
    const { container } = render(
      <TableScroll label="Table des cotes">
        <table>
          <caption>Table des cotes</caption>
          <thead>
            <tr>
              <th scope="col">Mise</th>
            </tr>
          </thead>
        </table>
      </TableScroll>,
    );
    const region = screen.getByRole('region', { name: 'Table des cotes' });
    expect(region).toHaveAttribute('tabindex', '0');
    expect(region).toContainElement(screen.getByRole('table'));
    expect(await axe(container)).toHaveNoViolations();
  });
});
