import { PageHeading } from '../../../design/PageHeading';
import { A11ySettingsForm } from '../A11ySettingsForm';
import { selectPreferences, useA11yStore } from '../store';

export default function AccessibilityPage() {
  const state = useA11yStore();
  return (
    <>
      <PageHeading eyebrow="Un musée pour toutes et tous">Accessibilité et réglages</PageHeading>
      <section aria-labelledby="reglages">
        <h2 id="reglages">Vos réglages</h2>
        <p>Ils s’appliquent tout de suite à tout le musée et restent dans votre navigateur.</p>
        <A11ySettingsForm preferences={selectPreferences(state)} onChange={state.update} onReset={state.reset} />
      </section>
    </>
  );
}
