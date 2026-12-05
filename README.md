# TheJobSync — Job Seeker Android app (Expo / React Native)

A native Android (and iOS) app for **candidates**, built from the `/careers/*` part of your web app.

## Features included
| Feature | Web equivalent | Mobile screen |
|---|---|---|
| Browse + search jobs (title / skill / company / location), infinite scroll, pull-to-refresh | `/careers` | Jobs tab |
| Job details, skills, salary, openings | `/careers/jobs/[id]` | Job screen |
| Register / log in (secure token storage) | `/careers/login`, `/register` | Login / Register |
| One-tap apply (same rules + same CRM pipeline as the website) | ApplyButton | Job screen |
| "Apply on company site" jobs (opens link and still records it) | `APPLY_EXTERNAL_URL` | Job screen |
| Save / unsave jobs | `/careers/saved-jobs` | Saved tab |
| Track applications, live HR status, withdraw | `/careers/my-applications` | Applications tab |
| Chat with HR | `/careers/messages` | Messages tab |
| Edit profile + profile-complete check before applying | `/careers/profile` | Profile tab |
| ATS score, resume builder, mock interview, job fair, video intro, portfolio | various | Links that open the website (phase 2: make them native) |

Payments (Razorpay), AI features and the games were **not** ported — they are better done in a second phase.

## Folder layout
```
backend-patch/    ← NEW API routes to add to your Next.js repo  (step 1)
app/ lib/ components/   ← the mobile app
SUPABASE_GUIDE.md ← how data flows from Supabase + security checklist
```

## Step 1 — add the API to your website
Follow **SUPABASE_GUIDE.md §2** (copy `backend-patch/*` into the Next.js repo, deploy, test with `curl`).
The app only talks to your **deployed https URL**; `localhost` doesn't work from a phone.

## Step 2 — run the app on your phone
```bash
cd jobsync-mobile
npm install
npx expo install --fix          # aligns package versions with your Expo SDK
cp .env.example .env            # put your deployed URL in EXPO_PUBLIC_API_URL
npx expo start
```
Install **Expo Go** on your Android phone and scan the QR code.
(If `npm install` complains about versions, run `npx create-expo-app@latest tmp` once and copy the dependency versions from its package.json.)

## Step 3 — build the APK
**Easiest (cloud build, no Android Studio):**
```bash
npm i -g eas-cli
eas login                       # free Expo account
# edit eas.json → set EXPO_PUBLIC_API_URL to your deployed https URL
eas build -p android --profile preview
```
After ~10–15 min you get a download link to the **.apk** — install it on any Android phone.

**Local build (needs Android Studio + JDK 17):**
```bash
npx expo prebuild -p android
cd android && ./gradlew assembleRelease
# → android/app/build/outputs/apk/release/app-release.apk
```
For Google Play use `--profile production` (builds an `.aab`).

## Customising
- Brand colours: `lib/theme.ts`. App name / package id: `app.json` (`com.thejobsync.jobseeker`).
- App icon / splash: add `assets/icon.png` (1024×1024) and reference it in `app.json` → `expo.icon`.
- API paths: all in one place, `lib/api.ts` + `lib/auth.tsx`.

## Status / honesty note
The code was syntax-checked, but I could not install Expo or run a device build in my sandbox, and I
haven't run the new routes against your live database. Do step 1's `curl` tests first; if anything
fails, send me the error text and I'll fix it.
