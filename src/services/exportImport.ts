import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';

import {
  parseChallengeDefinition,
  serializeChallenge,
  type ValidationError,
} from '@/challenges/schema';
import type { ChallengeDefinition } from '@/engine/types';

import { shareFile } from './share';

/** Challenge files are tiny; anything larger is not one of ours. */
const MAX_IMPORT_BYTES = 256 * 1024;

export type ImportResult =
  | { kind: 'ok'; definition: ChallengeDefinition }
  | { kind: 'cancelled' }
  | { kind: 'invalid'; errors: ValidationError[] }
  | { kind: 'unreadable' };

function fileSlug(name: string): string {
  const slug = name
    .normalize('NFKD')
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .toLowerCase()
    .slice(0, 40);
  return slug || 'challenge';
}

export async function exportChallenge(
  definition: ChallengeDefinition,
  displayName: string,
  dialogTitle: string,
): Promise<void> {
  const file = new File(Paths.cache, `${fileSlug(displayName)}.challenge.json`);
  if (file.exists) file.delete();
  file.create();
  await file.write(serializeChallenge(definition));
  await shareFile(file.uri, 'application/json', 'public.json', dialogTitle);
}

export async function pickChallengeFile(): Promise<ImportResult> {
  const result = await DocumentPicker.getDocumentAsync({
    type: ['application/json', 'text/plain', 'public.json'],
    copyToCacheDirectory: true,
    multiple: false,
  });
  const asset = result.canceled ? undefined : result.assets[0];
  if (!asset) return { kind: 'cancelled' };
  try {
    if (asset.size !== undefined && asset.size > MAX_IMPORT_BYTES) return { kind: 'unreadable' };
    const text = await new File(asset.uri).text();
    if (text.length > MAX_IMPORT_BYTES) return { kind: 'unreadable' };
    const parsed = parseChallengeDefinition(JSON.parse(text));
    return parsed.ok
      ? { kind: 'ok', definition: parsed.definition }
      : { kind: 'invalid', errors: parsed.errors };
  } catch {
    return { kind: 'unreadable' };
  }
}
