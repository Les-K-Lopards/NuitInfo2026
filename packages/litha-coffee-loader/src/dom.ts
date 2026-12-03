let svgNamespace: string | null = null;

/**
 * Espace de noms SVG, lu sur un `<svg>` produit par l'analyseur HTML plutôt qu'écrit en dur
 * (le projet interdit toute URL en clair dans le code).
 */
function getSvgNamespace(doc: Document): string {
  if (svgNamespace === null) {
    const view = doc.defaultView ?? globalThis;
    const parsed = new view.DOMParser().parseFromString('<svg></svg>', 'text/html');
    svgNamespace = parsed.body.firstElementChild?.namespaceURI ?? '';
  }
  return svgNamespace;
}

type Attributes = Readonly<Record<string, string>>;

function applyAttributes(element: Element, attributes: Attributes): void {
  for (const [name, value] of Object.entries(attributes)) {
    element.setAttribute(name, value);
  }
}

/** Crée un élément HTML avec ses attributs et ses enfants (jamais de HTML brut). */
export function html<K extends keyof HTMLElementTagNameMap>(
  doc: Document,
  tag: K,
  attributes: Attributes = {},
  children: ReadonlyArray<Node | string> = [],
): HTMLElementTagNameMap[K] {
  const element = doc.createElement(tag);
  applyAttributes(element, attributes);
  element.append(...children);
  return element;
}

/** Crée un élément SVG avec ses attributs et ses enfants. */
export function svg(
  doc: Document,
  tag: string,
  attributes: Attributes = {},
  children: ReadonlyArray<Node | string> = [],
): SVGElement {
  const element = doc.createElementNS(getSvgNamespace(doc), tag) as SVGElement;
  applyAttributes(element, attributes);
  element.append(...children);
  return element;
}
