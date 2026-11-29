import { View } from 'react-native';

import {
  Card,
  ChoiceCard,
  ListGroup,
  ListRow,
  Screen,
  Section,
  SegmentedControl,
} from '@/components';
import { useI18n, type MessageKey } from '@/i18n';
import { useAppStore } from '@/state/appStore';
import { THEME_PRESET_IDS, THEME_PRESETS, useTheme } from '@/theme';

export default function Appearance() {
  const { t } = useI18n();
  const theme = useTheme();
  const settings = useAppStore((s) => s.settings);
  const updateSettings = useAppStore((s) => s.updateSettings);

  return (
    <Screen>
      <Section title={t('appearance.theme')}>
        {THEME_PRESET_IDS.map((id) => {
          const palette = theme.isDark ? THEME_PRESETS[id].dark : THEME_PRESETS[id].light;
          return (
            <View key={id} style={{ gap: theme.space.xs }}>
              <ChoiceCard
                title={t(`appearance.preset.${id}` as MessageKey)}
                subtitle={t(`appearance.presetBody.${id}` as MessageKey)}
                selected={settings.themePreset === id}
                onPress={() => void updateSettings({ themePreset: id })}
              />
              <View
                style={{
                  flexDirection: 'row',
                  gap: theme.space.xs,
                  paddingHorizontal: theme.space.lg,
                }}
                accessibilityElementsHidden
              >
                {[
                  palette.heatComplete,
                  palette.heatPartial,
                  palette.heatMissed,
                  palette.heatUpcoming,
                  palette.accent,
                ].map((c, i) => (
                  <View
                    key={i}
                    style={{
                      width: theme.sizes.heatCell,
                      height: theme.sizes.heatCell,
                      borderRadius: theme.radii.sm / 2,
                      backgroundColor: c,
                    }}
                  />
                ))}
              </View>
            </View>
          );
        })}
      </Section>
      <Section title={t('appearance.mode')}>
        <Card>
          <SegmentedControl
            accessibilityLabel={t('appearance.mode')}
            value={settings.colorScheme}
            onChange={(v) => void updateSettings({ colorScheme: v })}
            options={[
              { value: 'system', label: t('appearance.system') },
              { value: 'light', label: t('appearance.light') },
              { value: 'dark', label: t('appearance.dark') },
            ]}
          />
        </Card>
      </Section>
      <Section title={t('appearance.language')}>
        <Card>
          <SegmentedControl
            accessibilityLabel={t('appearance.language')}
            value={settings.locale ?? 'system'}
            onChange={(v) => void updateSettings({ locale: v === 'system' ? null : v })}
            options={[
              { value: 'system', label: t('appearance.system') },
              { value: 'en', label: 'English' },
              { value: 'es', label: 'Español' },
            ]}
          />
        </Card>
      </Section>
      <ListGroup>
        <ListRow
          title={t('appearance.haptics')}
          toggle={{
            value: settings.hapticsEnabled,
            onChange: (v) => void updateSettings({ hapticsEnabled: v }),
          }}
        />
      </ListGroup>
    </Screen>
  );
}
