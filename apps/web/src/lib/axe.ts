import { expect } from 'vitest';
import { axe } from 'vitest-axe';

/**
 * Vérifie qu'un rendu ne présente aucune violation axe-core (WCAG 2.x A et AA).
 * En cas d'échec, le message liste les règles violées pour corriger vite.
 */
export async function expectNoAxeViolations(container: Element): Promise<void> {
  const results = await axe(container);
  const summary = results.violations.map((violation) => `${violation.id} : ${violation.help}`);
  expect(summary).toEqual([]);
}
