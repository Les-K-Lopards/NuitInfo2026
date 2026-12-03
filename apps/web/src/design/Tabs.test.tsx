import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { expectNoAxeViolations } from '../lib/axe';
import { nextTabIndex, Tabs } from './Tabs';

const TABS = [
  { id: 'resume', label: 'Résumé', content: <p>Le résumé</p> },
  { id: 'histoire', label: 'Histoire', content: <p>L’histoire</p> },
  { id: 'falc', label: 'Facile à lire', content: <p>Texte facile</p> },
];

const selectedTab = () =>
  screen.getAllByRole('tab').find((tab) => tab.getAttribute('aria-selected') === 'true');

describe('nextTabIndex', () => {
  it.each([
    ['ArrowRight', 2, 0],
    ['ArrowLeft', 0, 2],
    ['Home', 2, 0],
    ['End', 0, 2],
    ['Enter', 1, undefined],
  ])('%s depuis %i → %s', (key, current, expected) => {
    expect(nextTabIndex(key, current, 3)).toBe(expected);
  });
});

describe('Tabs', () => {
  it('suit le motif WAI-ARIA au clavier et à la souris', async () => {
    const onChange = vi.fn();
    const { container } = render(<Tabs label="Cartel" tabs={TABS} onChange={onChange} />);
    expect(selectedTab()?.textContent).toBe('Résumé');
    expect(screen.getByRole('tabpanel').textContent).toBe('Le résumé');
    await expectNoAxeViolations(container);

    await userEvent.tab();
    await userEvent.keyboard('{ArrowRight}');
    expect(selectedTab()?.textContent).toBe('Histoire');
    expect(document.activeElement).toBe(selectedTab());
    await userEvent.keyboard('{End}');
    expect(selectedTab()?.textContent).toBe('Facile à lire');
    await userEvent.keyboard('{a}');
    expect(selectedTab()?.textContent).toBe('Facile à lire');

    await userEvent.click(screen.getByRole('tab', { name: 'Résumé' }));
    expect(onChange).toHaveBeenLastCalledWith('resume');
    expect(screen.getByRole('tabpanel').textContent).toBe('Le résumé');
  });

  it('ouvre l’onglet demandé, ou le premier si l’identifiant est inconnu', () => {
    const { unmount } = render(<Tabs label="Cartel" tabs={TABS} defaultTabId="falc" />);
    expect(selectedTab()?.textContent).toBe('Facile à lire');
    unmount();
    render(<Tabs label="Cartel" tabs={TABS} defaultTabId="inconnu" />);
    expect(selectedTab()?.textContent).toBe('Résumé');
  });
});
