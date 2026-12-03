import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import { expectNoAxeViolations } from '../lib/axe';
import {
  Button,
  ButtonLink,
  buttonClassName,
  Card,
  LiveRegion,
  SkipLink,
  Tag,
  VisuallyHidden,
} from './index';

describe('Button', () => {
  it('est un bouton de type button par défaut et réagit au clic', async () => {
    const onClick = vi.fn();
    render(
      <Button onClick={onClick} icon="★">
        Tourner la roue
      </Button>,
    );
    const button = screen.getByRole('button', { name: 'Tourner la roue' });
    expect(button.getAttribute('type')).toBe('button');
    await userEvent.click(button);
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('accepte variante, taille et classe supplémentaire', () => {
    expect(buttonClassName('ghost', 'lg', 'extra').split(' ')).toContain('extra');
    expect(buttonClassName()).not.toContain('undefined');
  });
});

describe('ButtonLink', () => {
  it('rend un lien de navigation', async () => {
    const { container } = render(
      <MemoryRouter>
        <ButtonLink to="/salles" variant="secondary" icon="→">
          Visiter les salles
        </ButtonLink>
        <ButtonLink to="/frise">Frise</ButtonLink>
      </MemoryRouter>,
    );
    expect(screen.getByRole('link', { name: 'Visiter les salles' }).getAttribute('href')).toBe(
      '/salles',
    );
    await expectNoAxeViolations(container);
  });
});

describe('SkipLink et VisuallyHidden', () => {
  it('pointe vers le contenu principal', async () => {
    const { container } = render(
      <>
        <SkipLink />
        <SkipLink targetId="frise">Aller à la frise</SkipLink>
        <main id="contenu">
          <VisuallyHidden as="div">Titre caché</VisuallyHidden>
          <VisuallyHidden>texte caché</VisuallyHidden>
        </main>
      </>,
    );
    expect(screen.getByRole('link', { name: 'Aller au contenu' }).getAttribute('href')).toBe(
      '#contenu',
    );
    expect(screen.getByRole('link', { name: 'Aller à la frise' }).getAttribute('href')).toBe(
      '#frise',
    );
    expect(screen.getByText('Titre caché').tagName).toBe('DIV');
    await expectNoAxeViolations(container);
  });
});

describe('LiveRegion', () => {
  it.each([
    ['polite', 'status'],
    ['assertive', 'alert'],
  ] as const)('%s → rôle %s', (politeness, role) => {
    render(
      <LiveRegion
        message="La roue s'arrête sur Espace"
        politeness={politeness}
        visible
        className="x"
      />,
    );
    const region = screen.getByRole(role);
    expect(region.textContent).toBe("La roue s'arrête sur Espace");
    expect(region.getAttribute('aria-live')).toBe(politeness);
  });

  it('est masquée visuellement par défaut', () => {
    render(<LiveRegion message="" />);
    expect(screen.getByRole('status').className).not.toBe('');
  });
});

describe('Tag et Card', () => {
  it('affiche une carte complète sans violation', async () => {
    const { container } = render(
      <Card
        title="Rosetta et Philae"
        headingLevel={3}
        eyebrow="2014 · Espace"
        media={<svg aria-hidden="true" />}
        footer={
          <>
            <Tag tone="archive" icon="📜">
              Archive
            </Tag>
            <Tag>Sans ton</Tag>
          </>
        }
        interactive
        className="extra"
      >
        <p>Une sonde se pose sur une comète.</p>
      </Card>,
    );
    expect(screen.getByRole('heading', { level: 3, name: 'Rosetta et Philae' })).toBeTruthy();
    expect(screen.getByRole('article')).toBeTruthy();
    await expectNoAxeViolations(container);
  });

  it('se contente du strict minimum', () => {
    render(
      <Card as="section">
        <p>Contenu seul</p>
      </Card>,
    );
    expect(screen.queryByRole('heading')).toBeNull();
    expect(screen.getByText('Contenu seul')).toBeTruthy();
  });
});
