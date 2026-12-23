import type { ConfigContext, ExpoConfig } from 'expo/config';

const APP_CONFIG =
  require('./src/config/product.json') as typeof import('./src/config/product.json');

const HEALTH_SHARE =
  'Hardline reads your workouts to tick off workout tasks automatically. Nothing leaves your iPhone.';
const CAMERA =
  'Hardline uses the camera to take your daily progress photo. Photos stay on your iPhone.';
const PHOTOS =
  'Hardline lets you pick a progress photo from your library. Photos stay on your iPhone.';

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: APP_CONFIG.displayName,
  slug: APP_CONFIG.slug,
  scheme: APP_CONFIG.scheme,
  version: APP_CONFIG.version,
  orientation: 'portrait',
  icon: './assets/ember-icon-oscuro.png',
  userInterfaceStyle: 'automatic',
  platforms: ['ios'],
  ios: {
    icon: { light: './assets/ember-icon-claro.png', dark: './assets/ember-icon-oscuro.png' },
    bundleIdentifier: APP_CONFIG.bundleIdentifier,
    buildNumber: '3',
    supportsTablet: false,
    appleTeamId: process.env.APPLE_TEAM_ID,
    entitlements: {
      'com.apple.security.application-groups': [APP_CONFIG.appGroup],
    },
    infoPlist: {
      ITSAppUsesNonExemptEncryption: false,
      CFBundleAllowMixedLocalizations: true,
      CFBundleLocalizations: ['en', 'es'],
    },
    privacyManifests: {
      NSPrivacyTracking: false,
      NSPrivacyTrackingDomains: [],
      NSPrivacyCollectedDataTypes: [],
      NSPrivacyAccessedAPITypes: [
        {
          NSPrivacyAccessedAPIType: 'NSPrivacyAccessedAPICategoryUserDefaults',
          NSPrivacyAccessedAPITypeReasons: ['CA92.1', '1C8F.1'],
        },
        {
          NSPrivacyAccessedAPIType: 'NSPrivacyAccessedAPICategoryFileTimestamp',
          NSPrivacyAccessedAPITypeReasons: ['C617.1'],
        },
        {
          NSPrivacyAccessedAPIType: 'NSPrivacyAccessedAPICategoryDiskSpace',
          NSPrivacyAccessedAPITypeReasons: ['E174.1'],
        },
        {
          NSPrivacyAccessedAPIType: 'NSPrivacyAccessedAPICategorySystemBootTime',
          NSPrivacyAccessedAPITypeReasons: ['35F9.1'],
        },
      ],
    },
  },
  locales: {
    es: './locales/es.json',
  },
  plugins: [
    'expo-router',
    './plugins/with-daily-check-in',
    [
      'expo-splash-screen',
      {
        image: './assets/splash-icon.png',
        imageWidth: 160,
        resizeMode: 'contain',
        backgroundColor: '#F4F2EE',
        dark: { image: './assets/splash-icon.png', backgroundColor: '#0B0B0C' },
      },
    ],
    'expo-sqlite',
    // No Face ID: the Keychain items are not biometric-protected.
    ['expo-secure-store', { faceIDPermission: false }],
    'expo-localization',
    'expo-iap',
    '@bacons/apple-targets',
    [
      'expo-image-picker',
      { photosPermission: PHOTOS, cameraPermission: CAMERA, microphonePermission: false },
    ],
    ['expo-notifications', { enableBackgroundRemoteNotifications: false }],
    [
      '@kingstinct/react-native-healthkit',
      {
        NSHealthShareUsageDescription: HEALTH_SHARE,
        NSHealthUpdateUsageDescription:
          'Hardline imports workouts from Apple Health to complete workout tasks. It does not add or change Health data.',
        background: false,
      },
    ],
    ['@react-native-community/datetimepicker', {}],
    'expo-image',
    'expo-sharing',
  ],
  experiments: {
    typedRoutes: true,
  },
  extra: {
    appGroup: APP_CONFIG.appGroup,
  },
});
