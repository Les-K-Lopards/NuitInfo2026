import { buildReport, percent } from '@mnemosyne/core/detective';
import { useEffect, useMemo, useRef } from 'react';
import { usePageTitle } from '../../../lib/usePageTitle';
import { useCasinoStore } from '../../casino/store';
import styles from '../Argus.module.css';
import { AnswerForm } from '../components/AnswerForm';
import { ChatLog } from '../components/ChatLog';
import { QuitPanel } from '../components/QuitPanel';
import { SuspicionGauge } from '../components/SuspicionGauge';
import { VerdictCard } from '../components/VerdictCard';
import { argusCopy } from '../copy';
import { downloadText, reportFilename } from '../download';
import { useInterrogation, type TurnRequester } from '../useInterrogation';

export const VIP_REWARD = 50;

export type ArgusPageProps = Readonly<{ request?: TurnRequester; today?: () => Date; now?: () => number }>;

const newDate = (): Date => new Date();

export default function ArgusPage({ request, today = newDate, now }: ArgusPageProps) {
  const copy = useMemo(() => argusCopy(), []);
  usePageTitle(copy.title);
  const { state, start, submit, quit } = useInterrogation(request);
  const grantVip = useCasinoStore((s) => s.grantVip);
  const earn = useCasinoStore((s) => s.earn);
  const rewarded = useRef(false);
  const { phase, messages, latest } = state;
  const verdict = latest?.verdict;
  const lastArgus = messages.findLast((m) => m.from === 'argus');
  const announcement = lastArgus && latest ? `Argus : ${lastArgus.text} Soupçon : ${percent(latest.probabilityAi)}.` : '';
  const active = phase === 'waiting' || phase === 'asking';

  useEffect(() => {
    if (phase === 'concluded' && verdict?.label === 'humain' && !rewarded.current) {
      rewarded.current = true;
      grantVip();
      earn(VIP_REWARD, 'Argus : humanité reconnue');
    }
    if (phase === 'idle' || phase === 'waiting') rewarded.current = false;
  }, [phase, verdict, grantVip, earn]);

  const exportReport = () => {
    const date = today();
    const markdown = buildReport({
      turns: state.turns,
      evidence: latest?.evidence ?? [],
      probabilityAi: latest?.probabilityAi ?? 0.5,
      ...(verdict ? { verdict } : {}),
      ...(lastArgus && verdict ? { closing: lastArgus.text } : {}),
      date: date.toLocaleDateString('fr-FR', { dateStyle: 'long' }),
    });
    downloadText(reportFilename(date), markdown);
  };

  return (
    <section className={styles.page} aria-labelledby="argus-title">
      <header className={styles.header}>
        <h1 id="argus-title">{copy.title}</h1>
        {active ? (
          <button type="button" className={styles.quit} onClick={quit}>
            {copy.quitButton}
          </button>
        ) : null}
      </header>
      <p className={styles.intro}>{copy.intro}</p>
      <p className={styles.notice}>{copy.privacyNotice}</p>

      <div role="status" aria-live="polite" aria-atomic="true" className={styles.srOnly}>
        {announcement}
      </div>

      {phase === 'idle' ? (
        <button type="button" className={styles.primary} onClick={start}>
          {copy.startButton}
        </button>
      ) : null}

      {phase === 'idle' ? null : (
        <SuspicionGauge label={copy.gaugeLabel} probabilityAi={latest?.probabilityAi ?? 0.5} answers={state.turns.length} />
      )}

      {latest?.source === 'offline' && phase !== 'idle' ? <p className={styles.hint}>{copy.offlineNotice}</p> : null}

      <ChatLog messages={messages} />

      {active ? <AnswerForm copy={copy} questionKey={messages.length} busy={phase === 'waiting'} onSubmit={submit} now={now} /> : null}

      {phase === 'concluded' && verdict ? <VerdictCard verdict={verdict} copy={copy} onExport={exportReport} onRestart={start} /> : null}

      {phase === 'quit' ? <QuitPanel copy={copy} canExport={state.turns.length > 0} onExport={exportReport} onRestart={start} /> : null}
    </section>
  );
}
