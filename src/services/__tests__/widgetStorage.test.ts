import { ExtensionStorage } from '@bacons/apple-targets';

import { APP_CONFIG } from '@/config/app';
import { THEME_PRESETS } from '@/theme/presets';

import { clearWidgetSummary, publishWidgetSummary, WIDGET_SUMMARY_KEY } from '../widget';
import { buildWidgetSummary } from '../widgetSummary';

jest.mock('@bacons/apple-targets', () => {
  const ExtensionStorage = jest.fn(() => ({ set, remove }));
  const set = jest.fn();
  const remove = jest.fn();
  return {
    ExtensionStorage: Object.assign(ExtensionStorage, { reloadWidget: jest.fn() }),
  };
});

const summary = buildWidgetSummary({
  now: 1000,
  dayEndsAt: 2000,
  evaluation: null,
  challengeName: '',
  tasks: [],
  labels: {
    day: 'Día',
    of: 'de',
    streak: 'Racha',
    dayComplete: 'Día completo',
    newDay: 'Nuevo día',
    noChallenge: 'Sin reto',
    startsIn: 'Empieza en',
    finished: 'Finalizado',
    restart: 'Reiniciar',
    readingAdd: 'Añadir material de lectura',
  },
  light: THEME_PRESETS.ember.light,
  dark: THEME_PRESETS.ember.dark,
});

const reload = jest.mocked(ExtensionStorage.reloadWidget);

function getStorage() {
  const result = jest.mocked(ExtensionStorage).mock.results[0];
  if (result?.type !== 'return') throw new Error('App Group storage has not been initialized');
  return jest.mocked(result.value);
}

beforeEach(() => {
  clearWidgetSummary();
  const storage = getStorage();
  storage.set.mockClear();
  storage.remove.mockClear();
  reload.mockClear();
});

it('writes the versioned JSON to the App Group before requesting a timeline reload', () => {
  publishWidgetSummary(summary);

  expect(ExtensionStorage).toHaveBeenCalledWith(APP_CONFIG.appGroup);
  const { set } = getStorage();
  expect(set).toHaveBeenCalledWith(WIDGET_SUMMARY_KEY, expect.any(String));
  const encoded = set.mock.calls[0]?.[1];
  expect(typeof encoded === 'string' && JSON.parse(encoded)).toEqual(summary);
  expect(summary).toMatchObject({
    v: 2,
    state: 'none',
    dayEndsAt: 2000,
    tasks: [],
    grid: '',
    labels: { noChallenge: 'Sin reto' },
  });
  expect(reload).toHaveBeenCalledTimes(1);
  expect(set.mock.invocationCallOrder[0]).toBeLessThan(reload.mock.invocationCallOrder[0]!);
});

it('deduplicates timestamps but reloads for a changed logical day', () => {
  publishWidgetSummary(summary);
  publishWidgetSummary({ ...summary, generatedAt: 1500 });
  expect(getStorage().set).toHaveBeenCalledTimes(1);
  expect(reload).toHaveBeenCalledTimes(1);

  publishWidgetSummary({ ...summary, generatedAt: 1500, dayEndsAt: 3000 });
  expect(getStorage().set).toHaveBeenCalledTimes(2);
  expect(reload).toHaveBeenCalledTimes(2);
});

it('clears the stored summary and allows the same contents to publish again', () => {
  publishWidgetSummary(summary);
  clearWidgetSummary();
  publishWidgetSummary(summary);

  expect(getStorage().remove).toHaveBeenCalledWith(WIDGET_SUMMARY_KEY);
  expect(getStorage().set).toHaveBeenCalledTimes(2);
  expect(reload).toHaveBeenCalledTimes(3);
});

it('retries after a failed reload instead of caching the write as published', () => {
  const failure = new Error('WidgetKit unavailable');
  reload.mockImplementationOnce(() => {
    throw failure;
  });
  expect(() => publishWidgetSummary(summary, { throwOnError: true })).toThrow(failure);

  publishWidgetSummary(summary);
  expect(getStorage().set).toHaveBeenCalledTimes(2);
  expect(reload).toHaveBeenCalledTimes(2);
});
