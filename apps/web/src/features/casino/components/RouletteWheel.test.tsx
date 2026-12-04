import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { RouletteWheel, splitLabel } from './RouletteWheel';

describe('splitLabel', () => {
  it.each([
    ['Santé & Vivant', ['Santé &', 'Vivant']],
    ['Cabinet des Curiosités', ['Cabinet des', 'Curiosités']],
    ['Numérique & IA', ['Numérique', '& IA']],
    ['404', ['404']],
    ['Anticonstitutionnellement', ['Anticonstitutionnellement']],
  ])('coupe « %s » en lignes courtes', (label, expected) => {
    expect(splitLabel(label)).toEqual(expected);
  });
});

describe('RouletteWheel', () => {
  it('pose chaque nom le long du rayon, sur une ou deux lignes', () => {
    const { container } = render(
      <RouletteWheel
        slices={[
          { id: 'a', label: 'Cabinet des Curiosités', probability: 0.5 },
          { id: 'b', label: 'Espace', probability: 0.5 },
        ]}
        rotationDeg={0}
        reducedMotion
      />,
    );
    const labels = [...container.querySelectorAll('text')];
    expect(labels.map((text) => [...text.querySelectorAll('tspan')].map((t) => t.textContent))).toEqual([
      ['Cabinet des', 'Curiosités'],
      ['Espace'],
    ]);
    expect(labels[0].getAttribute('transform')).toMatch(/^translate\(60\.000 -0\.000\) rotate\(0\.000\)$/);
    expect(labels[1].getAttribute('transform')).toMatch(/rotate\(360\.000\)$/);
  });
});
