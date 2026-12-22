// WidgetKit extension. Prebuild links this folder into the Xcode project
// (npx expo prebuild --clean). See README "Widgets".
const product = require('../../src/config/product.json');

/** @type {import('@bacons/apple-targets/app.plugin').ConfigFunction} */
module.exports = (config) => ({
  type: 'widget',
  name: 'HardlineWidget',
  displayName: product.displayName,
  deploymentTarget: '17.0',
  bundleIdentifier: '.progresswidget',
  colors: {
    // Fallbacks used before the app has written its first summary (Ember preset).
    $widgetBackground: { light: '#F4F2EE', dark: '#0B0B0C' },
    $accent: { light: '#C8380B', dark: '#FF5A26' },
  },
  entitlements: {
    'com.apple.security.application-groups': config.ios?.entitlements?.[
      'com.apple.security.application-groups'
    ] ?? [product.appGroup],
  },
});
