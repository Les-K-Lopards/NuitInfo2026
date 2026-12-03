import {
  assess,
  heuristicEvidence,
  offlineLine,
  toEvidence,
  VERDICT_LINES,
  type Assessment,
  type Evidence,
  type TurnRequest,
  type TurnResponse,
} from '@mnemosyne/core/detective';
import type { LlmClient } from '../../llm';
import { toPlainText } from '../../security/text';
import { ARGUS_FEATURE, ARGUS_SYSTEM, buildDossier } from './persona';
import { judgeOutputSchema, type JudgeOutput } from './schemas';

/** Un avis du juge LLM ne pèse pas plus qu'un indice fort du moteur… */
export const LLM_EVIDENCE_CAP = 1;
/** … et l'ensemble de ses avis reste minoritaire face aux mesures. */
export const LLM_TOTAL_CAP = 2;

const clamp = (value: number, limit: number): number => Math.max(-limit, Math.min(limit, value));

/** Convertit les avis du juge en indices plafonnés, rattachés à la réponse qu'ils citent. */
export function judgeEvidence(output: JudgeOutput, answers: number): Evidence[] {
  const items = output.evidence.filter((e) => e.turn <= answers);
  const weights = items.map((e) => clamp(e.weight, LLM_EVIDENCE_CAP));
  const total = Math.abs(weights.reduce((a, b) => a + b, 0));
  const scale = total > LLM_TOTAL_CAP ? LLM_TOTAL_CAP / total : 1;
  return items.map((e, i) =>
    toEvidence(
      {
        key: `juge-${i + 1}`,
        weight: Math.round((weights[i] ?? 0) * scale * 100) / 100,
        label: `${e.label} (avis du juge)`,
        ...(e.quote ? { quote: e.quote } : {}),
      },
      e.turn,
    ),
  );
}

function respond(reply: string, assessment: Assessment, source: TurnResponse['source']): TurnResponse {
  const { evidence, probabilityAi, done, verdict } = assessment;
  return { reply, evidence, probabilityAi, done, ...(verdict ? { verdict } : {}), source };
}

export function offlineTurn(request: TurnRequest): TurnResponse {
  const assessment = assess(request.turns);
  return respond(offlineLine(request.turns, assessment).reply, assessment, 'offline');
}

/**
 * Un tour d'interrogatoire, sans état : le moteur mesure, le juge LLM (s'il est en ligne) ajoute
 * ses avis et formule pique et question ; en cas d'échec, Argus se replie sur sa banque hors ligne.
 */
export async function runTurn(request: TurnRequest, llm: LlmClient): Promise<TurnResponse> {
  const { turns } = request;
  if (turns.length === 0 || llm.mode === 'mock') return offlineTurn(request);
  try {
    const output = await llm.completeJson({
      feature: ARGUS_FEATURE,
      system: ARGUS_SYSTEM,
      messages: [{ role: 'user', content: buildDossier(turns, heuristicEvidence(turns)) }],
      schema: judgeOutputSchema,
      maxTokens: 600,
    });
    const assessment = assess(turns, judgeEvidence(output, turns.length));
    const ending = assessment.verdict ? VERDICT_LINES[assessment.verdict.label] : toPlainText(output.question, 400);
    return respond(`${toPlainText(output.taunt, 400)} ${ending}`, assessment, 'llm');
  } catch {
    return offlineTurn(request);
  }
}
