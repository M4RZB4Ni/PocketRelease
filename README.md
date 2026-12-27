# PocketRelease

PocketRelease is a Kotlin and Jetpack Compose app that lets you browse four milestones from this project's Git history offline. Select a milestone to open its notes in a Chrome Custom Tab and ask TensorPass AI Connect about **that version only**.

**Start with the [offline Android demo](#offline-android-demo).** It needs no server, wallet or account. Watch how the app preserves the selected release across rotation and browser handoff.

| Android · Material 3 | Web companion · Playwright preview before sign-in |
| :---: | :---: |
| <img src="docs/screenshots/android-releases.png" height="390" alt="Android release list showing the four PocketRelease milestones"> | <img src="docs/screenshots/web-companion.png" height="390" alt="The v1.3.0 web companion showing recovery notes and the TensorPass and OpenRouter options"> |

## Offline Android demo

1. Open [PocketRelease-Android](PocketRelease-Android/) in Android Studio. Keep [PocketRelease-Shared](PocketRelease-Shared/) beside it. Use Android SDK Platform 37.1, Build Tools 36.0.0 and an API 29+ device. The Gradle wrapper needs JDK 17+ to start and requests JDK 25 for the daemon. Allow network access for the first sync.
2. Run the default debug build. Disconnect the device from the network and open **v1.3.0 · Clearer errors and chat recovery**. The notes come from the APK. **Ask about this release** is disabled until an HTTPS origin is configured.
3. Rotate the device. The same detail should remain open. Press system Back to return to the list, then select **v1.2.0 · A shared architecture** to check that the notes change.

## How the integration works

- **Android state.** The [repository](PocketRelease-Android/app/src/main/java/dev/pocketrelease/data/repository/BundledReleaseRepository.kt) reads the [shared catalog](PocketRelease-Shared/releases.json) on an I/O dispatcher. The [ViewModel](PocketRelease-Android/app/src/main/java/dev/pocketrelease/presentation/release/ReleaseViewModel.kt) saves only the selected ID in `SavedStateHandle` and resolves it against the catalog on restoration.
- **Browser handoff.** [ReleaseRoute](PocketRelease-Android/app/src/main/java/dev/pocketrelease/application/navigation/ReleaseRoute.kt) launches the browser on a click. Restoring Compose state cannot replay that click. [CompanionRoute](PocketRelease-Android/app/src/main/java/dev/pocketrelease/application/navigation/CompanionRoute.kt) builds the URL from a configured HTTPS origin and a validated ID. **Open in full browser** provides a second route.
- **AI Connect.** The TypeScript companion renders the notes before loading the [inline chat component](PocketRelease-Web/src/application/infrastructure/ai-connect/chat.ts). If loading fails, the notes stay visible and **Try again** reloads the page. Free answers are disabled.
- **Answer scope.** The [read-only tool](PocketRelease-Web/src/application/infrastructure/ai-connect/tools.ts) accepts no arguments and returns only the selected ID, title, date and changes. The [instructions](PocketRelease-Web/src/application/infrastructure/ai-connect/instructions.ts) tell the model to acknowledge missing information. For example, v1.3.0 describes chat recovery but says nothing about cross-device sync.

Both clients separate Application, Presentation, Domain and Data. [Android](PocketRelease-Android/app/src/test/java/dev/pocketrelease/ArchitectureTest.kt) and [web](PocketRelease-Web/test/architecture.test.ts) tests enforce the dependency boundaries. The version labels group development work into milestones. The [verification record](PocketRelease-Fix-Report.md) links each to its Git history.

## Verified results

At [`fbc2ee20`](https://github.com/M4RZB4Ni/PocketRelease/commit/fbc2ee20e35c5a66c8246f5c705a9659536b33c5), **95 automated test executions passed**, with zero failures and three configuration-specific skips. That includes 34 unit and architecture tests, 56 browser executions with simulated providers and five Android instrumentation passes with browser intents intercepted.

**Genuine wallet test.** On an Android 17 Pixel 7 emulator, Chrome launched the official TensorPass 0.2.6 wallet. The owner approved `localhost` and the wallet retained the site. Android recorded five crashes in the TensorPass process during **Stay in Chrome**. The cause is unknown. **Open it here** reached the internal browser, where WebView rejected the local certificate (`ERR_CERT_AUTHORITY_INVALID`). Returning after both failures preserved v1.3.0.

**Live wallet-backed answers remain unverified.** See the [test matrix, device evidence and reproduction commands](PocketRelease-Fix-Report.md#automated-checks).

## Run the companion

With Node.js 24.12+ and npm, run these PowerShell commands from the repository root.

```powershell
Set-Location PocketRelease-Web
npm.cmd ci
npm.cmd run dev
```

Open [v1.3.0](http://127.0.0.1:5173/?release=v1.3.0) and [v1.2.0](http://127.0.0.1:5173/?release=v1.2.0). Compare the headings, notes and suggested questions. The root alone rejects ordinary visits without a release. Local development works without a site key. Asking a live question requires your own account and may use credits.

### Optional Android handoff

Use one connected test device with Chrome, ADB on your PATH and a localhost certificate trusted by that browser. Stop the dev server. From `PocketRelease-Web`, set `POCKETRELEASE_CERT` and `POCKETRELEASE_KEY` to the certificate and private key file paths outside the repository. Run `npm.cmd run build` followed by `npm.cmd run preview`.

Use a second PowerShell terminal at the repository root to install and launch the configured build.

```powershell
Set-Location PocketRelease-Android
adb reverse --no-rebind tcp:4173 tcp:4173
.\gradlew.bat "-PcompanionOrigin=https://localhost:4173" installDebug
adb shell am start -n dev.pocketrelease/.MainActivity
```

Select v1.3.0, tap **Ask about this release**, check the matching version and close the tab. Try **Open in full browser** separately. Remove the forwarding rule you created with `adb reverse --remove tcp:4173`. Stop at any certificate warning. Chrome and the wallet's WebView can trust different issuers.

For a non-local origin, use HTTPS and set `VITE_TENSORPASS_SITE_KEY` in `PocketRelease-Web/.env.local` to the hostname's [public site key](https://tensorpass.app/docs/quickstart/site-key) before building. Serve `/` directly so the SDK can consume the first-time wallet binding fragment. Never record callback URLs or put account credentials in the project.
