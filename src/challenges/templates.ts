import type { ChallengeDefinition } from '@/engine/types';

import { parseChallengeDefinition } from './schema';
import hard from './templates/75-hard.json';
import medium from './templates/75-medium.json';
import soft from './templates/75-soft.json';

/**
 * Built-in challenges. They are plain JSON data run through the same
 * validator and engine as custom challenges; nothing here is special-cased.
 */
function load(raw: unknown, file: string): ChallengeDefinition {
  const result = parseChallengeDefinition(raw);
  if (!result.ok) {
    throw new Error(`Invalid built-in template ${file}: ${JSON.stringify(result.errors)}`);
  }
  return result.definition;
}

export const BUILTIN_TEMPLATES: readonly ChallengeDefinition[] = [
  load(hard, '75-hard.json'),
  load(medium, '75-medium.json'),
  load(soft, '75-soft.json'),
];

export const DEFAULT_TEMPLATE_ID = BUILTIN_TEMPLATES[0]!.id;

export function isBuiltinId(id: string): boolean {
  return BUILTIN_TEMPLATES.some((t) => t.id === id);
}
