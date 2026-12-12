/**
 * Launch flags for every Chromium this repo starts (canvas checks, probes, drives). A plain .mjs so node scripts and
 * TypeScript share it.
 *
 * NO_USB_SCAN: full Chromium enumerates every USB device after it starts (its WebUSB device detection). On the dev PC
 * that knocks the USB speaker off the bus for about 4 s, and games and streams lose their sound. Measured 2026-12-12 with
 * six canvas checks at a time: 6 drops in 13 min without the flag, 0 in 9 min with it. Disabling audio does not help.
 *
 * Chromium reads only the LAST --disable-features, so this one also repeats the list Playwright passes; otherwise ours
 * would switch those features back on. testBrowser.test.ts fails when a Playwright upgrade adds to that list.
 */
const PLAYWRIGHT_DISABLED = [
  'AcceptCHFrame', 'AutoExpandDetailsElement', 'AvoidUnnecessaryBeforeUnloadCheckSync', 'CertificateTransparencyComponentUpdater',
  'DeferRendererTasksAfterInput', 'DestroyProfileOnBrowserClose', 'DialMediaRouteProvider', 'ExtensionManifestV2Disabled',
  'GlobalMediaControls', 'HttpsUpgrades', 'ImprovedCookieControls', 'LazyFrameLoading', 'LensOverlay', 'MediaRouter',
  'PaintHolding', 'ThirdPartyStoragePartitioning', 'Translate',
];

export const NO_USB_SCAN = `--disable-features=${[...PLAYWRIGHT_DISABLED, 'WebUsbDeviceDetection'].join(',')}`;

/** The usual set: no USB scan, no sound out, a fake microphone. */
export const TEST_BROWSER_ARGS = [
  NO_USB_SCAN, '--disable-audio-output', '--disable-audio-input', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream',
];
