import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';

import type { TaskType } from '@/engine/types';
import { useTheme } from '@/theme';

import { IconButton } from './Button';
import { Icon, type IconName } from './Icon';
import { Text } from './Text';
import { Thumbnail } from './Thumbnail';

export interface ChecklistItemLabels {
  /** VoiceOver hint for the main action, e.g. "Double-tap to mark done". */
  hint: string;
  increment?: string;
  decrement?: string;
  timer?: string;
  /** VoiceOver label for the details chevron, e.g. "Reading log". */
  details?: string;
}

export interface ChecklistItemProps {
  type: TaskType;
  title: string;
  /** Progress text, e.g. "5 / 8 × 16 oz" or "Synced from Apple Health". */
  detail?: string;
  done: boolean;
  /** 0–1 for counters and timers. */
  progress?: number;
  optional?: boolean;
  optionalLabel?: string;
  badge?: { icon: IconName; label: string };
  thumbnailUri?: string | null;
  timerRunning?: boolean;
  disabled?: boolean;
  labels: ChecklistItemLabels;
  /** Main tap: toggles done (checkbox/counter/timer) or opens the editor (photo/note). */
  onPress: () => void;
  onIncrement?: () => void;
  onDecrement?: () => void;
  onTimer?: () => void;
  /** Collapsible area rendered inside the card, under the row. */
  details?: ReactNode;
  detailsExpanded?: boolean;
  /** Shows a chevron that opens and closes `details`. */
  onToggleDetails?: () => void;
}

const TYPE_ICON: Record<TaskType, IconName> = {
  checkbox: 'checkmark',
  counter: 'plus',
  timer: 'timer',
  photo: 'camera.fill',
  note: 'square.and.pencil',
};

/** One task row: a big one-tap target plus type-specific quick controls. */
export function ChecklistItem(props: ChecklistItemProps) {
  const theme = useTheme();
  const { type, title, detail, done, progress, disabled, labels } = props;
  const circle = theme.sizes.checkCircle;
  const ember = theme.presetId === 'ember';
  const showProgress = !done && progress !== undefined && progress > 0 && progress < 1;
  const hasDetails = Boolean(props.onToggleDetails);
  return (
    <View
      style={{
        backgroundColor: ember ? theme.colors.background : theme.colors.surface,
        borderRadius: ember ? 0 : theme.radii.lg,
        paddingRight: theme.space.sm,
        borderWidth: ember ? 0 : theme.sizes.border,
        borderBottomWidth: ember ? theme.sizes.hairline : undefined,
        borderBottomColor: ember ? theme.colors.border : undefined,
        borderColor: done
          ? theme.colors.accent
          : theme.presetId === 'hardline'
            ? theme.colors.border
            : theme.colors.surface,
        opacity: disabled ? 0.55 : 1,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.space.sm }}>
        <Pressable
          accessibilityRole={type === 'photo' || type === 'note' ? 'button' : 'checkbox'}
          accessibilityState={{ checked: done, disabled: Boolean(disabled) }}
          accessibilityLabel={[title, detail, props.optional ? props.optionalLabel : undefined]
            .filter(Boolean)
            .join(', ')}
          accessibilityHint={labels.hint}
          disabled={disabled}
          onPress={props.onPress}
          style={({ pressed }) => ({
            flex: 1,
            flexDirection: 'row',
            alignItems: 'center',
            gap: theme.space.md,
            paddingVertical: theme.space.md,
            paddingLeft: theme.space.md,
            minHeight: theme.sizes.hitTarget + theme.space.xl,
            opacity: pressed ? 0.7 : 1,
          })}
        >
          <View
            style={{
              width: circle,
              height: circle,
              borderRadius: theme.presetId === 'hardline' ? theme.radii.sm : circle / 2,
              borderWidth: theme.sizes.border,
              borderColor: done ? theme.colors.accent : theme.colors.borderStrong,
              backgroundColor: done ? theme.colors.accent : 'transparent',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {done ? (
              <Icon name="checkmark" color="onAccent" size={theme.sizes.iconSmall} weight="heavy" />
            ) : type !== 'checkbox' ? (
              <Icon name={TYPE_ICON[type]} color="textMuted" size={theme.sizes.iconSmall - 2} />
            ) : null}
          </View>
          <View style={{ flex: 1, gap: theme.space.xxs }}>
            <Text
              variant="bodyStrong"
              color={done ? 'textMuted' : 'text'}
              style={done ? { textDecorationLine: 'line-through' } : null}
            >
              {title}
            </Text>
            {detail || props.badge || props.optional ? (
              <View
                style={{
                  flexDirection: 'row',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  gap: theme.space.sm,
                }}
              >
                {props.badge ? (
                  <View
                    style={{ flexDirection: 'row', alignItems: 'center', gap: theme.space.xxs }}
                  >
                    <Icon name={props.badge.icon} color="accent" size={theme.sizes.iconSmall - 4} />
                    <Text variant="caption" color="accent">
                      {props.badge.label}
                    </Text>
                  </View>
                ) : null}
                {detail ? (
                  <Text variant="caption" color="textMuted">
                    {detail}
                  </Text>
                ) : null}
                {props.optional && props.optionalLabel ? (
                  <Text variant="caption" color="textSubtle">
                    {props.optionalLabel}
                  </Text>
                ) : null}
              </View>
            ) : null}
            {showProgress ? (
              <View
                style={{
                  height: theme.space.xs,
                  borderRadius: theme.radii.pill,
                  backgroundColor: theme.colors.ringTrack,
                  overflow: 'hidden',
                  marginTop: theme.space.xxs,
                }}
              >
                <View
                  style={{
                    width: `${Math.round((progress ?? 0) * 100)}%`,
                    height: '100%',
                    backgroundColor: theme.colors.accent,
                  }}
                />
              </View>
            ) : null}
          </View>
        </Pressable>
        {type === 'counter' && props.onIncrement && props.onDecrement && !disabled ? (
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <IconButton
              icon="minus"
              label={labels.decrement ?? ''}
              onPress={props.onDecrement}
              color="textMuted"
            />
            <IconButton
              icon="plus"
              label={labels.increment ?? ''}
              onPress={props.onIncrement}
              filled
            />
          </View>
        ) : null}
        {type === 'timer' && props.onTimer && !disabled && !done ? (
          <IconButton
            icon={props.timerRunning ? 'pause.fill' : 'play.fill'}
            label={labels.timer ?? ''}
            onPress={props.onTimer}
            filled
          />
        ) : null}
        {type === 'photo' && props.thumbnailUri ? (
          <Thumbnail uri={props.thumbnailUri} size={theme.sizes.thumb - theme.space.sm} />
        ) : null}
        {type === 'note' || (type === 'photo' && !props.thumbnailUri) ? (
          <Icon name="chevron.right" color="textSubtle" size={theme.sizes.iconSmall} />
        ) : null}
        {hasDetails ? (
          <IconButton
            icon={props.detailsExpanded ? 'chevron.up' : 'chevron.down'}
            label={labels.details ?? ''}
            onPress={props.onToggleDetails!}
            color="textMuted"
            expanded={Boolean(props.detailsExpanded)}
          />
        ) : null}
      </View>
      {hasDetails && props.detailsExpanded && props.details ? (
        <View
          style={{
            paddingHorizontal: theme.space.md,
            paddingBottom: theme.space.md,
            gap: theme.space.sm,
          }}
        >
          {props.details}
        </View>
      ) : null}
    </View>
  );
}
