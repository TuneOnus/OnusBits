// Android internal review variant only; the ordinary Expo config stays unchanged.
module.exports = ({ config }) => {
  const variant = process.env.ONUSBITS_ANDROID_INTERNAL_VARIANT;
  const profile = process.env.EAS_BUILD_PROFILE;
  if (!variant) {
    if (profile === 'onusbits-internal-android') {
      throw new Error('Missing OnusBits internal identity flag');
    }
    return config;
  }
  if (variant !== '1' || process.env.EXPO_PUBLIC_ONUSBITS_INTERNAL_OFFLINE !== '1') {
    throw new Error('OnusBits internal variant must be explicitly offline');
  }
  if (profile && profile !== 'onusbits-internal-android') {
    throw new Error('OnusBits variant requires the dedicated internal profile');
  }
  if (process.env.EAS_BUILD_PLATFORM && process.env.EAS_BUILD_PLATFORM !== 'android') {
    throw new Error('OnusBits internal variant is Android-only');
  }
  if (config.android?.package || config.android?.versionCode !== undefined || config.scheme !== 'onusbits') {
    throw new Error('Expected the reviewed Android identity to be unset');
  }
  return {
    ...config,
    android: {
      ...config.android,
      package: 'com.tuneonus.onusbits',
      versionCode: 1,
      blockedPermissions: [...new Set([
        ...(config.android?.blockedPermissions ?? []),
        'android.permission.SYSTEM_ALERT_WINDOW',
        'android.permission.READ_EXTERNAL_STORAGE',
        'android.permission.WRITE_EXTERNAL_STORAGE',
      ])],
    },
  };
};
