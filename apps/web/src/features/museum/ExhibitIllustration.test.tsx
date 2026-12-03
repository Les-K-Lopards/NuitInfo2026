import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { expectNoAxeViolations } from '../../lib/axe';
import { ExhibitIllustration } from './ExhibitIllustration';

describe('ExhibitIllustration', () => {
  it('est une image nommée par son texte alternatif', async () => {
    const { container } = render(
      <ExhibitIllustration
        exhibitId="rosetta"
        motif="orbit"
        alt="Une sonde en orbite autour d’une comète"
        fragile
        className="x"
      />,
    );
    const image = screen.getByRole('img', { name: 'Une sonde en orbite autour d’une comète' });
    expect(image.getAttribute('data-family')).toBe('orbit');
    expect(image.querySelectorAll('circle').length).toBeGreaterThan(0);
    await expectNoAxeViolations(container);
  });

  it('est masquée aux lecteurs d’écran quand elle est décorative', () => {
    const { container } = render(<ExhibitIllustration exhibitId="adn" motif="helix" alt="  " />);
    const svg = container.querySelector('svg');
    expect(svg?.getAttribute('aria-hidden')).toBe('true');
    expect(svg?.getAttribute('role')).toBeNull();
    expect(svg?.querySelectorAll('path').length).toBeGreaterThan(0);
  });
});
