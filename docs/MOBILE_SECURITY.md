# GoJobSync Mobile App Security Report

## Must-Have Security Features

- **1. HTTPS only in production — Added**
  - `app.json` configures `expo-build-properties` with `android.usesCleartextTraffic: false`.
  - `lib/api.ts` blocks `http://`, `localhost`, and `192.168.x.x` in release (`!__DEV__`) builds while allowing local LAN IP during development.
  - **Phone test**: Build `preview` APK (`eas build -p android --profile preview`) with `EXPO_PUBLIC_API_URL=https://www.gojobsync.com` and verify all API calls use HTTPS.
- **2. Secrets scan — Done**
  - `e:\jobsync-mobile\jobsync-mobile\.env` contains only `EXPO_PUBLIC_API_URL`. Zero `SUPABASE_SERVICE_ROLE_KEY`, `JWT_SECRET`, or `SMTP` secrets exist in mobile code.
- **3. Session & expiry handling — Added**
  - 15-minute access token + 30-day rotating refresh token (`lib/api.ts`, `lib/auth.tsx`), 30-day inactivity timeout, full storage + React Query cache clear on logout, and `"Your session has expired. Please log in again."` alert (`notifySessionExpired`).
  - **Phone test**: Log out or revoke refresh session on backend, then perform an action in app → shows `"Your session has expired. Please log in again."`.
- **4. App Lock (Biometric / PIN) — Added**
  - Settings toggle `"Unlock with fingerprint / Face ID"` (`app/settings.tsx`, `lib/biometrics.ts`).
  - `app/_layout.tsx` prompts `promptAppLock()` on app open and when returning from background after >5 minutes (`300_000 ms`), falling back to device PIN and skipping if biometrics are not enrolled.
  - **Phone test**: Enable Biometric Login in Settings, background the app for >5 minutes (or force-close and reopen) → biometric/PIN prompt appears before unlocking.
- **5. Privacy screen (App Switcher Shield) — Added**
  - `components/PrivacyOverlay.tsx` covers the screen with a plain navy (`#071F45`) + GoJobSync logo screen whenever `AppState` becomes `inactive` or `background`.
  - **Phone test**: Open Recent Apps / App Switcher on Android or iOS → preview shows plain navy GoJobSync shield instead of private profile/messages.
- **6. Screenshot & screen recording blocking — Added**
  - `usePreventScreenCapture()` / `preventScreenCaptureAsync` enabled on `app/login.tsx`, `app/register.tsx`, `app/verify-email.tsx`, `app/reset-password.tsx`, `app/settings.tsx` (Change Password modal), and `components/PdfViewerModal.tsx`; allowed on Home/Jobs/Saved.
  - **Phone test**: Try taking a screenshot on Login, Register, OTP, Reset Password, Change Password, or PDF Viewer → blocked by OS; works on Home/Jobs.
- **7. Deep link auth & fallback — Added**
  - `components/ui.tsx` (`AuthGate`) passes `returnTo` to `/login`, `app/login.tsx` redirects back to `returnTo` after login, and `app/[...missing].tsx` redirects unknown deep links to Home (`/`).
  - **Phone test**: While logged out, open a protected deep link (`thejobsync://packages`) → goes to Login and returns to Packages after signing in; open `thejobsync://unknown-path` → goes to Home.
- **8. Cached resume files — Done**
  - Resumes open via short-lived signed URLs or in-memory WebView (`PdfViewerModal.tsx`) without saving files into public storage.
- **9. Release console log removal — Done**
  - `babel.config.js` removes `console.log` in production (`transform-remove-console`); debug logs in `lib/api.ts` and `app/login.tsx` are wrapped in `__DEV__`.

## Recommended Security Features

- **10. Two-step verification (Email OTP) toggle — Done**: Available in Settings (`app/settings.tsx`) backed by `twoFactorEnabled`.
- **11. "Log out of all devices" & password change logout — Done**: Available in Settings (`app/settings.tsx`), revoking all refresh sessions and invalidating JWTs.
- **12. "New login" alert email — Added**: `app/api/mobile/auth/login/route.ts` sends `"New login to your GoJobSync account"` with device name and IST timestamp (no exact location) when signing in.
- **13. `expo-updates` code signing — Not applicable**: `expo-updates` is disabled (`expo.modules.updates.ENABLED = "false"`).
- **14. Play Integrity (Android) / App Attest (iOS) — Pending (Report only)**: Requires Google Cloud Play Integrity API + Apple App Attest server-side challenge-response verification and native EAS builds.

## Optional (Report Only)

- **15. Rooted / jailbroken device warning**: Can be added via `Device.isRootedExperimentalAsync()` from `expo-device` to display a non-blocking warning alert on launch.
- **16. Certificate pinning**: Pins TLS public key hashes in native HTTP stacks; **risk**: rotating the SSL certificate on `gojobsync.com` without shipping a backup pin in advance locks out existing app versions until users update.

## Packages Installed & `app.json` Changes

- **New package**: `expo-build-properties` (added to `package.json`).
- **`app.json` change**: Added `["expo-build-properties", { "android": { "usesCleartextTraffic": false } }]` under `expo.plugins`.
- **Files changed**: `app.json`, `app/_layout.tsx`, `app/login.tsx`, `app/register.tsx`, `app/settings.tsx`, `app/[...missing].tsx`, `components/PrivacyOverlay.tsx`, `components/PdfViewerModal.tsx`, `components/ui.tsx`, `lib/api.ts`, `lib/auth.tsx`, `lib/biometrics.ts`, and backend `app/api/mobile/auth/login/route.ts`.

## Windows PowerShell Commands

```powershell
# 1. Install package (do NOT run npx expo prebuild)
Set-Location "e:\jobsync-mobile\jobsync-mobile"
npx expo install expo-build-properties

# 2. Run expo-doctor
Set-Location "e:\jobsync-mobile\jobsync-mobile"
npx expo-doctor

# 3. Build Android preview APK
Set-Location "e:\jobsync-mobile\jobsync-mobile"
eas build -p android --profile preview
```

