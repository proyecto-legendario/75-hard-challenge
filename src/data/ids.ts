import { randomUUID } from 'expo-crypto';

/** UUID v4 primary keys everywhere, so records can later sync without collisions. */
export function newId(): string {
  return randomUUID();
}
