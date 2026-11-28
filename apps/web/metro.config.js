const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Resolve packages through their "exports" field (needed by some web packages).
config.resolver = config.resolver || {};
config.resolver.unstable_enablePackageExports = true;

// Removed 19 Nov 2026:
// - `config.transformer.getPlatform = () => 'web'`: not a Metro option. Metro sends the transformer
//   settings to its worker threads, and a function in them left every bundle request hanging
//   (blank page, no error).
// - `config.resolver.platforms = ['web', 'native']`: this dropped 'ios' and 'android', which would
//   break phone builds. Expo's defaults already include 'web'.
// 27 Nov 2026: patches/react-native+0.88.1.patch and patch-package were removed. The patch was
// hand-written and could not be applied, and react-native's setUpReactDevTools.js isn't in the web
// bundle (react-native-web replaces it), so the app loaded in dev mode with no error without it.

module.exports = config;
