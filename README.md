# Jibo Revival

React Native app for the Jibo Revival Group setup flow. Guides owners through onboarding, collects WiFi credentials, fetches an OOBE token from the OpenJibo local server, and generates the Jibo-compatible QR payload split into multiple scannable codes.

## Stack

- Expo SDK 55
- React Native 0.83
- React 19
- TypeScript
- `react-native-qrcode-svg` for QR rendering
- `expo-keep-awake` + `expo-brightness` for QR display (screen stays on, full brightness)
- `lucide-react-native` for icons
- Jest + Expo preset for tests
- ESLint with Expo config

## Install

```sh
npm install
```

## Configuration

Create a `.env` file at the project root before local development:

```sh
EXPO_PUBLIC_OPENJIBO_SERVER_URL=https://your-openjibo-server.example
```

Use a public HTTPS URL (ngrok, Cloudflare tunnel, or your own domain). The app cannot reach bare IPs or hostnames without a scheme — `fetch` requires `https://...`. `src/config.ts` auto-prepends `https://` if you omit the scheme, but always prefer the full URL.

For iOS native builds, set your Apple Developer Team in Xcode (**Signing & Capabilities**) or add `"appleTeamId": "YOUR_TEAM_ID"` to `app.json` before running `expo prebuild`.

If this variable is absent or the server is unreachable at setup time, the app falls back to the static token `JiboLivesSo`.

### EAS production builds

The local `.env` file is **not** uploaded to EAS (it is gitignored). For cloud builds you must set the same variable in Expo:

```sh
eas login
eas env:create --name EXPO_PUBLIC_OPENJIBO_SERVER_URL \
  --value https://your-openjibo-server.example \
  --environment production \
  --visibility plaintext
```

Verify it is present before rebuilding:

```sh
eas env:list --environment production

# iOS (TestFlight / App Store)
eas build --platform ios --profile production

# Android (APK/AAB internal or Play Store)
eas build --platform android --profile production
```

`EXPO_PUBLIC_*` values are baked into the JS bundle at build time — changing the server URL requires a new build, not just reinstalling the same binary (`.ipa` or `.apk`/`.aab`).

## Start With Expo Go

Expo Go is the default development path for UI work, layout, QR rendering, and general iteration:

```sh
npm start
```

Scan the QR code with Expo Go. For simulators/emulators, start Expo first then press `i` (iOS) or `a` (Android).

## Development Build Fallback

If Expo Go fails due to SDK or native dependency compatibility, use a development build:

```sh
npx expo install expo-dev-client
npx expo run:ios      # or run:android
```

After the native binary is installed, start Metro for that build:

```sh
npx expo start --dev-client
```

Open the installed **Jibo Revival** development app — not Expo Go.

## Production Build (no dev server)

Standalone builds that do not need Metro. Set `EXPO_PUBLIC_OPENJIBO_SERVER_URL` (locally in `.env`, or in EAS for cloud builds) **before** compiling.

### iOS

```sh
# Local release install on a connected iPhone
npx expo run:ios --device --configuration Release

# EAS → TestFlight / App Store
eas build --platform ios --profile production
```

### Android

```sh
# Local release install on a connected device or emulator
npx expo run:android --variant release

# EAS → download .apk/.aab (internal) or Play Store
eas build --platform android --profile production
```

On a physical Android device, enable **Developer options → USB debugging**, connect via USB, and accept the debugging prompt. EAS internal builds give you a download link for sideloading the `.apk` without Play Store.

## Scripts

```sh
npm start                  # Start Expo dev server
npm run ios                # Expo Go, press i for iOS Simulator
npm run android            # Expo Go, open Android target
npm run web                # Expo web
npm run typecheck          # tsc --noEmit
npm run lint               # ESLint
npm test -- --runInBand    # Jest (serial, required for fetch mocks)
```

## Validation

Run before pushing changes:

```sh
npm run typecheck
npm run lint
npm test -- --runInBand
npx expo-doctor
```

## Screen Flow

```
ScreenWelcome → ScreenTip → ScreenAuth → ScreenWifi → ScreenQR → ScreenSetup → ScreenSuccess
```

| Screen | Purpose |
|---|---|
| `ScreenWelcome` | Splash + entry point |
| `ScreenTip` | Onboarding tip before setup |
| `ScreenAuth` | Account creation / login against the OpenJibo server |
| `ScreenWifi` | SSID, password, optional static IP (IP, netmask, gateway, DNS1, DNS2) |
| `ScreenQR` | Displays QR codes one at a time; "Next code" / "Done" navigation |
| `ScreenSetup` | Post-scan status: polls `OOBE_20161026.GetStatus` until complete, then shows reboot timeline |
| `ScreenSuccess` | Confirmation screen |

## QR Code Format

The WiFi payload is encoded and split into multiple QR codes because Jibo's camera struggles to read dense codes.

### Payload structure (before encoding)

```
<ssid>
<password>
[<staticIP>]          ← only if static IP is configured
[<netmask>]
[<gateway>]
[<dns1>]
[<dns2>]
<accessToken>
```

### Encoding

Each byte of the payload is XOR-ed against the repeating key:

```
Wow, you cracked our secret code. Impressive. Maybe you should check out jibo.com/jobs.
```

### Chunking

The encoded string is split into chunks of **25 characters** (`MAX_CHARS_PER_CODE = 25`). A typical setup without static IP produces 2–3 QR codes.

Each QR code value is:

```
<id>/<total>
<encoded_chunk>
```

Example — first of three codes:

```
1/3
<25 chars of XOR-encoded data>
```

The QR screen shows codes one at a time. The user holds each code in front of Jibo's camera before tapping "Next code". Prev/Next chevrons allow going back if a scan is missed.

### Token fallback

`ScreenSetup` calls `OOBE_20161026.PrepareRobot` on the OpenJibo server to get the OOBE token. If the server is unreachable, the static token `JiboLivesSo` is used instead. The app never includes the robot member (type=robot) in family/loop listings — that filtering is handled server-side.

## Key source files

| Path | Description |
|---|---|
| `src/wifiQr.ts` | QR payload builder, XOR encoder, chunker, parser |
| `src/api/jiboApi.ts` | HTTP calls to OpenJibo server (account, loop, media, OOBE) |
| `src/config.ts` | Reads `EXPO_PUBLIC_OPENJIBO_SERVER_URL` from env |
| `src/screens/ScreenQR.tsx` | QR display with pager, keep-awake, brightness boost |
| `src/screens/ScreenSetup.tsx` | Post-scan timeline with OOBE status polling |

## Notes

- WiFi credentials are entered manually; the app does not scan nearby networks or verify passwords.
- The QR payload logic in `src/wifiQr.ts` must stay compatible with Jibo's `oobe-config` parser.
- The QR screen activates keep-awake and sets brightness to maximum while displayed, then restores both on unmount.
- Static IP fields (netmask, gateway, DNS) are optional; if omitted, the payload contains only SSID, password, and token.
