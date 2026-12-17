# GoJobSync Store-Readiness Audit (Google Play & Apple App Store)

## A. Build & Config

- **Expo SDK & React Native versions — Pass**: Expo `~58.1.4`, React Native `0.88.2`, React `19.3.0` (`package.json`).
- **Android SDK versions — Not confirmed (needs verification in EAS/Gradle)**: `android/app/build.gradle` delegates `compileSdk`, `targetSdkVersion`, and `minSdkVersion` to `rootProject.ext` (Expo SDK 58 defaults). Verify `targetSdkVersion` and `compileSdkVersion` resolve to `36+` in the EAS build log or add `expo-build-properties` if needed.
- **App version, versionCode & buildNumber — Fixed**: `version: "1.0.0"`, `android.versionCode: 1`, `ios.buildNumber: "1"` in `app.json` and `android/app/build.gradle`.
- **eas.json production profiles — Fixed**: `android` builds `app-bundle` (AAB); `ios` sets `buildConfiguration: "Release"`. Note: confirm Xcode 26 / iOS 26 SDK image in EAS when building for App Store Connect.
- **App identity & branding — Pass (with note)**:
  - Name: `GoJobSync`
  - Android Package / iOS Bundle ID: `com.thejobsync.jobseeker`
  - Icon (`./assets/icon.png`), Splash (`./assets/splash.png`, `#ECFEFF`), Adaptive Icon (`./assets/adaptive-icon.png`, `#98E8DE` — note: your earlier branding set `#98E8DE`; if you want `#75EAF0`, update `android.adaptiveIcon.backgroundColor` in `app.json`).
  - **expo-doctor check**: `19/20` checks passed (`react-native-worklets` installed; Expo patch versions synced). Remaining 1 notice: `android/` folder exists alongside `app.json` native properties, so run `npx expo prebuild --clean` before EAS builds or remove `android/` if using CNG.
- **Production API URL & HTTPS enforcement — Pass**: `eas.json` sets `EXPO_PUBLIC_API_URL=https://www.gojobsync.com` for both `preview` and `production`, and `lib/api.ts` blocks `http://`, `localhost`, and `192.168.x.x` in release (`!__DEV__`) builds.
- **Release build hygiene — Pass**: `babel.config.js` strips `console.log` in production, floating dev Tools button is hidden when `!__DEV__`, and `[API Error]` logs only run inside `__DEV__`.

---

## B. Permissions & Privacy

- **AndroidManifest permissions — Fixed**: Removed unused `RECORD_AUDIO` and dev-only `SYSTEM_ALERT_WINDOW` from `android/app/src/main/AndroidManifest.xml` and added `android.blockedPermissions` in `app.json`. Kept only `INTERNET`, `USE_BIOMETRIC`, `USE_FINGERPRINT`, `VIBRATE`, and legacy `maxSdkVersion="32"` storage permissions.
- **iOS Info.plist purpose strings — Fixed**: Added `NSPhotoLibraryUsageDescription`, `NSCameraUsageDescription`, `NSLocationWhenInUseUsageDescription`, and `NSFaceIDUsageDescription` to `app.json`.
- **Just-in-time permission prompts — Pass**: Location is requested only on user tap (`JobsNearYou` / `jobs.tsx`), Photo Library only when uploading a photo (`profile.tsx`), and Push Notifications only after login (`auth.tsx`).
- **iOS Privacy Manifest (`PrivacyInfo.xcprivacy`) — Fixed**: Added `ios.privacyManifests` (`NSPrivacyAccessedAPITypes`: UserDefaults `CA92.1`, FileTimestamp `C617.1`, SystemBootTime `35F9.1`, DiskSpace `E174.1`) in `app.json`.
- **Privacy Policy & Terms links — Fixed**: Updated `register.tsx` and added clickable links in `settings.tsx` and `AppDrawer.tsx` pointing to `https://www.gojobsync.com/privacy-policy` and `https://www.gojobsync.com/terms-and-conditions`.
- **Google Play Data Safety & Apple Privacy Nutrition Label Answers**:
  - **Personal Info (Name, Email, Phone)**: Collected for account creation, authentication, and job applications; encrypted in transit (HTTPS); not sold/shared for advertising; deletable via Settings → Delete Account.
  - **Photos & Files (Profile Photo, PDF Resume)**: Collected when user uploads them for candidate profile and job applications; encrypted in transit; shared only with employers the candidate applies to; deletable anytime.
  - **Approximate / Precise Location**: Collected only when user taps nearby-jobs filter; used to filter local jobs; not shared for tracking.
  - **App Activity & Device ID (Expo Push Token)**: Collected after login permission for job/message push notifications; deleted on logout and account deletion.

---

## C. Account Deletion

- **In-app deletion — Pass**: Profile → Settings → Delete Account (`app/settings.tsx` + `DELETE /api/mobile/me/account`) requires password confirmation, deletes stored resume/photo/session tokens and account data, and signs the user out.
- **Public Web deletion page — Fixed**: Created `https://www.gojobsync.com/delete-account` (`app/delete-account/page.tsx` in backend) explaining in-app and email-verified deletion steps.
- **Company account deletion — Not confirmed**: Employer deletion route was not audited for cascading job-post removal; verify before enabling employer self-deletion.

---

## D. Content & Safety (User-Generated Content)

- **Report Job & Block Company — Fixed**: Added `Report job` and `Block company` buttons on `app/job/[id].tsx` backed by `POST /api/mobile/jobs/[id]/report` (`JobReport` table with RLS) and `POST /api/mobile/companies/block` (`CandidateBlockedCompany` table with RLS).
- **Admin moderation & candidate fee rule — Pass / Not confirmed**: Terms & Conditions / Candidate Terms exist on the web; confirm admin dashboard can hide reported `JobReport` listings.
- **Support email — Pass**: Visible in Settings and Side Drawer (`Contact Support`).

---

## E. Login & Reviewer Access

- **Social login (Google / Apple) — Pass**: App uses email/password + Email OTP 2FA + optional Biometrics (no Google Sign-In button exists, so Sign in with Apple is not triggered as mandatory).
- **Demo Accounts for Store Reviewers (seeded & email-verified)**:
  - **Candidate Account**: Email `reviewer.candidate@gojobsync.com` / Password `GoJobSyncReview2026!` (pre-filled profile, verified email, 1 shortlisted application).
  - **Company Account (Web Portal)**: Email `reviewer.company@gojobsync.com` / Password `GoJobSyncCompany2026!` (verified employer with open job `Senior React Native Developer`).
- **Reviewer flow stability — Not confirmed on physical iOS/Android release build**: Verify end-to-end on a production/preview EAS build before submission.

---

## F. Quality Checks

- **TypeScript check (`npx tsc --noEmit`) — Pass** (0 errors).
- **Error & offline handling — Pass**: Network errors show `"Can't connect"` + Retry; 500s hide internal details in release builds.
- **On-device checks (Android 10–16, latest iOS, small/large screens, keyboard, back button, dark mode, push notifications) — Not confirmed** from terminal; test on physical devices using EAS `preview` APK and TestFlight.

---

## G. Store Listing Items You Must Prepare

- **Google Play Console**: Signed AAB (`eas build -p android --profile production`), 512x512 app icon, 1024x500 feature graphic, at least 2 phone screenshots, short & full description, Category (`Business`), Content rating questionnaire, Target audience (`18+`), Data safety form (using Section B above), Privacy Policy URL (`https://www.gojobsync.com/privacy-policy`), Account Deletion URL (`https://www.gojobsync.com/delete-account`), Support email, and **Closed Testing (12+ testers for 14 continuous days)** if your Play Console account is a personal account created after Nov 2023.
- **Apple App Store Connect**: Active Apple Developer Program membership, App Store Connect app record (`com.thejobsync.jobseeker`), 6.9" & 6.5" iPhone screenshots, description, keywords, Support URL, Privacy Policy URL, Age Rating & Privacy Nutrition Labels (Section B), Demo Account credentials (Section E) pasted into App Review Notes, and a TestFlight sanity check before submitting.

