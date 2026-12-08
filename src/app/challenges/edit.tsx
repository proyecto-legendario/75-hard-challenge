import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert, View } from 'react-native';

import {
  findDifficulty,
  LIMITS,
  parseChallengeDefinition,
  TASK_TYPES,
  type ValidationErrorCode,
} from '@/challenges/schema';
import {
  Button,
  Card,
  IconButton,
  ListRow,
  Row,
  Screen,
  Section,
  SegmentedControl,
  Text,
  TextField,
} from '@/components';
import { CHALLENGE_SCHEMA_VERSION, type MissAction, type TaskType } from '@/engine/types';
import { useActionFeedback } from '@/features/DayChecklist';
import { useI18n, type MessageKey } from '@/i18n';
import { useAppStore } from '@/state/appStore';
import { useTheme } from '@/theme';

interface DraftTask {
  key: string;
  id: string;
  type: TaskType;
  title: string;
  target: string;
  step: string;
  unit: string;
  optional: boolean;
  logMaterial: boolean;
  health: boolean;
  outdoor: boolean;
  healthMinutes: number;
}

type PresetId = 'hard' | 'medium' | 'soft';
const PRESETS: Record<PresetId, { passRatio: number; allowedMisses: number; onMiss: MissAction }> =
  {
    hard: { passRatio: 1, allowedMisses: 0, onMiss: { type: 'restart' } },
    medium: { passRatio: 1, allowedMisses: 3, onMiss: { type: 'rollback', days: 7 } },
    soft: { passRatio: 0.8, allowedMisses: 0, onMiss: { type: 'continue' } },
  };
const RATIOS = [1, 0.9, 0.8, 0.7, 0.6] as const;

const ERROR_KEY: Record<ValidationErrorCode, MessageKey> = {
  'not-object': 'editor.errorGeneric',
  'newer-version': 'editor.errorGeneric',
  'bad-version': 'editor.errorGeneric',
  'bad-name': 'editor.errorName',
  'bad-duration': 'editor.errorDuration',
  'no-tasks': 'editor.errorNoTasks',
  'too-many-tasks': 'editor.errorTooManyTasks',
  'bad-task': 'editor.errorTask',
  'duplicate-task-id': 'editor.errorTask',
  'no-difficulties': 'editor.errorRules',
  'bad-difficulty': 'editor.errorRules',
  'bad-default-difficulty': 'editor.errorRules',
};

let keySeq = 0;
const nextKey = () => `k${(keySeq += 1)}`;

function slug(title: string, taken: Set<string>): string {
  const base =
    title
      .normalize('NFKD')
      .replace(/[^\w\s-]/g, '')
      .trim()
      .toLowerCase()
      .replace(/\s+/g, '-')
      .slice(0, 30) || 'task';
  let id = base;
  for (let n = 2; taken.has(id); n += 1) id = `${base}-${n}`;
  taken.add(id);
  return id;
}

/** Small −/value/+ control for whole numbers. */
function Stepper({
  label,
  value,
  min,
  max,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (n: number) => void;
}) {
  const { t } = useI18n();
  return (
    <Row>
      <Text variant="body" style={{ flex: 1 }}>
        {label}
      </Text>
      <IconButton
        icon="minus"
        label={t('editor.decrease', { label })}
        disabled={value <= min}
        onPress={() => onChange(Math.max(min, value - 1))}
      />
      <Text variant="numeric" accessibilityLabel={`${label}: ${value}`}>
        {value}
      </Text>
      <IconButton
        icon="plus"
        label={t('editor.increase', { label })}
        disabled={value >= max}
        onPress={() => onChange(Math.min(max, value + 1))}
        filled
      />
    </Row>
  );
}

export default function ChallengeEditor() {
  const i18n = useI18n();
  const { t } = i18n;
  const theme = useTheme();
  const feedback = useActionFeedback();
  const { id, from } = useLocalSearchParams<{ id?: string; from?: string }>();
  const challenges = useAppStore((s) => s.challenges);
  const saveChallenge = useAppStore((s) => s.saveChallenge);
  const source = challenges.find((c) => c.id === (id ?? from));
  const base = source?.definition;
  const baseRules = base ? findDifficulty(base, base.defaultDifficultyId) : PRESETS.hard;

  const [name, setName] = useState(
    base ? i18n.localize(base.name) + (from ? ` ${t('editor.copySuffix')}` : '') : '',
  );
  const [description, setDescription] = useState(base ? i18n.localize(base.description) : '');
  const [duration, setDuration] = useState(String(base?.durationDays ?? 30));
  const [tasks, setTasks] = useState<DraftTask[]>(() =>
    (base?.tasks ?? [{ id: 'task', type: 'checkbox' as const, title: '' }]).map((task) => ({
      key: nextKey(),
      id: task.id,
      type: task.type,
      title: i18n.localize(task.title),
      target: task.target !== undefined ? String(task.target) : '',
      step: task.step !== undefined ? String(task.step) : '1',
      unit: i18n.localize(task.unit),
      optional: Boolean(task.optional),
      logMaterial: Boolean(task.logMaterial),
      health: Boolean(task.health),
      outdoor: Boolean(task.health?.outdoor),
      healthMinutes: task.health?.minMinutes ?? 45,
    })),
  );
  const [passRatio, setPassRatio] = useState<number>(baseRules.passRatio);
  const [allowedMisses, setAllowedMisses] = useState(baseRules.allowedMisses);
  const [onMiss, setOnMiss] = useState<MissAction['type']>(baseRules.onMiss.type);
  const [rollbackDays, setRollbackDays] = useState(
    baseRules.onMiss.type === 'rollback' ? baseRules.onMiss.days : 7,
  );
  const [saving, setSaving] = useState(false);

  const durationNum = Number.parseInt(duration, 10);
  const maxDays =
    Number.isFinite(durationNum) && durationNum > 0 ? Math.min(durationNum, LIMITS.maxDuration) : 1;

  const typeOptions = useMemo(
    () =>
      TASK_TYPES.map((type) => ({ value: type, label: t(`editor.type.${type}` as MessageKey) })),
    [t],
  );

  const update = (key: string, patch: Partial<DraftTask>) =>
    setTasks((list) => list.map((x) => (x.key === key ? { ...x, ...patch } : x)));

  const applyPreset = (p: PresetId) => {
    const preset = PRESETS[p];
    setPassRatio(preset.passRatio);
    setAllowedMisses(Math.min(preset.allowedMisses, maxDays));
    setOnMiss(preset.onMiss.type);
    if (preset.onMiss.type === 'rollback') setRollbackDays(Math.min(preset.onMiss.days, maxDays));
  };

  const save = async () => {
    const taken = new Set<string>();
    // Keep existing task ids when editing so history stays linked.
    const raw = {
      schemaVersion: CHALLENGE_SCHEMA_VERSION,
      id: id ?? '',
      name: name.trim(),
      description: description.trim() || undefined,
      durationDays: durationNum,
      tasks: tasks.map((task) => ({
        id:
          id && task.id && !taken.has(task.id)
            ? (taken.add(task.id), task.id)
            : slug(task.title, taken),
        type: task.type,
        title: task.title.trim(),
        ...(task.type === 'counter' || task.type === 'timer'
          ? { target: Number(task.target.replace(',', '.')) }
          : {}),
        ...(task.type === 'counter' ? { step: Number(task.step.replace(',', '.')) || 1 } : {}),
        ...(task.unit.trim() && task.type === 'counter' ? { unit: task.unit.trim() } : {}),
        ...(task.optional ? { optional: true } : {}),
        ...(task.logMaterial ? { logMaterial: true } : {}),
        ...(task.type === 'checkbox' && task.health
          ? {
              health: {
                kind: 'workout',
                minMinutes: task.healthMinutes,
                ...(task.outdoor ? { outdoor: true } : {}),
              },
            }
          : {}),
      })),
      difficulties: [
        {
          id: 'custom',
          name: t('editor.customRules'),
          passRatio,
          allowedMisses: Math.min(allowedMisses, maxDays),
          onMiss:
            onMiss === 'rollback'
              ? { type: 'rollback', days: Math.min(rollbackDays, maxDays) }
              : { type: onMiss },
        },
      ],
      defaultDifficultyId: 'custom',
    };
    const parsed = parseChallengeDefinition(raw);
    if (!parsed.ok) {
      const messages = [...new Set(parsed.errors.map((e) => t(ERROR_KEY[e.code])))];
      Alert.alert(t('editor.invalidTitle'), messages.join('\n'));
      return;
    }
    setSaving(true);
    const result = await saveChallenge(parsed.definition, 'custom');
    setSaving(false);
    feedback(result);
    if (result.ok) router.back();
  };

  return (
    <Screen
      footer={
        <Button label={t('common.save')} onPress={() => void save()} loading={saving} block />
      }
    >
      <Section title={t('editor.basics')}>
        <TextField
          label={t('editor.name')}
          value={name}
          onChangeText={setName}
          maxLength={LIMITS.maxTitleLength}
        />
        <TextField
          label={t('editor.description')}
          value={description}
          onChangeText={setDescription}
          maxLength={LIMITS.maxDescriptionLength}
          multiline
        />
        <TextField
          label={t('editor.duration')}
          value={duration}
          onChangeText={(v) => setDuration(v.replace(/[^\d]/g, ''))}
          keyboardType="number-pad"
          maxLength={3}
        />
      </Section>

      <Section title={t('editor.tasks')}>
        {tasks.map((task, index) => (
          <Card key={task.key}>
            <View style={{ gap: theme.space.md }}>
              <Row>
                <Text variant="label" color="textMuted" style={{ flex: 1 }}>
                  {t('editor.taskN', { n: index + 1 })}
                </Text>
                <IconButton
                  icon="trash"
                  label={t('editor.removeTask', { n: index + 1 })}
                  color="danger"
                  disabled={tasks.length <= 1}
                  onPress={() => setTasks((list) => list.filter((x) => x.key !== task.key))}
                />
              </Row>
              <TextField
                label={t('editor.taskTitle')}
                value={task.title}
                onChangeText={(v) => update(task.key, { title: v })}
                maxLength={LIMITS.maxTitleLength}
              />
              <SegmentedControl
                accessibilityLabel={t('editor.taskType')}
                options={typeOptions}
                value={task.type}
                onChange={(type) => update(task.key, { type })}
              />
              {task.type === 'counter' ? (
                <Row gap="sm">
                  <View style={{ flex: 1 }}>
                    <TextField
                      label={t('editor.target')}
                      value={task.target}
                      onChangeText={(v) => update(task.key, { target: v })}
                      keyboardType="decimal-pad"
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <TextField
                      label={t('editor.step')}
                      value={task.step}
                      onChangeText={(v) => update(task.key, { step: v })}
                      keyboardType="decimal-pad"
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <TextField
                      label={t('editor.unit')}
                      value={task.unit}
                      onChangeText={(v) => update(task.key, { unit: v })}
                      maxLength={24}
                    />
                  </View>
                </Row>
              ) : null}
              {task.type === 'timer' ? (
                <TextField
                  label={t('editor.minutes')}
                  value={task.target}
                  onChangeText={(v) => update(task.key, { target: v })}
                  keyboardType="number-pad"
                />
              ) : null}
              <View style={{ marginHorizontal: -theme.space.lg }}>
                <ListRow
                  title={t('editor.optional')}
                  subtitle={t('editor.optionalBody')}
                  toggle={{
                    value: task.optional,
                    onChange: (v) => update(task.key, { optional: v }),
                  }}
                />
                <ListRow
                  title={t('editor.logMaterial')}
                  subtitle={t('editor.logMaterialBody')}
                  toggle={{
                    value: task.logMaterial,
                    onChange: (v) => update(task.key, { logMaterial: v }),
                  }}
                />
                {task.type === 'checkbox' ? (
                  <ListRow
                    title={t('editor.health')}
                    subtitle={t('editor.healthBody', { minutes: task.healthMinutes })}
                    toggle={{
                      value: task.health,
                      onChange: (v) => update(task.key, { health: v }),
                    }}
                  />
                ) : null}
                {task.type === 'checkbox' && task.health ? (
                  <ListRow
                    title={t('editor.outdoor')}
                    toggle={{
                      value: task.outdoor,
                      onChange: (v) => update(task.key, { outdoor: v }),
                    }}
                  />
                ) : null}
              </View>
            </View>
          </Card>
        ))}
        <Button
          label={t('editor.addTask')}
          icon="plus"
          variant="secondary"
          disabled={tasks.length >= LIMITS.maxTasks}
          onPress={() =>
            setTasks((list) => [
              ...list,
              {
                key: nextKey(),
                id: '',
                type: 'checkbox',
                title: '',
                target: '',
                step: '1',
                unit: '',
                optional: false,
                logMaterial: false,
                health: false,
                outdoor: false,
                healthMinutes: 45,
              },
            ])
          }
          block
        />
      </Section>

      <Section title={t('editor.rules')}>
        <Card>
          <View style={{ gap: theme.space.lg }}>
            <View style={{ gap: theme.space.xs }}>
              <Text variant="caption" color="textMuted">
                {t('editor.startFrom')}
              </Text>
              <Row gap="sm">
                {(['hard', 'medium', 'soft'] as const).map((p) => (
                  <Button
                    key={p}
                    label={t(`editor.preset.${p}` as MessageKey)}
                    size="small"
                    variant="secondary"
                    onPress={() => applyPreset(p)}
                  />
                ))}
              </Row>
            </View>
            <View style={{ gap: theme.space.xs }}>
              <Text variant="body">{t('editor.passRatio')}</Text>
              <SegmentedControl
                accessibilityLabel={t('editor.passRatio')}
                options={RATIOS.map((r) => ({
                  value: String(r),
                  label: `${Math.round(r * 100)}%`,
                }))}
                value={String(
                  RATIOS.includes(passRatio as (typeof RATIOS)[number]) ? passRatio : 1,
                )}
                onChange={(v) => setPassRatio(Number(v))}
              />
            </View>
            <Stepper
              label={t('editor.graceMisses')}
              value={allowedMisses}
              min={0}
              max={Math.min(30, maxDays)}
              onChange={setAllowedMisses}
            />
            <View style={{ gap: theme.space.xs }}>
              <Text variant="body">{t('editor.onMiss')}</Text>
              <SegmentedControl
                accessibilityLabel={t('editor.onMiss')}
                options={[
                  { value: 'restart', label: t('editor.onMissRestart') },
                  { value: 'rollback', label: t('editor.onMissRollback') },
                  { value: 'continue', label: t('editor.onMissContinue') },
                ]}
                value={onMiss}
                onChange={setOnMiss}
              />
              <Text variant="caption" color="textMuted">
                {onMiss === 'restart'
                  ? t('editor.onMissRestartBody')
                  : onMiss === 'rollback'
                    ? t('editor.onMissRollbackBody', { days: rollbackDays })
                    : t('editor.onMissContinueBody')}
              </Text>
            </View>
            {onMiss === 'rollback' ? (
              <Stepper
                label={t('editor.rollbackDays')}
                value={rollbackDays}
                min={1}
                max={Math.min(30, maxDays)}
                onChange={setRollbackDays}
              />
            ) : null}
          </View>
        </Card>
      </Section>
    </Screen>
  );
}
