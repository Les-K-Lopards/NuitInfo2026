import type { CallToolResult } from '@modelcontextprotocol/server';

/** A refusal or failure the model reads and can recover from (never a thrown error). */
export function toolError(message: string): CallToolResult {
  return { content: [{ type: 'text', text: message }], isError: true };
}

/** A success with both a readable summary and machine-readable data. */
export function toolResult<T extends Record<string, unknown>>(
  text: string,
  structuredContent: T,
): { content: [{ type: 'text'; text: string }]; structuredContent: T } {
  return { content: [{ type: 'text', text }], structuredContent };
}

/** Joins the French and English halves of a description the model reads. */
export function bilingual(fr: string, en: string): string {
  return `${fr}\n\nEN: ${en}`;
}
