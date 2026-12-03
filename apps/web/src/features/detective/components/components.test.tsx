import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { DEFAULT_ARGUS_COPY } from '../copy';
import { routes } from '../routes';
import { AnswerForm } from './AnswerForm';
import { SuspicionGauge } from './SuspicionGauge';
import { VerdictCard } from './VerdictCard';

describe('SuspicionGauge', () => {
  it.each([
    [0.9, 'presque sûr'],
    [0.6, 'fronce les sourcils'],
    [0.5, 'ne sait pas encore'],
    [0.3, 'se détend'],
    [0.1, 'très humain'],
  ])('à %d, dit que « %s »', (p, mood) => {
    render(<SuspicionGauge label="Soupçon" probabilityAi={p} answers={3} />);
    expect(screen.getByText(new RegExp(mood))).toHaveTextContent('Réponses : 3 sur 5 à 8.');
  });
});

describe('VerdictCard', () => {
  it('avoue son indécision sans statut VIP', () => {
    const onExport = vi.fn();
    const verdict = { label: 'indecis' as const, probabilityAi: 0.5, reasons: ['r1'], limits: ['l1'] };
    render(<VerdictCard verdict={verdict} copy={DEFAULT_ARGUS_COPY} onExport={onExport} onRestart={vi.fn()} />);
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('Verdict d’Argus : Indécis');
    expect(screen.queryByText(/VIP/)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Télécharger/ }));
    expect(onExport).toHaveBeenCalledTimes(1);
  });
});

describe('AnswerForm', () => {
  it('mesure collages, départs d’onglet et aide technique, sans garder les touches', () => {
    const onSubmit = vi.fn();
    let t = 0;
    render(<AnswerForm copy={DEFAULT_ARGUS_COPY} questionKey={1} busy={false} onSubmit={onSubmit} now={() => (t += 1000)} />);
    const box = screen.getByLabelText('Votre réponse');
    fireEvent.paste(box, { clipboardData: { getData: () => 'texte collé' } });
    Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
    Object.defineProperty(document, 'visibilityState', { value: 'visible', configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
    fireEvent.click(screen.getByLabelText(/aide technique/));
    fireEvent.change(box, { target: { value: 'texte collé' } });
    fireEvent.click(screen.getByRole('button', { name: 'Répondre' }));
    expect(onSubmit).toHaveBeenCalledWith('texte collé', expect.objectContaining({ pastes: 1, pastedChars: 11, tabSwitches: 1, assistiveTech: true, keystrokes: 0 }));
    expect(box).toHaveValue('');
  });

  it('n’envoie rien pendant qu’Argus réfléchit', () => {
    const onSubmit = vi.fn();
    render(<AnswerForm copy={DEFAULT_ARGUS_COPY} questionKey={1} busy onSubmit={onSubmit} />);
    fireEvent.change(screen.getByLabelText('Votre réponse'), { target: { value: 'vite' } });
    fireEvent.click(screen.getByRole('button', { name: 'Argus réfléchit…' }));
    expect(onSubmit).not.toHaveBeenCalled();
  });
});

describe('routes', () => {
  it('charge la page /argus à la demande', async () => {
    const [route] = routes;
    expect(route?.path).toBe('argus');
    const lazy = route?.lazy;
    expect(typeof lazy).toBe('function');
    const loaded = typeof lazy === 'function' ? await lazy() : undefined;
    expect(loaded).toHaveProperty('Component');
  });
});
