# PocketRelease

PocketRelease uses its own Git history to show how the Android reader and web assistant were built. Browse development milestones offline on Android, then select a version to ask questions about its notes in the web companion using TensorPass AI Connect.

**Android wallet verification is incomplete.** Custom Tabs and full Chrome opened the selected release on Android 17. Site approval, a wallet-backed answer and the return from TensorPass still need a device with the wallet installed and configured.

## Reviewer quick start

1. Open [PocketRelease-Android](PocketRelease-Android/) in Android Studio and run the debug app. The default build works offline and disables browser actions. Select v1.3.0, rotate the device and use Back to check selection and navigation.
2. Follow [Web setup](#web) to open the same milestone locally. The [automated checks](#verification) run without a provider account. A live answer uses the visitor's account and may cost credits.
3. Use [the Android integration setup](#manual-android-and-wallet-checks) for a trusted HTTPS build and the two browser actions.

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

Each milestone has its own system prompt. AI Connect also scopes saved web-account conversations to a particular sign-in. Web-account conversations saved before this security update lack that identity and start fresh on upgrade. See the [TensorPass changelog](https://tensorpass.app/docs/changelog).

## How a question reaches the browser

1. Android reads the bundled catalog on an I/O dispatcher. The ViewModel restores only the selected ID and looks up its notes again. Back returns to the list.
2. The Android route builder accepts a configured HTTPS origin and a known ID. It creates a root URL such as `https://localhost:4173/?release=v1.3.0`. No URL, prompt, credentials or notes come from an external intent.
3. **Ask about this release** opens a Custom Tab. **Open in full browser** is available if the tab or wallet handoff fails. Android keeps the current detail open and makes no assumption about approval.
4. The web companion accepts exactly one matching release ID. It renders notes first, then loads the bundled [AI Connect Web Component](https://tensorpass.app/docs/modules/web-components). Both `@tensorpass/aiconnect` and `@tensorpass/aiconnect-elements` are pinned to 0.1.27 with SHA-512 integrity entries. The SDK owns the connection, approval and conversation UI. Free answers are disabled.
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

**Android wallet binding.** On the first handoff, TensorPass can open the origin root with a one-time fragment and no release query. Serve the root directly without redirecting it. The [SDK client](PocketRelease-Web/src/application/infrastructure/ai-connect/wallet-landing.ts) consumes the fragment and attempts to resume the pending session. The landing shows no release, chat or success claim. Continue in the original release tab. Never record the fragment or share a callback URL.

**OpenRouter.** Keep the original release tab open during sign-in. AI Connect sends the result to the opener or restores the initiating release in the same tab, even if the provider drops the selector or names another known release. Empty, unknown or duplicate selectors and unmatched or ambiguous results open no release. Reopen the release to start again. If the widget fails to load during sign-in, the notes stay visible and **Try again** reloads the clean release URL. Sign in again after retrying.

Outside localhost or 127.0.0.1, the chat requires HTTPS and a host-specific [public site key](https://tensorpass.app/docs/quickstart/site-key) in `PocketRelease-Web/.env.local` as `VITE_TENSORPASS_SITE_KEY`. Rebuild after setting it. Never put provider credentials in this project.

### Android

Install **Android SDK Platform 37.1** and Build Tools 36.0.0 in Android Studio's SDK Manager. Set the SDK location in Android Studio or through `ANDROID_HOME`. Compose 1.13.1 requires the 37.1 minor API level at compile time. The app still targets API 37 and runs on Android 10 (API 29) and later.

Use JDK 17 or newer to launch the Gradle 9.6.0 wrapper. The checked-in Gradle daemon configuration requests JDK 25. The app targets Java 17 bytecode. The first sync needs access to Gradle, Google Maven, Maven Central and the configured JDK resolver if JDK 25 is missing.

By default the app keeps questions disabled until an HTTPS origin is provided. For a local integration build, set `-PcompanionOrigin=https://localhost:4173`. Use a bare origin with an optional port and no credentials, path, query or fragment.

## Verification

### Local results

The Android run used an Android 17 emulator (API 37) with Chrome 145.0.7632.218. The latest Playwright run used installed Chrome 159 with a Pixel 7 profile and alternate local ports because the default ports were occupied. Both clients used the same four-record catalog.

| Check | Result |
| --- | --- |
| Web, Node 24.13.1 and npm 11.8.0 | Clean `npm ci`, typecheck and production build passed. 19 of 19 unit and architecture tests passed. |
| Playwright | 28 of 28 checks passed on Vite development and 28 of 28 on production preview. |
| Android | 15 of 15 unit and architecture tests passed. Debug APK built. Debug lint reported 0 errors and 5 dependency update warnings for ASM, the Compose compiler plugin, both coroutine dependencies and JSON. |
| Android instrumentation | Without an origin, 2 passed and 2 configuration-specific tests skipped. With HTTPS, 3 passed and 1 skipped. Browser intents were intercepted. |
| Android Chrome, fresh HTTPS origin | Custom Tab and full Chrome opened v1.3.0 and requested the TensorPass package with the selected URL. With the wallet absent, notes and connection options remained available. Closing the tab or leaving Chrome returned to the same Android detail. |
| OpenRouter recovery on Android Chrome | A simulated same-tab sign-in started on v1.3.0 and returned with v1.2.0. Chrome restored the clean v1.3.0 URL and matching chat heading with one simulated code exchange. |
| First handoff | With a synthetic fragment, the SDK removed the fragment and attempted the local connection. The original release stayed open. No wallet completed this exchange. |

**Still unverified.** TensorPass was absent, so no wallet version was available. Real approval, cancellation inside the wallet, answers in Chrome and the app's own browser, and returning from a wallet-backed session require a configured device.

### Reproduce the checks

From `PocketRelease-Web` after installing the dependencies, stop any servers using ports 5173 and 4173. Playwright starts both servers itself.

```powershell
npm.cmd run typecheck
npm.cmd test
npm.cmd run build
npx.cmd playwright install chromium --only-shell
npm.cmd run e2e
```

Playwright runs the same checks against Vite development (5173) and production preview (4173) in Chromium with the Pixel 7 browser profile. It checks the wallet intent's destination, Android package and selected release URL. It also covers blocked device access and recovery, all releases in one tab, invalid links and recovery from SDK load failure. The preview screenshot goes to `test-results/companion.png`.

The tests simulate OpenRouter sign-in in a popup and in the same tab. They also sign out on a different release and verify that the next sign-in cannot see the earlier transcript or send it to the provider. Simulated extension and in-app providers exercise the real component and scoped tool. The binding test starts a handoff, supplies a synthetic return in a second tab and intercepts the SDK's socket attempt. No live model or wallet is needed for these checks.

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

Use a localhost certificate trusted by the Android browser. Keep TLS files outside the repository. Set the PowerShell environment variables `POCKETRELEASE_CERT` and `POCKETRELEASE_KEY` to the certificate and key file paths. From the web directory, run `npm.cmd run preview` after a production build. For a first handoff, use a previously unused origin. For example, run `npm.cmd run preview -- --port 42173 --strictPort` and substitute that port for 4173 throughout the steps below. In another terminal, with a single dedicated device connected, run the following from the Android directory.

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
- Check cancellation before granting approval. Confirm that leaving the browser preserves the selected release and that reopening the link works. Check missing-wallet and missing-browser recovery separately. Rotate, background and restore the app. Check that Back returns to the list.
- In v1.3.0, ask what happens if chat fails to load. The answer should mention that the notes stay visible and **Try again** reloads the page. Ask whether conversations sync across devices. The notes do not say. Switch to v1.2.0 and ask about chat recovery again. The assistant should stick to the architecture notes and acknowledge the missing detail.

### Reviewer demo

1. Select v1.3.0 offline. Rotate and show that the same notes stay open.
2. Open the Custom Tab. Show the matching version and the two account options. If using a live wallet, choose **Stay in Chrome** and approve privately.
3. With a connected account, ask about chat recovery and cross-device sync. Compare both answers with the visible notes. Identify the actual provider used. Without an account, show the automated release-isolation test and label the provider as simulated.
4. Close the browser and show the original Android detail. Keep credentials, account details and sign-in URLs out of recordings.
