# PocketRelease

PocketRelease uses its own Git history to show how the Android reader and web assistant were built. Browse development milestones offline on Android, then select a version to ask questions about its notes in the web companion using TensorPass AI Connect.

**Real Android wallet verification is pending.** The automated checks cover browser launches, the SDK's Android intent and a simulated conversation. Actual site approval, a wallet-backed answer and the return from TensorPass still need a device with a configured wallet.

## Project layout

| Directory | Responsibility |
| --- | --- |
| [PocketRelease-Android](PocketRelease-Android/) | Kotlin, Jetpack Compose and Material 3. Open this directory in Android Studio. |
| [PocketRelease-Web](PocketRelease-Web/) | Vite and TypeScript. Run npm commands from this directory. |
| [PocketRelease-Shared](PocketRelease-Shared/) | One curated [release catalog](PocketRelease-Shared/releases.json) packaged into both clients at build time. |

Use `main` for the integrated project. Each client builds with the shared directory beside it and requires no tooling from the other client. Treat the entire catalog as public data.

## How the release history was curated

The first four IDs group work from Git history by feature. Their dates reflect the commits behind each milestone. The Android reader and web assistant developed in parallel, so some milestones share a date. These IDs are independent of package versions and do not imply published GitHub releases or store builds.

| Milestone | Date | Supporting commits |
| --- | --- | --- |
| v1.3.0 · Clearer errors and chat recovery | 2026-12-24 | [Release resolution, recovery and conversation tests](https://github.com/M4RZB4Ni/PocketRelease/compare/2003094...f0cd551) |
| v1.2.0 · A shared architecture | 2026-12-24 | [Layered clients, injected dependencies and architecture tests](https://github.com/M4RZB4Ni/PocketRelease/compare/b706789...2003094) |
| v1.1.0 · Ask about a release | 2026-12-23 | [Browser handoff](https://github.com/M4RZB4Ni/PocketRelease/commit/f52bc2e), [scoped tool](https://github.com/M4RZB4Ni/PocketRelease/commit/c18c559), [inline chat](https://github.com/M4RZB4Ni/PocketRelease/commit/42b77cb) and [client integration](https://github.com/M4RZB4Ni/PocketRelease/commit/cc667d9) |
| v1.0.0 · Offline release history | 2026-12-23 | [Bundled notes](https://github.com/M4RZB4Ni/PocketRelease/commit/c9fcd1f), [saved selection](https://github.com/M4RZB4Ni/PocketRelease/commit/50f197b) and [Compose screens](https://github.com/M4RZB4Ni/PocketRelease/commit/11f0171) |

To add a milestone, prepend its record to the catalog, keep existing IDs stable, use a unique ID such as `v1.4.0`, and document the supporting commits here. Rebuild both clients together. Only the selected record supplies the assistant's evidence. It cannot inspect Git history or compare versions.

If you used the original demo, links for v1.0.0 through v1.2.0 now open the corresponding PocketRelease milestones. AI Connect keys conversations by the chat variant and system prompt. The new instructions keep these chats separate from saved demo conversations.

## How a question reaches the browser

1. Android reads the bundled catalog on an I/O dispatcher. The ViewModel restores only the selected ID and looks up its notes again. Back returns to the list.
2. The Android route builder accepts a configured HTTPS origin and a known ID. It creates a root URL such as `https://localhost:4173/?release=v1.3.0`. No URL, prompt, credentials or notes come from an external intent.
3. **Ask about this release** opens a Custom Tab. **Open in full browser** is available if the tab or wallet handoff fails. Android keeps the current detail open and makes no assumption about approval.
4. The web companion accepts exactly one matching release ID. It renders notes first, then loads the bundled [AI Connect Web Component](https://tensorpass.app/docs/modules/web-components) pinned at 0.1.26. The SDK owns the connection, approval and conversation UI. Free answers are disabled.
5. The single read-only tool takes no arguments. Its result contains only the selected ID, title, date and changes. Each release has separate instructions. This limits the evidence supplied to the model. An answer still needs to be checked against the notes.

## Architecture

Both clients use the same four layers. The shared catalog and the HTTPS link are the only contracts between clients.

| Layer | Android | Web |
| --- | --- | --- |
| Application | `PocketReleaseApplication` creates the shared repository. `MainActivity` wires the theme, ViewModel and an activity-scoped browser launcher. `application/navigation` handles the external route and HTTPS origin. | `application/main.ts` reads the URL and host configuration and wires the repository, view and AI Connect adapter. The SDK stays in application infrastructure. |
| Presentation | `presentation/release` owns Compose screens, selection, Back and retry. | `presentation/companion` renders notes and manages loading, unavailable and retry states. |
| Domain | `ReleaseId` validates version strings. `ReleaseCatalog` enforces unique IDs. Repository and launcher contracts use these types. | The catalog validates records. `ReleaseSession` limits the tool to one release. Repository and chat contracts are independent of the DOM and SDK. |
| Data | The asset source reads text, the JSON parser checks field types and the repository runs both off the main thread. | The bundled repository checks the shape of the imported JSON before constructing a catalog. |

Application wires the other layers. Presentation and Data can each depend on Domain and their own layer. Features in Presentation communicate through callbacks composed by Application. Domain has no dependencies on the other layers. The [Android](PocketRelease-Android/app/src/test/java/dev/pocketrelease/ArchitectureTest.kt) and [web](PocketRelease-Web/test/architecture.test.ts) unit tests check these boundaries.

`ReleaseLoadResult` lives beside `ReleaseRepository` because it describes the outcome of that operation. Android distinguishes an unreadable asset from invalid notes and keeps the selected ID through a failed load. Retry ignores duplicate taps. Recreating the activity restores the selection without replaying a browser launch.

## Setup

### Web

Use Node.js 24.12 or newer and npm. From the repository root in PowerShell, run these commands when ready to test locally.

```powershell
Set-Location .\PocketRelease-Web
npm.cmd ci
npm.cmd run dev
```

Open [the latest milestone](http://127.0.0.1:5173/?release=v1.3.0) in a browser. The release selector is required. A blank site key is expected locally. The SDK can warn about it and still offer AI Wallet and OpenRouter sign-in. Desktop Chrome offers the extension. Android Chrome offers **Use TensorPass** when local access is available.

For OpenRouter, keep the original release tab open during sign-in. If the provider returns without the release selector, the AI Connect callback matches the pending request and sends the result to the original tab or restores its release URL. An unmatched return opens no release. Reopen the release to start again. Keep the return URL private.

Outside localhost or 127.0.0.1, the chat requires HTTPS and a host-specific [public site key](https://tensorpass.app/docs/quickstart/site-key) in `PocketRelease-Web/.env.local` as `VITE_TENSORPASS_SITE_KEY`. Rebuild after setting it. Never put provider credentials in this project.

### Android

Install **Android SDK Platform 37.1** and Build Tools 36.0.0 in Android Studio's SDK Manager. Set the SDK location in Android Studio or through `ANDROID_HOME`. Compose 1.13.1 requires the 37.1 minor API level at compile time. The app still targets API 37 and runs on Android 10 (API 29) and later.

Use JDK 17 or newer to launch the Gradle 9.6.0 wrapper. The checked-in Gradle daemon configuration requests JDK 25. The app targets Java 17 bytecode. The first sync needs access to Gradle, Google Maven, Maven Central and the configured JDK resolver if JDK 25 is missing.

By default the app keeps questions disabled until an HTTPS origin is provided. For a local integration build, set `-PcompanionOrigin=https://localhost:4173`. Use a bare origin with an optional port and no credentials, path, query or fragment.

## Verification

Run the following checks separately when the relevant environment is available. The commands below are a checklist. No results are implied.

From `PocketRelease-Web` after installing the dependencies, stop any servers using ports 5173 and 4173. Playwright starts both servers itself.

```powershell
npm.cmd run typecheck
npm.cmd test
npm.cmd run build
npx.cmd playwright install chromium --only-shell
npm.cmd run e2e
```

Playwright runs the same checks against Vite development (5173) and production preview (4173) in Chromium with the Pixel 7 browser profile. It checks the wallet intent's destination, Android package and selected release URL. It also covers blocked device access and recovery, all releases in one tab, invalid links and recovery from SDK load failure. The preview screenshot goes to `test-results/companion.png`.

The sign-in tests simulate OpenRouter authorization and key exchange in a popup and in the same tab. The conversation test supplies a simulated extension provider. The real AI Connect component calls the release tool and returns the selected notes to that provider. These tests cannot verify a live account, a model's answer or an Android wallet session.

From `PocketRelease-Android` without a device

```powershell
.\gradlew.bat testDebugUnitTest lintDebug assembleDebug
```

Run both Compose configurations on a dedicated device or emulator with Chrome enabled. Set `ANDROID_SERIAL` to that device's serial if multiple devices are connected. Both configurations check recreation and Back. The first checks the disabled action. The second intercepts the Custom Tab and full-browser intents. Tests specific to the other configuration are skipped by design.

```powershell
.\gradlew.bat connectedDebugAndroidTest
.\gradlew.bat "-PcompanionOrigin=https://localhost:4173" connectedDebugAndroidTest
```

### Manual Android and wallet checks

Use a localhost certificate trusted by the Android browser. Keep TLS files outside the repository. Set the PowerShell environment variables `POCKETRELEASE_CERT` and `POCKETRELEASE_KEY` to the certificate and key file paths. From the web directory, run `npm.cmd run preview` after a production build. In another terminal, with a single dedicated device connected, run the following from the Android directory.

```powershell
adb reverse --no-rebind tcp:4173 tcp:4173
.\gradlew.bat "-PcompanionOrigin=https://localhost:4173" installDebug
adb shell am start -n dev.pocketrelease/.MainActivity
```

Open the app and check the direct [HTTPS link](https://localhost:4173/?release=v1.3.0) in Android Chrome, the Custom Tab and the full browser separately. Remove only the forwarding rule you created with `adb reverse --remove tcp:4173` after the session.

- For OpenRouter, check that sign-in restores the same release URL and chat heading in each browser mode. The URL should no longer contain the sign-in code or state. Close the Custom Tab to return directly to the Android detail if Back navigates through sign-in history.
- Record Android, browser and TensorPass versions. Follow the [TensorPass mobile guide](https://tensorpass.app/docs/phones#android). Tap **Use TensorPass**. For **Stay in Chrome**, have the owner approve the site in the wallet, return to the same Chrome tab and verify a wallet-backed answer (`host: local`). **Open it here** uses the app's own browser (`host: app`). Record the two paths separately.
- If **Use TensorPass** is missing, check Chrome's site permissions for **Apps on device**. When access is blocked, the notes should remain readable. Restoring access should bring back the wallet button. If tapping it leaves you on the same page, confirm that [TensorPass](https://play.google.com/store/apps/details?id=app.tensorpass.aiwallet) is installed. An emulator without the Play Store may have no handler for either the wallet or its store listing.
- An intent request alone, a free response, a desktop extension or a web sign-in cannot establish an Android wallet connection.
- Check denial, cancellation, missing wallet, missing browser and reopening a link. Rotate, background and restore the app. Check that Back returns to the list.
- In v1.3.0, ask what happens if chat fails to load. The answer should mention that the notes stay visible and **Try again** reloads the page. Ask whether conversations sync across devices. The notes do not say. Switch to v1.2.0 and ask about chat recovery again. The assistant should stick to the architecture notes and acknowledge the missing detail.

### 55-second demo outline after wallet verification

Spend 10 seconds picking v1.3.0, 15 seconds opening the companion and showing the verified handoff, 15 seconds asking about chat recovery, 10 seconds asking about cross-device sync and 5 seconds returning to the same release. Keep private account information out of the recording.
