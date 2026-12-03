import type { Era } from '@mnemosyne/core/museum';
import { Tag } from '../../design/Tag';

/** Libellé d'ère : la fiction n'est jamais présentée comme un fait réel. */
export function EraTag({ era, year }: Readonly<{ era: Era; year: number }>) {
  return era === 'archive' ? (
    <Tag tone="archive" icon="📜">
      Archive {year} · fait réel
    </Tag>
  ) : (
    <Tag tone="future" icon="✨">
      Souvenir du futur {year} · fiction
    </Tag>
  );
}
