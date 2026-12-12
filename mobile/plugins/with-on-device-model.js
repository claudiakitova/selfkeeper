// The model on the phone for Ask (modules/on-device-model), on Android: Gemini Nano through Google's ML Kit.
//
// ML Kit needs Android 8.0 or later, so this raises the app's minimum Android version to 8.0 (API 26).
//
// ML Kit is also built to send Google usage reports (the phone's model, the app's version, an install ID, how long things
// take). They go out through Android's data transport library, which finds where to send them in one entry of the app's
// manifest (its TransportBackendDiscovery service). This removes that entry: the reports have nowhere to go, the library
// drops them, and nothing leaves the phone. The android-app workflow checks the built app for it.
const { withAndroidManifest, withGradleProperties } = require('expo/config-plugins');

const MIN_SDK = 26;
const REPORTS = 'com.google.android.datatransport.runtime.backends.TransportBackendDiscovery';

module.exports = function withOnDeviceModel(config) {
  config = withGradleProperties(config, (c) => {
    const found = c.modResults.find((item) => item.type === 'property' && item.key === 'android.minSdkVersion');
    if (!found) c.modResults.push({ type: 'property', key: 'android.minSdkVersion', value: String(MIN_SDK) });
    else if (!(Number(found.value) >= MIN_SDK)) found.value = String(MIN_SDK);
    return c;
  });
  return withAndroidManifest(config, (c) => {
    const manifest = c.modResults.manifest;
    manifest.$['xmlns:tools'] = manifest.$['xmlns:tools'] ?? 'http://schemas.android.com/tools';
    const app = manifest.application?.[0];
    if (app) {
      app.service = (app.service ?? []).filter((service) => service.$['android:name'] !== REPORTS);
      app.service.push({ $: { 'android:name': REPORTS, 'tools:node': 'remove' } });
    }
    return c;
  });
};
