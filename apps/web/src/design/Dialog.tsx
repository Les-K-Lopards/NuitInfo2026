import { useEffect, useId, useRef, type ReactNode } from 'react';
import styles from './Dialog.module.css';

export type DialogProps = Readonly<{
  open: boolean;
  /** Appelé sur Échap ou sur le bouton Fermer. */
  onClose: () => void;
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  /** Boutons d'action ; le bouton « Fermer » est toujours présent. */
  actions?: ReactNode;
  closeLabel?: string;
}>;

export function openDialog(dialog: HTMLDialogElement): void {
  if (dialog.open) {
    return;
  }
  if (typeof dialog.showModal === 'function') {
    dialog.showModal();
  } else {
    dialog.setAttribute('open', '');
  }
}

export function closeDialog(dialog: HTMLDialogElement): void {
  if (typeof dialog.close === 'function') {
    dialog.close();
  } else {
    dialog.removeAttribute('open');
  }
}

/**
 * Boîte de dialogue modale accessible, bâtie sur `<dialog>` natif (piège du focus, Échap, inertie du fond).
 * Le focus revient sur l'élément qui l'a ouverte à la fermeture.
 */
export function Dialog({
  open,
  onClose,
  title,
  description,
  children,
  actions,
  closeLabel = 'Fermer',
}: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog || !open) {
      return undefined;
    }
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    openDialog(dialog);
    return () => {
      closeDialog(dialog);
      opener?.focus();
    };
  }, [open]);

  return (
    <dialog
      ref={ref}
      className={styles.dialog}
      aria-labelledby={titleId}
      aria-describedby={description === undefined ? undefined : descriptionId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      {open ? (
        <div className={styles.content}>
          <h2 id={titleId} className={styles.title}>
            {title}
          </h2>
          {description === undefined ? null : (
            <p id={descriptionId} className={styles.description}>
              {description}
            </p>
          )}
          <div className={styles.body}>{children}</div>
          <div className={styles.actions}>
            {actions}
            <button type="button" className={styles.close} onClick={onClose}>
              {closeLabel}
            </button>
          </div>
        </div>
      ) : null}
    </dialog>
  );
}
