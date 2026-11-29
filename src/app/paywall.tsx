import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, View } from 'react-native';

import { Button, Card, Icon, PaywallCard, Screen, Text } from '@/components';
import { APP_CONFIG } from '@/config/app';
import { useI18n } from '@/i18n';
import { useAppStore } from '@/state/appStore';
import { useTheme } from '@/theme';

export default function Paywall() {
  const i18n = useI18n();
  const { t, tp } = i18n;
  const theme = useTheme();
  const { reason } = useLocalSearchParams<{ reason?: string }>();
  const entitlement = useAppStore((s) => s.entitlement);
  const product = useAppStore((s) => s.product);
  const productStatus = useAppStore((s) => s.productStatus);
  const loadProduct = useAppStore((s) => s.loadProduct);
  const purchase = useAppStore((s) => s.purchase);
  const restore = useAppStore((s) => s.restorePurchases);
  const [buying, setBuying] = useState(false);
  const [restoring, setRestoring] = useState(false);

  useEffect(() => {
    if (productStatus === 'idle' || productStatus === 'unavailable') void loadProduct();
    // Load once per visit.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (entitlement.kind === 'purchased') {
    return (
      <Screen>
        <View
          style={{ alignItems: 'center', gap: theme.space.md, paddingVertical: theme.space.xxl }}
        >
          <Icon name="checkmark.seal.fill" color="accent" size={theme.sizes.icon * 3} />
          <Text variant="title" align="center">
            {t('paywall.thanksTitle')}
          </Text>
          <Text variant="body" color="textMuted" align="center">
            {t('paywall.thanksBody')}
          </Text>
        </View>
        <Button label={t('common.done')} onPress={() => router.back()} block />
      </Screen>
    );
  }

  const onBuy = async () => {
    setBuying(true);
    const outcome = await purchase();
    setBuying(false);
    if (outcome.kind === 'pending')
      Alert.alert(t('paywall.pendingTitle'), t('paywall.pendingBody'));
    if (outcome.kind === 'error') Alert.alert(t('paywall.errorTitle'), t('paywall.errorBody'));
  };

  const onRestore = async () => {
    setRestoring(true);
    const owned = await restore();
    setRestoring(false);
    if (!owned) Alert.alert(t('paywall.notFoundTitle'), t('paywall.notFoundBody'));
  };

  const headline =
    entitlement.kind === 'trial_expired'
      ? t('paywall.expiredHeadline')
      : tp('paywall.trialHeadline', entitlement.daysLeft);

  const price = product?.displayPrice;
  return (
    <Screen>
      <Text variant="label" color={reason === 'locked' ? 'danger' : 'textMuted'}>
        {headline}
      </Text>
      <PaywallCard
        title={t('paywall.title')}
        body={entitlement.kind === 'trial_expired' ? t('paywall.bodyExpired') : t('paywall.body')}
        features={[
          t('paywall.feature1'),
          t('paywall.feature2'),
          t('paywall.feature3'),
          t('paywall.feature4'),
        ]}
        priceLabel={
          price ??
          (productStatus === 'loading' ? t('paywall.priceLoading') : t('paywall.priceUnavailable'))
        }
        priceCaption={t('paywall.priceCaption')}
        buyLabel={price ? t('paywall.buy', { price }) : t('paywall.buyNoPrice')}
        onBuy={() => void onBuy()}
        buying={buying}
        buyDisabled={!product}
      />
      {productStatus === 'unavailable' ? (
        <Button
          label={t('common.retry')}
          variant="ghost"
          size="small"
          onPress={() => void loadProduct()}
        />
      ) : null}
      <Button
        label={t('paywall.restore')}
        variant="secondary"
        loading={restoring}
        onPress={() => void onRestore()}
        block
      />
      <Card tone="surfaceRaised">
        <Text variant="caption" color="textMuted">
          {t('paywall.terms', { price: price ?? t('paywall.priceShownAbove') })}
        </Text>
      </Card>
      <Text variant="caption" color="textMuted" align="center">
        {t('paywall.keepData', { days: APP_CONFIG.entitlement.trialDays })}
      </Text>
      <Button label={t('paywall.notNow')} variant="ghost" onPress={() => router.back()} block />
    </Screen>
  );
}
