# PocketRelease engineering verification

[Reviewer walkthrough](README.md) · [Tested commit `fbc2ee20`](https://github.com/M4RZB4Ni/PocketRelease/commit/fbc2ee20e35c5a66c8246f5c705a9659536b33c5) · 27 December 2026

## Automated checks

| Suite | Passed | Skipped | What it exercised |
| --- | ---: | ---: | --- |
| Android unit and architecture | 15 | 0 | Catalog loading, saved state, route validation and dependencies |
| Web unit and architecture | 19 | 0 | Release resolution, evidence scope, SDK configuration and dependencies |
| Playwright · development | 28 | 0 | Release links, SDK component, simulated providers and recovery |
| Playwright · production preview | 28 | 0 | The same cases against the built assets |
| Android instrumentation · no origin | 2 | 2 | Recreation, Back and disabled browser action |
| Android instrumentation · HTTPS origin | 3 | 1 | Recreation, Back and intercepted Custom Tab and full-browser intents |
| **Total executions** | **95** | **3** | **0 failures** |

The three skips reflect mutually exclusive build configurations. The browser suite used installed Chrome 159 with a Pixel 7 profile on alternate local ports. Clean installation, typecheck and production build passed with Node.js 24.13.1 and npm 11.8.0. The Android debug APK built successfully. Debug lint reported zero errors and five dependency-update warnings.

### What the browser tests establish

- [OpenRouter callbacks](PocketRelease-Web/e2e/sign-in.spec.ts) return to the initiating release in a popup or the same tab, even if the provider drops the selector or names another known release. Invalid selectors cannot exchange a code. Cleanup prevents retry from replaying a failed callback.
- On Android Chrome, a simulated return naming v1.2.0 restored the original v1.3.0 URL and chat heading with one simulated exchange. Switching web accounts in Playwright kept the first transcript out of both the second account's UI and its model request.
- [Conversation tests](PocketRelease-Web/e2e/conversation.spec.ts) used simulated providers. The [binding test](PocketRelease-Web/e2e/wallet-landing.spec.ts) used a synthetic fragment and intercepted the connection attempt. These checks do not establish wallet approval or a live answer.

## Android wallet acceptance

The device was a Google Play Pixel 7 emulator running Android 17 (API 37, x86_64). Chrome and Android System WebView were both 145.0.7632.218. The official Play Store wallet was TensorPass 0.2.6 (2006). Both `@tensorpass/aiconnect` and `@tensorpass/aiconnect-elements` were 0.1.27.

From v1.3.0, **Ask about this release** opened the production preview at `https://localhost:4173/?release=v1.3.0` in a Custom Tab. **Use TensorPass** launched the wallet. The owner approved the site and the wallet retained `localhost` in its site list.

| Genuine handoff | Observation |
| --- | --- |
| Stay in Chrome | Android recorded five `NullPointerException` crashes in `app.tensorpass.aiwallet`, including a retry with the wallet already unlocked. The first frames were `w3.a`, `ao2.getValue` and `ja1.b`. Chrome still offered **Use TensorPass**. No connected `host: local` was observed. |
| Open it here | The internal browser opened. WebView rejected the local certificate on the first load and retry with `ERR_CERT_AUTHORITY_INVALID` (-202). The page could not initialize AI Connect or report `host: app`. |

The traces identify the process that crashed. The cause and any role of the emulator remain unknown. No physical device was tested. Cancelling the browser choice or returning after either failure preserved v1.3.0. Recreating PocketRelease while the Custom Tab was open also restored the selection without launching the browser again.

**No live wallet-backed question was sent.** Grounding, isolation across live conversations and the return after a successful answer remain unverified. These are the expected results from the [catalog](PocketRelease-Shared/releases.json).

| Question | Expected scope |
| --- | --- |
| v1.3.0 · What happens if chat fails to load? | Notes stay visible. **Try again** reloads the page. |
| v1.3.0 · Do conversations sync across devices? | The notes do not say. Neither support nor lack of support can be inferred. |
| v1.2.0 · What happens if chat fails to load? | The architecture milestone does not cover recovery. The v1.3.0 transcript should stay separate. |

## Reproduce the automated checks

Use the [README prerequisites](README.md#offline-android-demo). Start each block at the repository root in PowerShell. For instrumentation, connect one test device with Chrome enabled. The browser intents are intercepted, so the HTTPS variant needs no running server.

```powershell
Set-Location PocketRelease-Android
.\gradlew.bat testDebugUnitTest lintDebug assembleDebug
.\gradlew.bat connectedDebugAndroidTest
.\gradlew.bat "-PcompanionOrigin=https://localhost:4173" connectedDebugAndroidTest
```

For the web suite, free ports 5173 and 4173 first. The checked-in Playwright configuration starts both Vite servers and uses Chromium by default.

```powershell
Set-Location PocketRelease-Web
npm.cmd ci
npm.cmd run typecheck
npm.cmd test
npm.cmd run build
npx.cmd playwright install chromium --only-shell
npm.cmd run e2e
```

## Milestones in Git

The [shared catalog](PocketRelease-Shared/releases.json) groups development work by feature. These labels are independent of Android package versions.

| Milestone | Supporting history |
| --- | --- |
| v1.0.0 · Offline release history | [Saved selection](https://github.com/M4RZB4Ni/PocketRelease/commit/50f197b) and [Compose screens](https://github.com/M4RZB4Ni/PocketRelease/commit/11f0171) |
| v1.1.0 · Ask about a release | [Browser handoff](https://github.com/M4RZB4Ni/PocketRelease/commit/f52bc2e) and [scoped tool](https://github.com/M4RZB4Ni/PocketRelease/commit/c18c559) |
| v1.2.0 · A shared architecture | [Layer boundaries and dependency injection](https://github.com/M4RZB4Ni/PocketRelease/compare/b706789...2003094) |
| v1.3.0 · Clearer errors and chat recovery | [Release resolution, retry and isolation](https://github.com/M4RZB4Ni/PocketRelease/compare/2003094...f0cd551) |
