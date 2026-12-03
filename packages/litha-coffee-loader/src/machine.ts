import { svg } from './dom';

/** Hauteur intérieure du verre, en unités du `viewBox`. */
export const GLASS_HEIGHT = 68;

const GLASS_PATH = 'M72 112 L128 112 L122 180 L78 180 Z';

/** Parties de la machine que le loader anime. */
export interface MachineParts {
  root: SVGElement;
  liquid: SVGElement;
}

function steam(doc: Document, x: number, index: number): SVGElement {
  return svg(doc, 'path', {
    class: `lcl-steam lcl-steam--${index}`,
    d: `M${x} 108 q-4 -5 0 -10 q4 -5 0 -10`,
  });
}

/**
 * Dessine la machine Litha Espresso : tête verte au logo, groupe, coulée de café,
 * verre qui se remplit (café, crème, mousse), vapeur, égouttoir.
 * L'ensemble est décoratif (`aria-hidden`) : la progression est portée par le `progressbar`.
 */
export function createMachine(doc: Document, clipId: string): MachineParts {
  const liquid = svg(doc, 'g', { class: 'lcl-liquid' }, [
    svg(doc, 'rect', { class: 'lcl-coffee', x: '60', y: '180', width: '80', height: `${GLASS_HEIGHT + 4}` }),
    svg(doc, 'rect', { class: 'lcl-crema', x: '60', y: '180', width: '80', height: '4' }),
    svg(doc, 'rect', { class: 'lcl-foam', x: '60', y: '172', width: '80', height: '8' }),
  ]);

  const root = svg(
    doc,
    'svg',
    {
      class: 'lcl-machine',
      viewBox: '0 0 200 212',
      'aria-hidden': 'true',
      focusable: 'false',
    },
    [
      svg(doc, 'defs', {}, [svg(doc, 'clipPath', { id: clipId }, [svg(doc, 'path', { d: GLASS_PATH })])]),
      svg(doc, 'rect', { class: 'lcl-body', x: '146', y: '60', width: '26', height: '126', rx: '6' }),
      svg(doc, 'rect', { class: 'lcl-body', x: '24', y: '14', width: '152', height: '52', rx: '14' }),
      svg(doc, 'text', { class: 'lcl-brand', x: '92', y: '44', 'text-anchor': 'middle' }, ['litha']),
      svg(doc, 'text', { class: 'lcl-brand-sub', x: '92', y: '56', 'text-anchor': 'middle' }, ['ESPRESSO']),
      svg(doc, 'circle', { class: 'lcl-light', cx: '156', cy: '30', r: '5' }),
      svg(doc, 'rect', { class: 'lcl-part', x: '82', y: '64', width: '36', height: '12', rx: '3' }),
      svg(doc, 'rect', { class: 'lcl-part', x: '94', y: '74', width: '12', height: '10', rx: '2' }),
      svg(doc, 'path', { class: 'lcl-stream', d: 'M100 84 L100 180' }),
      svg(doc, 'path', { class: 'lcl-glass', d: GLASS_PATH }),
      svg(doc, 'g', { 'clip-path': `url(#${clipId})` }, [liquid]),
      svg(doc, 'path', { class: 'lcl-glass-edge', d: GLASS_PATH }),
      svg(doc, 'path', { class: 'lcl-glass-shine', d: 'M80 118 L84 172' }),
      steam(doc, 90, 1),
      steam(doc, 100, 2),
      steam(doc, 110, 3),
      svg(doc, 'rect', { class: 'lcl-part', x: '24', y: '182', width: '152', height: '12', rx: '5' }),
      svg(doc, 'rect', { class: 'lcl-body', x: '16', y: '194', width: '168', height: '12', rx: '6' }),
    ],
  );

  return { root, liquid };
}
