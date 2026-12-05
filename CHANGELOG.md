# Changelog

## Visual Redesign — Navy & Light Blue Brand Theme

### What Changed
- **Theme & Design Tokens (`lib/theme.ts`)**:
  - Replaced the flat indigo/grey palette with the **Navy & Light Blue** brand palette (`navy900` `#0A1A3F`, `navy700` `#0F2A5F`, `navy500` `#1E4FA8`, `lightBlue500` `#38BDF8`, `lightBlue300` `#7DD3FC`, `lightBlue100` `#E0F2FE`) and hero gradient (`['#0A1A3F', '#1E4FA8', '#38BDF8']`).
  - Added automatic **Light & Dark theme** support via `useColorScheme()` and the `useTheme()` hook.
  - Added **Inter** typography scale (`display`, `title`, `heading`, `body`, `caption`), spacing tokens (`4, 8, 12, 16, 20, 24, 32`), radius tokens (`sm: 10, md: 14, lg: 20, pill: 999`), and subtle navy-tinted shadows.
- **Root Layout (`app/_layout.tsx`)**:
  - Loaded `@expo-google-fonts/inter` (`400`, `500`, `600`, `700`, `800`) and wrapped the app in `SafeAreaProvider` with themed stack headers and status bar.
- **Shared Components (`components/`)**:
  - Added `Avatar.tsx`, `Badge.tsx`, `SkeletonCard.tsx`, `SectionHeader.tsx`, and `GradientHeader.tsx`.
  - Refactored `components/ui.tsx` (`Button`, `Field`, `Chip`, `Empty`, `ErrorBox`, `AuthGate`) with >=44px touch targets, WCAG AA contrast, and dark-mode support.
  - Refactored `components/JobCard.tsx` with company initials `Avatar`, `link`-colored company name, icon metadata rows, `lightBlue100` skill chips, relative posted date, 44x44 bookmark button, "Applied" `Badge`, and spring press animation.
- **Screens & Navigation**:
  - `app/(tabs)/_layout.tsx`: Elevated tab bar with active filled icons and a `lightBlue500` top indicator.
  - `app/(tabs)/index.tsx`: Gradient hero header with rounded search bar, location filter, quick filter chips, and `SkeletonCard` loading states.
  - `app/(tabs)/saved.tsx`: Skeleton loaders and friendly empty state with CTA.
  - `app/(tabs)/applications.tsx`: Soft-tinted status `Badge`s (`info`, `warning`, `success`, `danger`), company avatar, and accessible withdraw button.
  - `app/(tabs)/messages.tsx`: Navy/surface chat bubbles with timestamps and a floating rounded input bar.
  - `app/(tabs)/profile.tsx`: Gradient profile header with 5-field completion progress bar, grouped form cards, and 2-column web tools grid.
  - `app/job/[id].tsx`: Gradient hero header, pill stat cards, structured sections, and sticky bottom Apply/Save bar.
  - `app/login.tsx` & `app/register.tsx`: Branded gradient header, floating form card, and show/hide password toggle.

### Where to Edit Colours & Fonts
- **Brand colours, light/dark surface tokens, spacing, radius, shadows**: Edit `brand`, `lightColors`, `darkColors`, `spacing`, `radius`, and `shadows` in `lib/theme.ts`.
- **Fonts & type scale**:
  - Font family weights are loaded in `app/_layout.tsx` (`useFonts`).
  - Font family names and the `typography` scale (`display`, `title`, `heading`, `body`, `caption`) are defined in `lib/theme.ts`.

