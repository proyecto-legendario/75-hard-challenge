import { ExtensionStorage } from '@bacons/apple-targets';

import { APP_CONFIG } from '@/config/app';

import type { WidgetSummary } from './widgetSummary';

export const WIDGET_SUMMARY_KEY = 'summary';

let storage: ExtensionStorage | null = null;
let lastWritten = '';

/** Writes the summary to the App Group and reloads widget timelines if it changed. */
export function publishWidgetSummary(summary: WidgetSummary): void {
  try {
    storage ??= new ExtensionStorage(APP_CONFIG.appGroup);
    // Ignore generatedAt when deciding whether anything changed.
    const json = JSON.stringify(summary);
    const comparable = JSON.stringify({ ...summary, generatedAt: 0 });
    if (comparable === lastWritten) return;
    storage.set(WIDGET_SUMMARY_KEY, json);
    lastWritten = comparable;
    ExtensionStorage.reloadWidget();
  } catch (e) {
    // Widgets are best-effort; never break the app over them.
    console.warn('Widget update failed', e);
  }
}

export function clearWidgetSummary(): void {
  try {
    storage ??= new ExtensionStorage(APP_CONFIG.appGroup);
    storage.remove(WIDGET_SUMMARY_KEY);
    lastWritten = '';
    ExtensionStorage.reloadWidget();
  } catch (e) {
    console.warn('Widget clear failed', e);
  }
}
