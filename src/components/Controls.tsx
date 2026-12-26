import DateTimePicker from '@react-native-community/datetimepicker';
import { Pressable, TextInput, View, type TextInputProps } from 'react-native';

import { parseDayKey, toDayKey, type DayKey } from '@/engine/dayKey';
import { hapticTap } from '@/services/haptics';
import { useTheme, type ColorTokens } from '@/theme';

import { Icon, type IconName } from './Icon';
import { Text } from './Text';

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  accessibilityLabel,
}: {
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  accessibilityLabel: string;
}) {
  const theme = useTheme();
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={accessibilityLabel}
      style={{
        flexDirection: 'row',
        backgroundColor: theme.colors.surfaceRaised,
        borderRadius: theme.radii.md,
        padding: theme.space.xxs,
      }}
    >
      {options.map((o) => {
        const selected = o.value === value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            accessibilityLabel={o.label}
            onPress={() => {
              hapticTap();
              onChange(o.value);
            }}
            style={{
              flex: 1,
              minHeight: theme.sizes.hitTarget - 6,
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: theme.radii.md - 2,
              backgroundColor: selected ? theme.colors.surface : 'transparent',
              paddingHorizontal: theme.space.xs,
            }}
          >
            <Text variant="caption" color={selected ? 'text' : 'textMuted'} numberOfLines={1}>
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Large selectable option (onboarding, difficulty, challenge pickers). */
export function ChoiceCard({
  title,
  subtitle,
  meta,
  selected,
  onPress,
  icon,
}: {
  title: string;
  subtitle?: string;
  meta?: string;
  selected: boolean;
  onPress: () => void;
  icon?: IconName;
}) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      accessibilityLabel={[title, meta, subtitle].filter(Boolean).join(', ')}
      onPress={() => {
        hapticTap();
        onPress();
      }}
      style={({ pressed }) => ({
        borderRadius: theme.radii.lg,
        borderWidth: theme.sizes.border,
        borderColor: selected ? theme.colors.accent : theme.colors.border,
        backgroundColor: selected ? theme.colors.accentMuted : theme.colors.surface,
        padding: theme.space.lg,
        gap: theme.space.xs,
        opacity: pressed ? 0.85 : 1,
      })}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.space.sm }}>
        {icon ? <Icon name={icon} color={selected ? 'accent' : 'textMuted'} /> : null}
        <Text variant="heading" style={{ flex: 1 }}>
          {title}
        </Text>
        {meta ? (
          <Text variant="label" color={selected ? 'accent' : 'textMuted'}>
            {meta}
          </Text>
        ) : null}
        <Icon
          name={selected ? 'checkmark.circle.fill' : 'circle'}
          color={selected ? 'accent' : 'textSubtle'}
        />
      </View>
      {subtitle ? (
        <Text variant="callout" color="textMuted">
          {subtitle}
        </Text>
      ) : null}
    </Pressable>
  );
}

export function TextField({ label, ...props }: TextInputProps & { label: string }) {
  const theme = useTheme();
  return (
    <View style={{ gap: theme.space.xs }}>
      <Text variant="label" color="textMuted">
        {label}
      </Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={theme.colors.textSubtle}
        selectionColor={theme.colors.accent}
        {...props}
        style={[
          theme.type.body,
          {
            color: theme.colors.text,
            backgroundColor: theme.colors.surfaceRaised,
            borderRadius: theme.radii.md,
            paddingHorizontal: theme.space.md,
            paddingVertical: theme.space.md,
            minHeight: theme.sizes.hitTarget,
          },
          props.multiline
            ? { minHeight: theme.sizes.hitTarget * 2.5, textAlignVertical: 'top' }
            : null,
          props.style,
        ]}
      />
    </View>
  );
}

/** Compact iOS time picker bound to minutes from midnight. */
export function TimeField({
  label,
  minutes,
  onChange,
  hideLabel = false,
}: {
  label: string;
  hideLabel?: boolean;
  minutes: number;
  onChange: (m: number) => void;
}) {
  const theme = useTheme();
  const m = ((minutes % 1440) + 1440) % 1440;
  const value = new Date(2000, 0, 1, Math.floor(m / 60), m % 60);
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: theme.space.md,
        minHeight: theme.sizes.hitTarget,
      }}
    >
      {hideLabel ? null : (
        <Text variant="body" style={{ flex: 1 }}>
          {label}
        </Text>
      )}
      <DateTimePicker
        accessibilityLabel={label}
        value={value}
        mode="time"
        display="compact"
        minuteInterval={5}
        accentColor={theme.colors.accent}
        themeVariant={theme.isDark ? 'dark' : 'light'}
        onChange={(_, d) => {
          if (d) onChange(d.getHours() * 60 + d.getMinutes());
        }}
      />
    </View>
  );
}

/** Compact iOS date picker for a logical day key. */
export function DateField({
  label,
  dayKey,
  latestDay,
  onChange,
}: {
  label: string;
  dayKey: DayKey;
  latestDay: DayKey;
  onChange: (day: DayKey) => void;
}) {
  const theme = useTheme();
  const asDate = (key: DayKey) => {
    const { year, month, day } = parseDayKey(key);
    return new Date(year, month - 1, day, 12);
  };
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: theme.space.md,
        minHeight: theme.sizes.hitTarget,
      }}
    >
      <Text variant="body" style={{ flex: 1 }}>
        {label}
      </Text>
      <DateTimePicker
        accessibilityLabel={label}
        value={asDate(dayKey)}
        maximumDate={asDate(latestDay)}
        mode="date"
        display="compact"
        accentColor={theme.colors.accent}
        themeVariant={theme.isDark ? 'dark' : 'light'}
        onChange={(_, d) => {
          if (d) onChange(toDayKey(d.getFullYear(), d.getMonth() + 1, d.getDate()));
        }}
      />
    </View>
  );
}

export function Pill({
  label,
  tone = 'accentMuted',
  color = 'text',
  icon,
}: {
  label: string;
  tone?: keyof ColorTokens;
  color?: keyof ColorTokens;
  icon?: IconName;
}) {
  const theme = useTheme();
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: theme.space.xs,
        alignSelf: 'flex-start',
        backgroundColor: theme.colors[tone],
        borderRadius: theme.radii.pill,
        paddingHorizontal: theme.space.sm,
        paddingVertical: theme.space.xxs,
      }}
    >
      {icon ? <Icon name={icon} color={color} size={theme.sizes.iconSmall - 4} /> : null}
      <Text variant="label" color={color}>
        {label}
      </Text>
    </View>
  );
}

export function Stat({
  value,
  label,
  color = 'text',
}: {
  value: string;
  label: string;
  color?: keyof ColorTokens;
}) {
  const theme = useTheme();
  return (
    <View
      accessible
      accessibilityLabel={`${label}: ${value}`}
      style={{ flex: 1, gap: theme.space.xxs }}
    >
      <Text variant="numeric" color={color}>
        {value}
      </Text>
      <Text variant="caption" color="textMuted">
        {label}
      </Text>
    </View>
  );
}

/** Calm, non-blocking notice (clock warnings, permission problems). */
export function Banner({
  icon,
  title,
  body,
  actionLabel,
  onAction,
  tone = 'neutral',
}: {
  icon: IconName;
  title: string;
  body?: string;
  actionLabel?: string;
  onAction?: () => void;
  tone?: 'neutral' | 'warning' | 'accent';
}) {
  const theme = useTheme();
  const bg: keyof ColorTokens =
    tone === 'accent' ? 'accentMuted' : tone === 'warning' ? 'dangerMuted' : 'surfaceRaised';
  const fg: keyof ColorTokens =
    tone === 'accent' ? 'accent' : tone === 'warning' ? 'danger' : 'textMuted';
  return (
    <Pressable
      disabled={!onAction}
      onPress={onAction}
      accessibilityRole={onAction ? 'button' : 'summary'}
      accessibilityLabel={[title, body, actionLabel].filter(Boolean).join('. ')}
      style={{
        flexDirection: 'row',
        gap: theme.space.md,
        backgroundColor: theme.colors[bg],
        borderRadius: theme.radii.md,
        padding: theme.space.md,
        alignItems: 'center',
      }}
    >
      <Icon name={icon} color={fg} />
      <View style={{ flex: 1, gap: theme.space.xxs }}>
        <Text variant="bodyStrong">{title}</Text>
        {body ? (
          <Text variant="caption" color="textMuted">
            {body}
          </Text>
        ) : null}
      </View>
      {actionLabel ? (
        <Text variant="label" color={fg}>
          {actionLabel}
        </Text>
      ) : null}
    </Pressable>
  );
}
