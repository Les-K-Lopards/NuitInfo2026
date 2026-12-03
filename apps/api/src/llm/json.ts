import { z, type ZodType } from 'zod';

const FENCE = '```';
const MAX_ISSUES = 5;

/** Extracts the JSON object of a model answer (tolerates Markdown fences and surrounding prose). */
export function extractJson(raw: string): unknown {
  let text = raw.trim();
  if (text.startsWith(FENCE)) {
    const firstLineEnd = text.indexOf('\n');
    text = text.slice(firstLineEnd + 1);
    const closing = text.lastIndexOf(FENCE);
    text = closing >= 0 ? text.slice(0, closing) : text;
  }
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start < 0 || end < start) {
    throw new SyntaxError('Aucun objet JSON dans la réponse.');
  }
  return JSON.parse(text.slice(start, end + 1)) as unknown;
}

export type JsonValidation<T> = { ok: true; data: T } | { ok: false; problem: string };

/** Parses then validates a model answer; never throws. */
export function validateJson<T>(raw: string, schema: ZodType<T>): JsonValidation<T> {
  let value: unknown;
  try {
    value = extractJson(raw);
  } catch {
    return { ok: false, problem: "La réponse n'est pas un objet JSON valide." };
  }
  const parsed = schema.safeParse(value);
  if (parsed.success) {
    return { ok: true, data: parsed.data };
  }
  const issues = parsed.error.issues
    .slice(0, MAX_ISSUES)
    .map((issue) => `${issue.path.join('.') || '(racine)'} : ${issue.message}`);
  return { ok: false, problem: issues.join(' ; ') };
}

/** Appends the JSON-only instruction and, when representable, the JSON Schema to a system prompt. */
export function withJsonInstructions(system: string, schema: ZodType): string {
  return `${system}\n\nRéponds uniquement avec un objet JSON valide, sans Markdown ni texte autour.${describeSchema(schema)}`;
}

function describeSchema(schema: ZodType): string {
  try {
    return `\nSchéma JSON attendu :\n${JSON.stringify(z.toJSONSchema(schema))}`;
  } catch {
    return '';
  }
}

export function repairInstruction(problem: string): string {
  return `Ta réponse précédente est invalide (${problem}). Renvoie uniquement l'objet JSON corrigé, conforme au schéma.`;
}
