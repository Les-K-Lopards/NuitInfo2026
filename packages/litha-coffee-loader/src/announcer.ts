/**
 * Région live polie dont les annonces sont espacées d'au moins `interval` ms :
 * un lecteur d'écran n'est jamais submergé, et seule la dernière annonce en attente est lue.
 */
export class Announcer {
  private lastAt = Number.NEGATIVE_INFINITY;
  private pending: string | null = null;
  private timer: ReturnType<typeof setTimeout> | null = null;

  constructor(
    private readonly region: HTMLElement,
    private readonly interval: number,
    private readonly now: () => number = () => Date.now(),
  ) {}

  /** Annonce `text`, tout de suite si possible, sinon dès que l'intervalle est écoulé. */
  say(text: string): void {
    const wait = this.lastAt + this.interval - this.now();
    if (wait <= 0 && this.timer === null) {
      this.write(text);
      return;
    }
    this.pending = text;
    this.timer ??= setTimeout(() => this.flush(), Math.max(wait, 0));
  }

  /** Annonce `text` sans attendre (fin de chargement, annulation). */
  sayNow(text: string): void {
    this.cancel();
    this.write(text);
  }

  /** Oublie l'annonce en attente et vide la région. */
  reset(): void {
    this.cancel();
    this.region.textContent = '';
    this.lastAt = Number.NEGATIVE_INFINITY;
  }

  private flush(): void {
    this.timer = null;
    const text = this.pending;
    this.pending = null;
    if (text !== null) {
      this.write(text);
    }
  }

  private cancel(): void {
    if (this.timer !== null) {
      clearTimeout(this.timer);
      this.timer = null;
    }
    this.pending = null;
  }

  private write(text: string): void {
    this.region.textContent = text;
    this.lastAt = this.now();
  }
}
