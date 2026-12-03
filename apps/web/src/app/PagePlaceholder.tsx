interface PagePlaceholderProps {
  title: string;
}

/** Page provisoire du scaffold, remplacée par chaque feature. */
export function PagePlaceholder({ title }: Readonly<PagePlaceholderProps>) {
  return (
    <section aria-labelledby="titre-page">
      <h1 id="titre-page">{title}</h1>
      <p>Cet espace du musée ouvre très bientôt.</p>
    </section>
  );
}
