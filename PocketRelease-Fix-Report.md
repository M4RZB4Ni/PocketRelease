# PocketRelease fix report

**Verdict — NOT READY TO SEND.** The callback defects are fixed. The only remaining blocker is evidence of a real TensorPass wallet session on Android.

## What changed

- Sign-in returns to the initiating release even when the provider drops the release ID or supplies another known ID.
- Empty, unknown and duplicate release IDs are rejected without opening chat or exchanging a code. Failed callbacks clear OAuth parameters. If the widget fails to load, the notes remain visible and retry cannot replay the code.
- Added eight browser regression cases, fixed an ambiguous status-message assertion and updated the README. Android source, SDK pins and the lockfile are unchanged.

## Verification

| Check | Result |
| --- | --- |
| Web typecheck and production build | Passed |
| Web unit and architecture tests | 19/19 passed |
| Playwright on installed Chrome 159 using alternate ports | 28/28 development and 28/28 production passed |
| Android unit and architecture tests | 15/15 passed |
| Android debug build and lint | Built successfully, 0 errors and 5 dependency-update warnings |
| Android 17 emulator with Chrome 145 | Simulated OpenRouter returned v1.2.0. The clean v1.3.0 URL and chat heading were restored with exactly one code exchange. |

## Remaining blocker

The connected emulator had no TensorPass wallet. A configured Android device is needed to demonstrate site approval, a grounded answer about v1.3.0 chat recovery, an acknowledgement that the notes do not address cross-device sync, and a return to the same Android release. Record the Android, browser and wallet versions and keep sign-in details private.
