# GoJobSync Technology Stack & Health Audit

## Architecture Overview

- The **GoJobSync Mobile App** (Expo React Native + TypeScript) runs on Android and iOS devices.
- It talks to the **Next.js Backend API** (`/api/mobile/*`) over HTTPS in production (`https://www.gojobsync.com`) or LAN HTTP during local development.
- The **Next.js Backend** validates requests with `zod`, checks JWT access tokens and roles, and reads or writes data through **Prisma ORM**.
- All structured data (users, jobs, applications, messages, sessions, audit logs) lives in **Supabase PostgreSQL** with Row Level Security (RLS) enabled.
- Resumes and profile photos are stored in **Supabase Storage** when configured (or database fallback locally), and transactional emails are sent via **Amazon SES / Nodemailer SMTP** (with Resend also installed).

---

## PART 1 — Technology List

### 1. Mobile App (`e:\jobsync-mobile\jobsync-mobile`)

- **Framework**: React Native `0.88.2` with Expo SDK `~58.1.3` (`package.json`, `app.json`) — powers one shared mobile codebase for Android and iOS.
- **Language**: TypeScript `~6.0.3` (strict type checking via `npx tsc --noEmit`).
- **Navigation**: `expo-router` `~58.1.0` (`app/` file-based routing, stack & tab navigators in `app/_layout.tsx` and `app/(tabs)/_layout.tsx`) plus `react-native-screens` `~4.31.0` and `react-native-safe-area-context` `~5.11.1`.
- **State Management**: React Context (`AuthProvider` in `lib/auth.tsx`, `ThemeProvider` in `lib/theme.tsx`, `I18nProvider` in `lib/i18n.tsx`, `DrawerProvider` in `components/AppDrawer.tsx`).
- **Data Fetching & Caching**: `@tanstack/react-query` `^5.108.7` (`lib/queryClient.ts`, `modules/home/useHomeData.ts`) on top of a custom `fetch` wrapper (`lib/api.ts`) with automatic refresh-token retry.
- **UI, Lists & Styling**: Core React Native `StyleSheet` with custom theme tokens (`lib/theme.tsx`), `@shopify/flash-list` `~2.3.2` for high-speed virtualized lists (`jobs.tsx`, `applications.tsx`, `saved.tsx`, `notifications.tsx`), `expo-linear-gradient` `~58.0.4`, `react-native-svg` `15.16.0`, and `react-native-webview` `14.0.1` (`CheckoutModal.tsx`, `PdfViewerModal.tsx`).
- **Icons**: `@expo/vector-icons` `^15.0.2` (`Ionicons` across `app/`, `components/`, `modules/home/`). Note: `lucide-react-native` `^1.93.0` is also in `package.json` but unused.
- **Fonts**: `expo-font` `~58.0.12` and `@expo-google-fonts/inter` `^0.4.2` (`app/_layout.tsx`). Note: `@expo-google-fonts/plus-jakarta-sans` `^0.4.2` is in `package.json` but unused.
- **Animations**: `react-native-reanimated` `4.7.1` (`babel.config.js`) and React Native `Animated` (`components/JobCard.tsx`, `components/AppAlert.tsx`).
- **Forms & Validation**: Custom form state and validation helpers (`lib/passwordRules.ts`, `lib/profileData.ts`).
- **Secure Storage**: `expo-secure-store` `~58.0.4` (`lib/secureStorage.ts`) storing JWT access tokens, refresh tokens, biometric flags, theme, and language.
- **Images**: `expo-image` `~58.0.19` (`components/Avatar.tsx`) for memory/disk-cached avatars, plus `expo-image-picker` `~58.0.10` and `expo-image-manipulator` `~58.0.16` (`app/(tabs)/profile.tsx`) for resizing photos.
- **Notifications**: `expo-notifications` `~58.1.11` and `expo-device` `~58.0.5` (`lib/notifications.ts`, `app/_layout.tsx`).
- **Security & Other Expo Modules**: `expo-local-authentication` `~58.0.3` (Face ID / fingerprint app lock in `lib/biometrics.ts`), `expo-screen-capture` (screenshot prevention on `verify-email.tsx` and `reset-password.tsx`), `expo-document-picker` `~58.0.5` (PDF resume picker), `expo-location` `~58.0.24` (nearby jobs), `expo-linking` `~58.0.17`, `expo-splash-screen` `~58.0.15`, `expo-constants` `~58.0.16`, `expo-status-bar` `~58.0.6`.

### 2. Backend (`E:\thejobsync-main\thejobsync-main`)

- **Framework**: Next.js `16.2.10` App Router (`app/api/**`) with React `19.2.4` and `babel-plugin-react-compiler` `1.0.0` (`next.config.ts`).
- **Language**: TypeScript `^5` (`5.9.3` installed).
- **API Style**: REST JSON routes under `app/api/mobile/**`, `app/api/candidate-auth/**`, and `app/api/employer/**`.
- **Authentication**: Custom stateless JWT access tokens (`jose` `^6.2.3`, 15-minute expiry) + database-backed rotating refresh tokens (`MobileRefreshSession` via `lib/mobileSession.ts`) + password hashing with `bcryptjs` `^3.0.3` (cost 12).
- **Validation**: `zod` `^4.4.3` (`lib/mobileValidation.ts`) and custom helpers (`lib/passwordRules.ts`, `lib/emailValidator.ts`).
- **Email Service**: `@aws-sdk/client-ses` `^3.1110.0` and `nodemailer` `^9.0.3` (`lib/mail.ts`, `lib/email/layout.ts`, `lib/otpService.ts`), with `resend` `^6.18.1` also listed in `package.json`.
- **File Upload & PDF Handling**: `multipart/form-data` parsing in Route Handlers (`app/api/mobile/me/resume/route.ts`, `app/api/mobile/me/photo/route.ts`) with magic-byte checks, `pdf-parse-new` `^2.1.0` (`lib/resumeParser.ts`), `sharp` `^0.35.6`, and `jspdf` `^4.2.1` / `jspdf-autotable` `^5.0.8` for PDF invoice generation.
- **Web UI Libraries (used on the website side)**: `tailwindcss` `^4`, `lucide-react` `^1.23.0`, `framer-motion` `^12.42.2`, `recharts` `^3.9.1`, `@hello-pangea/dnd` `^18.0.1`, `next-themes` `^0.4.6`, `react-hot-toast` `^2.6.0`.

### 3. Database & Storage

- **Database**: Supabase PostgreSQL (`DATABASE_URL` and `DIRECT_URL` in backend `.env`), plus `pg` `^8.23.0`.
- **ORM**: Prisma (`prisma` and `@prisma/client` `^6.19.3`, schema in `prisma/schema.prisma`, client in `lib/db.ts`).
- **Tables Used by Mobile**: `CandidateAccount`, `CandidateApplication`, `CandidateSavedJob`, `CandidateMessage`, `CandidateResume`, `CandidateSkill`, `CandidateEducation`, `CandidateExperience`, `CandidateOtp`, `CandidateInvoice`, `CandidateSubscription`, `JobRequirement`, `Client`, `Employer`, `EmployerJob`, `Interview`, `Notification`, `DeviceToken`, `MobileRefreshSession`, `SecurityAuditLog`.
- **Row Level Security (RLS)**: Verified enabled (`rowsecurity: true`) on all 95 `public` schema tables plus `MobileRefreshSession` and `SecurityAuditLog`.
- **Storage**: Supabase Storage helper (`lib/supabaseStorage.ts`) targeting private `resumes` and `avatars` buckets via signed URLs. Currently `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are not set in the local backend `.env`, so local dev falls back to database base64 storage served via short-lived signed backend URLs.

### 4. Hosting & Tools

- **Backend Hosting**: Local development via `next dev -p 3001 -H 0.0.0.0`; production domain configured as `https://www.gojobsync.com` (`eas.json`, `next.config.ts`). Exact production host (e.g., Vercel vs VPS): **Not confirmed** from code alone (though `@vercel/speed-insights` `^2.0.0` is in `package.json`).
- **Mobile Build Tool**: Expo Application Services (EAS Build configured in `eas.json` with `preview` APK and `production` AAB profiles) and Expo Go for development.
- **Version Control**: Git (mobile repo in `e:\jobsync-mobile\jobsync-mobile`; backend folder is not a git repo locally).
- **Package Manager**: `npm` (`package-lock.json` / `npm` scripts).
- **Linting / Testing**: TypeScript (`npx tsc --noEmit`) on mobile; `scripts/verify-production-readiness.ts` via `tsx` on backend. No dedicated ESLint/Prettier config or automated Jest/Playwright test suite confirmed in mobile `package.json`.

### 5. Third-Party Services

- **Email Delivery**: Amazon SES (`@aws-sdk/client-ses`) and SMTP (`nodemailer` using `SMTP_HOST`, `SMTP_USER`, `SMTP_PASSWORD`, `SES_FROM_EMAIL`).
- **Payments**: Razorpay (`razorpay` `^2.9.8` on backend + WebView checkout in `components/CheckoutModal.tsx`).
- **AI**: Google Generative AI (`@google/generative-ai` `^0.24.1` in backend `package.json`).
- **Push Notifications**: Expo Push Notifications (`expo-notifications`, `DeviceToken` registration via `/api/mobile/v1/devices`; Android production push requires `google-services.json` + EAS FCM key).
- **Video / Meetings**: `@jitsi/react-sdk` `^1.4.4` (for web interview links).
- **Maps / Location**: `expo-location` on mobile + `country-state-city` / `india-pincode` / `india-state-district` on backend.
- **Analytics**: `@vercel/speed-insights` `^2.0.0` on backend; no mobile crash reporting (e.g. Sentry) configured.

---

## PART 2 — Advantages & Limitations (Simple Summary)

- **Expo + React Native (Mobile)**: Lets GoJobSync build both Android and iOS apps from one TypeScript codebase, cutting development time and maintenance cost in half. Over-the-air updates and EAS cloud builds make releasing fixes fast. *Watch out for*: native features like push notifications require a real APK/AAB build (not Expo Go) and keeping Expo SDK packages aligned.
- **Next.js App Router (Backend)**: Combines the GoJobSync website, employer portal, and mobile REST APIs in one project, so business logic (like job matching, Razorpay verification, and email templates) is never duplicated. *Watch out for*: heavy PDF/AI routes must stay fast and isolated so they do not slow down mobile API calls.
- **Supabase PostgreSQL + Prisma**: Gives GoJobSync a reliable, industry-standard relational database with Row Level Security and typed Prisma queries that prevent SQL injection. *Watch out for*: remote database round-trips add network latency, so combining endpoints (like `/api/mobile/home`) and adding indexes is important.
- **TanStack React Query + FlashList + expo-image**: Keeps screens snappy by caching API responses, recycling list cards smoothly during scrolling, and caching profile images on disk. *Watch out for*: caches must be cleared on logout (already wired) so one user never sees another user's cached screens.
- **Why this technology stack suits GoJobSync**: This stack gives GoJobSync a fast, modern, and cost-effective foundation where one shared backend powers both the web portal and mobile apps, with strong security (JWT rotation, bcrypt, zod validation, PostgreSQL RLS) and smooth mobile performance without maintaining separate iOS, Android, and API teams.

---

## PART 3 — Audit / Health Check

### Outdated Packages (`npm outdated`, not modified)

- **Mobile**: 9 outdated packages — `@expo-google-fonts/inter` (`0.4.2` → `0.4.3`), `@types/react` (`19.3.3` → `19.3.4`), `react` (`19.3.0` → `19.3.1`), `react-dom` (`19.3.0` → `19.3.1`), `react-native` (`0.88.2` → `0.89.1`), `react-native-reanimated` (`4.7.1` → `4.8.1`), `react-native-svg` (`15.16.0` → `15.16.2`), `react-native-web` (`0.21.4` → `0.22.0`), `typescript` (`6.0.3` → `7.0.2`).
- **Backend**: 28 outdated packages including `next` (`16.2.10` → `16.5.2`), `prisma` / `@prisma/client` (`6.19.3` → `7.10.1`), `nodemailer` (`9.0.3` → `10.6.7`), `resend` (`6.18.1` → `6.45.0`), `zod` (`4.4.3` → `4.6.7`), `jose` (`6.2.3` → `6.3.1`), `@aws-sdk/client-ses` (`3.1110.0` → `3.1191.0`).

### Security Warnings (`npm audit`)

- **Backend**: 17 vulnerabilities (`1 critical, 14 high, 2 moderate`) — **Priority: High**. Run `npm audit` to review and patch `next` / transitive dependencies before production release.
- **Mobile**: 7 vulnerabilities (`0 critical, 0 high, 7 moderate`) — **Priority: Medium**. Review with `npm audit` during the next Expo SDK minor update.

### Unused & Duplicate Packages

- **Unused mobile packages**: `lucide-react-native` and `@expo-google-fonts/plus-jakarta-sans` are in `package.json` but never imported — **Priority: Low**. Remove them to shrink install and bundle size.
- **Duplicate icon/PDF/email libraries**:
  - Mobile has both `@expo/vector-icons` and `lucide-react-native` — **Priority: Low** (remove `lucide-react-native`).
  - Backend has both `pdf-parse` and `pdf-parse-new` — **Priority: Low** (remove unused `pdf-parse` if only `pdf-parse-new` is imported).
  - Backend has `nodemailer`, `@aws-sdk/client-ses`, and `resend` — **Priority: Low** (confirm which email provider is active and remove unused ones).

### Configuration Risks

- **Email/AWS keys in mobile `.env`**: `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_REGION`, `SES_FROM_EMAIL`, `SMTP_HOST`, `SMTP_USER`, `SMTP_PASSWORD` are present in `e:\jobsync-mobile\jobsync-mobile\.env` (they are not prefixed with `EXPO_PUBLIC_`, so they are not bundled, but they do not belong in the mobile folder) — **Priority: High**. Remove all non-mobile secrets from `e:\jobsync-mobile\jobsync-mobile\.env` so only `EXPO_PUBLIC_API_URL` remains.
- **Supabase Storage env vars missing in local backend `.env`**: `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are not set in `E:\thejobsync-main\thejobsync-main\.env`, causing resumes/avatars to fall back to DB base64 — **Priority: Medium**. Set `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` in backend `.env` and production environment so private buckets are used.
- **Local LAN IP in `.env`**: `EXPO_PUBLIC_API_URL` uses `http://192.168.1.206:3001` for local dev (`eas.json` overrides it with `https://www.gojobsync.com` for preview/production, and `lib/api.ts` blocks `http://` / LAN IPs in release builds) — **Priority: Medium**. Always build release APKs/AABs via EAS profiles so HTTPS is used.

### Missing Production Pieces

- **Mobile crash reporting**: No Sentry or Bugsnag integration — **Priority: High**. Add Sentry (`@sentry/react-native`) before Play Store launch.
- **Automated test suite**: No Jest / React Native Testing Library / Playwright suite in mobile — **Priority: Medium**. Add smoke tests for login, apply, and profile flows.
- **Android Push Config**: `android.googleServicesFile` is not yet configured in `app.json` — **Priority: Medium**. Add `google-services.json` and upload FCM credentials in EAS for production push notifications.
- **Privacy Policy, Terms & Account Deletion**: Consent checkbox, links, and `Delete my account` are present, but live `https://www.gojobsync.com/privacy` and `/terms` pages should be verified live — **Priority: Medium**.

---

## Top 5 Recommended Next Steps

1. Remove `AWS_*` and `SMTP_*` keys from `e:\jobsync-mobile\jobsync-mobile\.env` so only `EXPO_PUBLIC_API_URL` stays in the mobile folder.
2. Patch the 1 critical and 14 high `npm audit` vulnerabilities in `E:\thejobsync-main\thejobsync-main` and test `npm run build`.
3. Configure `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` in the backend `.env` so resumes/photos use private Supabase Storage buckets instead of database base64 fallback.
4. Add crash reporting (e.g. Sentry) and `google-services.json` for Android push notifications before building the Play Store AAB.
5. Remove unused packages (`lucide-react-native`, `@expo-google-fonts/plus-jakarta-sans`) to keep the mobile bundle lean.

