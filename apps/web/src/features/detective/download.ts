/** Propose le téléchargement d'un texte (procès-verbal) sans serveur ni injection HTML. */
export function downloadText(filename: string, content: string, type = 'text/markdown;charset=utf-8'): void {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.rel = 'noopener';
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

/** Nom de fichier daté, sans caractère problématique : « argus-pv-2026-12-04.md ». */
export function reportFilename(date: Date): string {
  return `argus-pv-${date.toISOString().slice(0, 10)}.md`;
}
