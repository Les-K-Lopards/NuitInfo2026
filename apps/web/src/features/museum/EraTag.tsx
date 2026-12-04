import type { Era } from '@mnemosyne/core/museum';
import { Tag } from '../../design/Tag';

/** Étiquette d'époque : la fiction n'est jamais présentée comme un fait réel. */
export function EraTag({ era }: Readonly<{ era: Era }>) {
  return era === 'archive' ? (
    <Tag tone="archive" icon="✔">
      Fait réel
    </Tag>
  ) : (
    <Tag tone="future" icon="✨">
      Imaginé
    </Tag>
  );
}
