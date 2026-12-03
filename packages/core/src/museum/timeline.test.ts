import { describe, expect, it } from 'vitest';
import { makeExhibit } from './search.fixtures';
import { buildTimeline, eraOfYear, LAST_ARCHIVE_YEAR } from './timeline';

describe('buildTimeline', () => {
  it('regroupe par année croissante et trie les œuvres par titre', () => {
    const timeline = buildTimeline([
      makeExhibit({ id: 'z', year: 2030, era: 'future', title: 'Zénith' }),
      makeExhibit({ id: 'b', year: 2012, title: 'Bêta' }),
      makeExhibit({ id: 'a', year: 2012, title: 'Alpha' }),
      makeExhibit({ id: 'a2', year: 2012, title: 'Alpha' }),
    ]);
    expect(timeline).toEqual([
      { year: 2012, era: 'archive', exhibitIds: ['a', 'a2', 'b'] },
      { year: 2030, era: 'future', exhibitIds: ['z'] },
    ]);
  });

  it('marque une année « future » dès qu’une œuvre est fictive', () => {
    const timeline = buildTimeline([
      makeExhibit({ id: 'r', year: 2026 }),
      makeExhibit({ id: 'f', year: 2026, era: 'future' }),
    ]);
    expect(timeline.map((entry) => entry.era)).toEqual(['future']);
  });

  it('renvoie une frise vide sans œuvre', () => {
    expect(buildTimeline([])).toEqual([]);
  });
});

describe('eraOfYear', () => {
  it.each([
    [2006, 'archive'],
    [LAST_ARCHIVE_YEAR, 'archive'],
    [LAST_ARCHIVE_YEAR + 1, 'future'],
    [2046, 'future'],
  ])('%i → %s', (year, era) => {
    expect(eraOfYear(year)).toBe(era);
  });
});
