import * as Linking from 'expo-linking';
import { router, type Href } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Pressable, ScrollView, View } from 'react-native';

import { Button, Card, Icon, IconButton, Row, Text, TextField } from '@/components';
import type { MaterialRecord } from '@/data/repositories';
import type { DayKey } from '@/engine/dayKey';
import { useI18n } from '@/i18n';
import { hapticTap } from '@/services/haptics';
import { useAppStore } from '@/state/appStore';
import { useTheme } from '@/theme';

import { useActionFeedback } from './useActionFeedback';
import { normalizeGenre, normalizeMaterialUrl, READING_LIMITS, uniqueGenres } from './readingLog';

interface DraftRow {
  localKey: string;
  id?: string;
  name: string;
  url: string;
  pages: string;
  genre: string;
  summary: string;
}

let draftSeq = 0;
const nextDraftKey = () => `draft-${(draftSeq += 1)}`;

function blankRow(): DraftRow {
  return { localKey: nextDraftKey(), name: '', url: '', pages: '', genre: '', summary: '' };
}

function fromRecord(m: MaterialRecord): DraftRow {
  return {
    localKey: m.id,
    id: m.id,
    name: m.name,
    url: m.url ?? '',
    pages: m.pages !== null ? String(m.pages) : '',
    genre: m.genre ?? '',
    summary: m.summary ?? '',
  };
}

function isRowBlank(r: DraftRow): boolean {
  return !r.name.trim() && !r.url.trim() && !r.pages.trim() && !r.genre.trim() && !r.summary.trim();
}

/** True for a new entry, or a saved one whose fields differ from the stored record. */
function isRowUnsaved(row: DraftRow, saved: readonly MaterialRecord[]): boolean {
  if (!row.id) return true;
  const record = saved.find((m) => m.id === row.id);
  if (!record) return true;
  // Compare the way the store normalizes on save, so a saved entry reads clean.
  const url = normalizeMaterialUrl(row.url);
  return (
    row.name.trim() !== record.name ||
    !url.ok ||
    (url.url ?? null) !== (record.url ?? null) ||
    normalizeGenre(row.genre) !== (record.genre ?? null) ||
    (row.summary.trim() || null) !== (record.summary ?? null)
  );
}

export function MaterialList({
  dayKey,
  taskId,
  editable,
}: {
  dayKey: DayKey;
  taskId: string;
  editable: boolean;
}) {
  const { t } = useI18n();
  const theme = useTheme();
  const feedback = useActionFeedback();
  const attempt = useAppStore((s) => s.attempt);
  const materials = useAppStore((s) => s.materials);
  const saveMaterial = useAppStore((s) => s.saveMaterial);
  const deleteMaterial = useAppStore((s) => s.deleteMaterial);

  const canEdit = editable;

  const dayMaterials = useMemo(
    () =>
      attempt
        ? materials.filter(
            (m) => m.attemptId === attempt.id && m.dayKey === dayKey && m.taskId === taskId,
          )
        : [],
    [attempt, materials, dayKey, taskId],
  );

  const attemptGenres = useMemo(
    () => (attempt ? uniqueGenres(materials.filter((m) => m.attemptId === attempt.id)) : []),
    [attempt, materials],
  );

  const [rows, setRows] = useState<DraftRow[]>(() => {
    const saved = dayMaterials.map(fromRecord);
    if (saved.length === 0 && canEdit) {
      return [blankRow()];
    }
    return saved;
  });
  const [focusedGenreKey, setFocusedGenreKey] = useState<string | null>(null);
  const [submittedRows, setSubmittedRows] = useState<string[]>([]);
  const rowsRef = useRef(rows);

  useEffect(() => {
    rowsRef.current = rows;
  }, [rows]);

  const persistRow = async (localKey: string) => {
    const row = rowsRef.current.find((r) => r.localKey === localKey);
    if (!row || !canEdit) return;
    setSubmittedRows((prev) => (prev.includes(localKey) ? prev : [...prev, localKey]));
    if (!row.name.trim()) return;
    const urlCheck = normalizeMaterialUrl(row.url);
    if (!urlCheck.ok) return;

    const pagesNum = row.pages.trim() ? Number.parseInt(row.pages.trim(), 10) : null;
    const pages = pagesNum !== null && Number.isFinite(pagesNum) ? pagesNum : null;

    const res = await saveMaterial({
      id: row.id,
      dayKey,
      taskId,
      name: row.name,
      url: row.url,
      pages,
      genre: row.genre,
      summary: row.summary,
    });
    if (!res.ok) {
      feedback(res);
      return;
    }
    if (!row.id && res.id) {
      setRows((prev) => prev.map((r) => (r.localKey === localKey ? { ...r, id: res.id } : r)));
    }
  };

  const updateRow = (localKey: string, patch: Partial<DraftRow>) => {
    const next = rowsRef.current.map((r) => (r.localKey === localKey ? { ...r, ...patch } : r));
    rowsRef.current = next;
    setRows(next);
  };

  const confirmRemove = (row: DraftRow) => {
    if (!row.id) return;
    const id = row.id;
    Alert.alert(t('reading.removeTitle'), t('reading.removeBody'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('reading.remove'),
        style: 'destructive',
        onPress: () => {
          setRows((prev) => {
            const filtered = prev.filter((r) => r.localKey !== row.localKey);
            if (filtered.length === 0 && canEdit) {
              return [blankRow()];
            }
            return filtered;
          });
          void deleteMaterial(id).then(feedback);
        },
      },
    ]);
  };

  const openLink = async (rawUrl: string) => {
    const res = normalizeMaterialUrl(rawUrl);
    if (!res.ok || !res.url) return;
    try {
      await Linking.openURL(res.url);
    } catch {
      Alert.alert(t('error.title'), t('reading.openFailed'));
    }
  };

  if (rows.length === 0 && !canEdit) return null;

  const hasBlankRow = rows.some((r) => !r.id && isRowBlank(r));

  return (
    <View style={{ gap: theme.space.sm }}>
      {rows.map((row) => {
        const blank = isRowBlank(row);
        const missingName = submittedRows.includes(row.localKey) && !blank && !row.name.trim();
        const urlCheck = normalizeMaterialUrl(row.url);
        const invalidUrl = !blank && row.url.trim().length > 0 && !urlCheck.ok;
        const canOpenLink = urlCheck.ok && urlCheck.url !== null;
        const showChips = canEdit && focusedGenreKey === row.localKey && attemptGenres.length > 0;

        return (
          <Card key={row.localKey} padding="md">
            <View style={{ gap: theme.space.sm }}>
              <Row gap="xs" style={{ alignItems: 'flex-end' }}>
                <View style={{ flex: 1 }}>
                  <TextField
                    label={t('reading.name')}
                    value={row.name}
                    onChangeText={(v) => updateRow(row.localKey, { name: v })}
                    maxLength={READING_LIMITS.maxNameLength}
                    editable={canEdit}
                    returnKeyType="done"
                  />
                </View>
                {canOpenLink ? (
                  <IconButton
                    icon="arrow.up.right"
                    label={t('reading.openLink')}
                    onPress={() => void openLink(row.url)}
                  />
                ) : null}
                {canEdit && row.id ? (
                  <IconButton
                    icon="trash"
                    label={t('reading.remove')}
                    color="danger"
                    onPress={() => confirmRemove(row)}
                  />
                ) : null}
              </Row>

              {missingName ? (
                <Text variant="caption" color="warning">
                  {t('reading.nameHint')}
                </Text>
              ) : null}

              <TextField
                label={t('reading.link')}
                value={row.url}
                onChangeText={(v) => updateRow(row.localKey, { url: v })}
                maxLength={READING_LIMITS.maxUrlLength}
                keyboardType="url"
                autoCapitalize="none"
                autoCorrect={false}
                editable={canEdit}
              />

              {invalidUrl ? (
                <Text variant="caption" color="danger">
                  {t('reading.linkInvalid')}
                </Text>
              ) : null}

              <TextField
                label={t('reading.genre')}
                value={row.genre}
                onChangeText={(v) => updateRow(row.localKey, { genre: v })}
                onFocus={() => setFocusedGenreKey(row.localKey)}
                onBlur={() => setFocusedGenreKey((k) => (k === row.localKey ? null : k))}
                maxLength={READING_LIMITS.maxGenreLength}
                editable={canEdit}
              />

              {showChips ? (
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  keyboardShouldPersistTaps="always"
                  contentContainerStyle={{ gap: theme.space.xs }}
                >
                  {attemptGenres.map((g) => (
                    <Pressable
                      key={g}
                      onPress={() => {
                        hapticTap();
                        updateRow(row.localKey, { genre: g });
                      }}
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 4,
                        paddingHorizontal: theme.space.sm,
                        paddingVertical: theme.space.xs,
                        borderRadius: theme.radii.pill,
                        backgroundColor: theme.colors.surfaceRaised,
                        borderWidth: theme.sizes.border,
                        borderColor: theme.colors.border,
                      }}
                    >
                      <Icon name="tag" size={12} color="textMuted" />
                      <Text variant="caption" color="text">
                        {g}
                      </Text>
                    </Pressable>
                  ))}
                </ScrollView>
              ) : null}

              <TextField
                label={t('reading.summary')}
                value={row.summary}
                onChangeText={(v) => updateRow(row.localKey, { summary: v })}
                multiline
                editable={canEdit}
              />

              {canEdit && isRowUnsaved(row, dayMaterials) ? (
                <Button
                  label={t('reading.submit')}
                  size="small"
                  onPress={() => void persistRow(row.localKey)}
                />
              ) : null}
            </View>
          </Card>
        );
      })}
      {canEdit && rows.length >= READING_LIMITS.maxMaterialsPerTaskDay ? (
        <Text variant="caption" color="textMuted">
          {t('reading.limitReached', { count: READING_LIMITS.maxMaterialsPerTaskDay })}
        </Text>
      ) : null}
      {canEdit && !hasBlankRow && rows.length < READING_LIMITS.maxMaterialsPerTaskDay ? (
        <Button
          label={t('reading.add')}
          icon="plus"
          variant="secondary"
          size="small"
          onPress={() => {
            hapticTap();
            const next = [...rowsRef.current, blankRow()];
            rowsRef.current = next;
            setRows(next);
          }}
        />
      ) : null}
      <Pressable
        accessibilityRole="link"
        onPress={() => {
          hapticTap();
          router.push('/library' as Href);
        }}
        hitSlop={8}
        style={{ alignSelf: 'flex-start' }}
      >
        <Text variant="caption" color="accent">
          {t('reading.seeAll')}
        </Text>
      </Pressable>
    </View>
  );
}
