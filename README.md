# PocketRelease

Read the release history of PocketTrail, a fictional trail journal, on Android. Select a release and ask a question in the web companion using TensorPass AI Connect. The app can show the changelog offline.

## Project layout

| Directory | Responsibility |
| --- | --- |
| [PocketRelease-Android](PocketRelease-Android/) | Kotlin, Jetpack Compose and Material 3. Open this directory in Android Studio. |
| [PocketRelease-Web](PocketRelease-Web/) | Vite and TypeScript. Run npm commands from this directory. |
| [PocketRelease-Shared](PocketRelease-Shared/) | One synthetic [release catalog](PocketRelease-Shared/releases.json) packaged into both clients at build time. |

Use `main` for the integrated project. Each client builds with the shared directory beside it and requires no tooling from the other client. Update the JSON once and rebuild both clients. Keep IDs stable, unique and in the form `v1.2.0`. Treat the entire catalog as public data.

## How a question reaches the browser

1. Android reads the bundled catalog on an I/O dispatcher. The ViewModel restores only the selected ID and looks up its notes again. Back returns to the list.
2. The Android route builder accepts a configured HTTPS origin and a known ID. It creates a root URL such as `https://localhost:4173/?release=v1.2.0`. No URL, prompt, credentials or notes come from an external intent.
3. **Ask about this release** opens a Custom Tab. **Open in full browser** is available if the tab or wallet handoff fails. Android keeps the current detail open and makes no assumption about approval.
4. The web companion accepts exactly one matching release ID. It renders notes first, then loads the bundled [AI Connect Web Component](https://tensorpass.app/docs/modules/web-components) pinned at 0.1.26. The SDK owns the connection, approval and conversation UI. Free answers are disabled.
5. The single read-only tool takes no arguments. Its result contains only the selected ID, title, date and changes. Each release has separate instructions. This limits the evidence supplied to the model. An answer still needs to be checked against the notes.

The Android module separates catalog parsing (`data`), selection and screens (`ui`), and HTTPS routing and intent handling (`browser`). The web entry point renders the page, `release.ts` selects the record, `assistant.ts` defines the tool and instructions, and `chat.ts` connects them to the SDK.

## Setup

### Web

Use Node.js 24.12 or newer and npm. From the repository root in PowerShell, run these commands when ready to test locally.

```powershell
Set-Location .\PocketRelease-Web
npm.cmd ci
npm.cmd run dev
```

Open [the latest release](http://127.0.0.1:5173/?release=v1.2.0) in a browser. The release selector is required. Local development leaves the site key blank. The SDK may display a site-key warning. Outside localhost or 127.0.0.1, the chat requires HTTPS and a host-specific [public site key](https://tensorpass.app/docs/quickstart/site-key) in `PocketRelease-Web/.env.local` as `VITE_TENSORPASS_SITE_KEY`. Rebuild after setting it. Never put provider credentials in this project.

### Android

Use Android SDK 37 with Build Tools 36.0.0 and set the SDK location in Android Studio or through `ANDROID_HOME`. The checked-in wrapper uses Gradle 9.6.0. Android Studio's daemon configuration requests JDK 25. The app targets Java 17 bytecode and supports Android 10 and later. The first sync needs access to Gradle, Google Maven, Maven Central and the configured JDK resolver if the JDK is missing.

By default the app keeps questions disabled until an HTTPS origin is provided. For a local integration build, set `-PcompanionOrigin=https://localhost:4173`. Use a bare origin with an optional port and no credentials, path, query or fragment.

## Verification

Run the following checks separately when the relevant environment is available. The commands below are a checklist. No results are implied.

From `PocketRelease-Web` after installing the dependencies

```powershell
npm.cmd run typecheck
npm.cmd test
npm.cmd run build
npx.cmd playwright install chromium --only-shell
npm.cmd run e2e
```

Playwright uses the production preview at 127.0.0.1 on port 4173. It checks all releases in one tab, invalid links, tool output and recovery from SDK load failure. The screenshot is written to `test-results/companion.png`. Stop any other server using that port first.

From `PocketRelease-Android` without a device

```powershell
.\gradlew.bat testDebugUnitTest lintDebug assembleDebug
```

Only when a dedicated device or emulator is free, run both Compose configurations. The first checks the disabled action. The second intercepts the external intents. A Custom Tabs provider is required for the tab-specific check.

```powershell
.\gradlew.bat connectedDebugAndroidTest
.\gradlew.bat "-PcompanionOrigin=https://localhost:4173" connectedDebugAndroidTest
```

### Manual Android and wallet checks

Use a localhost certificate trusted by the Android browser. Keep TLS files outside the repository. Set the PowerShell environment variables `POCKETRELEASE_CERT` and `POCKETRELEASE_KEY` to the certificate and key file paths. From the web directory, run `npm.cmd run preview` after a production build. In another terminal, with a single dedicated device connected, run the following from the Android directory.

```powershell
adb reverse --no-rebind tcp:4173 tcp:4173
.\gradlew.bat "-PcompanionOrigin=https://localhost:4173" installDebug
```

Open the app and check the direct [HTTPS link](https://localhost:4173/?release=v1.2.0) in Android Chrome, the Custom Tab and the full browser separately. Remove only the forwarding rule you created with `adb reverse --remove tcp:4173` after the session.

- Record Android, browser and TensorPass versions. Follow the [TensorPass mobile guide](https://tensorpass.app/docs/phones). The account owner handles any approval. Verify the actual wallet handoff and return separately from an ordinary web sign-in.
- Check denial, cancellation, missing wallet, missing browser and reopening a link. Rotate, background and restore the app. Check that Back returns to the list.
- Ask about the login crash in v1.2.0. The expected answer mentions an expired session. Ask about offline photo attachments. The notes do not say. Switch to v1.1.0 and confirm the answer does not use v1.2.0 data.

### 55-second demo outline

Spend 10 seconds picking v1.2.0, 15 seconds opening the companion and showing the verified handoff, 15 seconds asking about the crash, 10 seconds asking about offline photos and 5 seconds returning to the same release. Keep private account information out of the recording.
