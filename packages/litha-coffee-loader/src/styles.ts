import { LITHA_THEME, THEME_PROPERTIES } from './defaults';
import type { CoffeeLoaderTheme } from './types';

/** `var(--lcl-x, défaut)` : les valeurs définies par la page (ou par `theme`) héritent jusque dans le shadow DOM. */
function themed(key: keyof CoffeeLoaderTheme): string {
  return `var(${THEME_PROPERTIES[key]}, ${LITHA_THEME[key]})`;
}

const primary = themed('primary');
const ink = themed('ink');
const surface = themed('surface');

/** Feuille de style du loader, isolée dans son shadow DOM. */
export const LOADER_CSS = `
:host { all: initial; }
.lcl {
  box-sizing: border-box;
  width: min(92vw, 22rem);
  max-width: 100%;
  max-height: 100%;
  padding: 0;
  border: 0;
  background: transparent;
  color: ${themed('text')};
  overflow: visible;
}
.lcl[data-fallback] { position: fixed; inset: 0; margin: auto; height: fit-content; z-index: 2147483647; }
.lcl[data-inline] { position: static; margin: 0 auto; }
.lcl::backdrop { background: rgb(0 10 10 / 0.6); }
.lcl__card {
  box-sizing: border-box;
  max-height: 96vh;
  overflow: auto;
  padding: clamp(1rem, 5vw, 1.75rem);
  border: 3px solid ${primary};
  border-radius: ${themed('radius')};
  background: ${surface};
  box-shadow: 0 1.5rem 3rem rgb(0 10 10 / 0.35);
  font-family: ${themed('font')};
  line-height: 1.5;
  text-align: center;
}
.lcl__card:focus { outline: none; }
.lcl__title { margin: 0 0 0.75rem; color: ${primary}; font-size: 1.25rem; font-weight: 700; }
.lcl__scene { margin: 0 auto; width: min(100%, 13rem); }
.lcl-machine { display: block; width: 100%; height: auto; }
.lcl__percent { margin: 0.5rem 0 0; font-size: 1.5rem; font-weight: 700; font-variant-numeric: tabular-nums; }
.lcl[data-mode="indeterminate"] .lcl__percent { display: none; }
.lcl__message { margin: 0.25rem 0 0; min-height: 1.5em; }
.lcl__cancel {
  margin-top: 1rem;
  min-height: 2.75rem;
  padding: 0.5rem 1.5rem;
  border: 2px solid ${primary};
  border-radius: 999px;
  background: transparent;
  color: ${primary};
  font: inherit;
  font-weight: 600;
  cursor: pointer;
}
.lcl__cancel:hover { background: ${primary}; color: ${surface}; }
.lcl__cancel:focus-visible { outline: 3px solid ${ink}; outline-offset: 3px; }
.lcl__live {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: -1px;
  padding: 0;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
  border: 0;
}
.lcl-body { fill: ${primary}; }
.lcl-part { fill: ${ink}; }
.lcl-brand { fill: ${surface}; font: 700 22px ${themed('font')}; }
.lcl-brand-sub { fill: ${themed('accent')}; font: 600 7px ${themed('font')}; letter-spacing: 2px; }
.lcl-light { fill: ${themed('highlight')}; animation: lcl-pulse 2s ease-in-out infinite; }
.lcl-glass { fill: rgb(255 255 255 / 0.55); }
.lcl-glass-edge { fill: none; stroke: ${ink}; stroke-width: 2.5; stroke-linejoin: round; }
.lcl-glass-shine { fill: none; stroke: #fff; stroke-width: 3; stroke-linecap: round; opacity: 0.7; }
.lcl-coffee { fill: ${themed('coffee')}; }
.lcl-crema { fill: ${themed('crema')}; }
.lcl-foam { fill: color-mix(in srgb, ${themed('milk')} 80%, ${themed('crema')}); opacity: 0; }
.lcl[data-drink="latte"] .lcl-coffee { fill: color-mix(in srgb, ${themed('coffee')} 45%, ${themed('milk')}); }
.lcl[data-drink="cappuccino"]:not([data-empty]) .lcl-foam,
.lcl[data-drink="latte"]:not([data-empty]) .lcl-foam { opacity: 1; }
.lcl-liquid { transition: transform 0.45s ease-out; }
.lcl[data-mode="indeterminate"] .lcl-liquid { animation: lcl-brew 6s ease-in-out infinite alternate; }
.lcl-stream {
  fill: none;
  stroke: ${themed('coffee')};
  stroke-width: 4;
  stroke-linecap: round;
  stroke-dasharray: 10 6;
  animation: lcl-flow 0.8s linear infinite;
}
.lcl[data-state="done"] .lcl-stream { visibility: hidden; }
.lcl-steam {
  fill: none;
  stroke: ${primary};
  stroke-width: 3;
  stroke-linecap: round;
  opacity: 0;
}
.lcl[data-state="done"] .lcl-steam { animation: lcl-steam 2.4s ease-in-out infinite; }
.lcl[data-state="done"] .lcl-steam--2 { animation-delay: 0.6s; }
.lcl[data-state="done"] .lcl-steam--3 { animation-delay: 1.2s; }
.lcl[data-motion="reduced"] *,
.lcl[data-motion="reduced"] .lcl-liquid { animation: none !important; transition: none !important; }
.lcl[data-motion="reduced"] .lcl-stream { stroke-dasharray: none; }
.lcl[data-motion="reduced"][data-state="done"] .lcl-steam { opacity: 0.6; }
@keyframes lcl-pulse { 50% { opacity: 0.45; } }
@keyframes lcl-flow { to { stroke-dashoffset: -16; } }
@keyframes lcl-brew { from { transform: translateY(-6px); } to { transform: translateY(-46px); } }
@keyframes lcl-steam {
  0% { opacity: 0; transform: translateY(4px); }
  40% { opacity: 0.6; }
  100% { opacity: 0; transform: translateY(-10px); }
}
@media (forced-colors: active) {
  .lcl__card { border-color: CanvasText; }
  .lcl-glass-edge, .lcl-stream { stroke: CanvasText; }
}
`;
