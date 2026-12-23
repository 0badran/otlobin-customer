# Otlob in — Customer Mobile App (`otlobin-customer-app`)

A mobile application for customers built with **Expo SDK 58**, **React Native 0.88**, and **Expo Router** (Arabic RTL, Light Mode). It allows customers to browse local stores, order from up to **4 stores in a single delivery**, track orders, and pay with Cash on Delivery (`COD`).

## Features

- **Animated Launch Splash:** Vector part-by-part assembly animation (`react-native-svg` + `react-native-reanimated`) shown until fonts and persisted state hydrate.
- **Home Feed (`/(tabs)`):** Auto-playing banner carousel, circular categories, nearby stores, and featured products, topped with a shared header displaying delivery time, active area/address selector, and notifications bell.
- **Stores & Products:** Stores listing with debounced search and category filter chips, store detail screen with hero cover and grouped 2-column product grid, and product detail screen with full-bleed hero image, overlapping info card, and smooth animated cart quantity stepper.
- **Global Search (`/search`):** Debounced (`300ms`) cross-store product search with category filters.
- **Cart & Checkout:** Supports both local guest cart and server-backed authenticated cart, per-item trash button when quantity is `1`, address/min-order/max-order/availability validation, and pinned bottom checkout bar (`COD` only).
- **Orders, Tracking, Rating & Issues:** Order history with status filters, order detail with substitution decisions, reorder, live status timeline, driver/store rating, and issue reporting with optional photo upload.
- **Auth & Account:** Email OTP sign-in (6-digit code), saved addresses with GPS coordinates, email change flow, notifications feed, and support/settings page.
- **Custom Feedback System:** Branded `AppDialog` and `AppToast` components replacing native `Alert.alert` dialogs throughout the app.

## Prerequisites

- **Node.js** (recent LTS) and `npm`
- **Xcode** (for iOS simulator on macOS) or **Android Studio** (for Android emulator)
- Running instance of the **Otlob In Customer Mobile API** backend

## Getting Started

1. **Install dependencies:**

   ```bash
   npm install
   ```

2. **Configure environment variables:**

   Create a `.env.local` file in the project root with your backend API URL:

   ```env
   EXPO_PUBLIC_API_URL=http://localhost:4000
   ```

   > When running on a physical device or Android emulator, replace `localhost` with your machine's local IP address (or `http://10.0.2.2:4000` for Android emulator).

3. **Run the app:**

   ```bash
   # Start the Expo dev server
   npm start

   # Build and run on iOS simulator/device
   npm run ios

   # Build and run on Android emulator/device
   npm run android

   # Start web preview
   npm run web
   ```

4. **Regenerate native projects after editing `app.json`:**

   ```bash
   npm run prebuild
   ```

## Available Scripts

| Command | Description |
| --- | --- |
| `npm start` | Start the Expo development server (`expo start`) |
| `npm run ios` | Build and run the iOS app (`expo run:ios`) |
| `npm run android` | Build and run the Android app (`expo run:android`) |
| `npm run web` | Run the web target (`expo start --web`) |
| `npm run prebuild` | Generate/update native `ios/` and `android/` folders (`expo prebuild`) |
| `npm run lint` | Run ESLint checks (`expo lint`) |
| `npx tsc --noEmit` | Run TypeScript typechecking without emitting files |

## Project Structure

```text
src/
├── app/                # Expo Router screens and routes
│   ├── (auth)/         # Login and 6-digit OTP verification
│   ├── (tabs)/         # Main tabs (Home, Stores, Cart, Profile)
│   ├── addresses/      # Saved addresses list and create/edit form
│   ├── issues/         # Customer reported issues
│   ├── orders/         # Orders list, detail, tracking, rating, and issue report
│   ├── product/        # Product detail screen
│   ├── profile/        # Edit profile name and change email
│   └── store/          # Store detail and products grid
├── components/
│   ├── domain/         # App-specific components (header, cart, cards, carousel)
│   └── ui/             # Reusable UI primitives (buttons, chips, inputs, modals, toast)
├── constants/          # Centralized Arabic strings (strings.ts)
├── contexts/           # Auth context (auth-context.tsx)
├── hooks/              # Shared hooks and React Query fetch hooks
├── schemas/            # Zod form validation schemas
├── services/api/       # HTTP client and token refresh logic
├── stores/             # Zustand stores (app/guest cart, feedback dialog/toast)
├── theme/              # Color palette and semantic design tokens
├── types/api/          # TypeScript types aligned with backend API responses
└── utils/              # Formatters, API error mapper, and secure token storage
```

## Notes

- `.env.local` and generated native folders (`ios/`, `android/`) are excluded via `.gitignore`.
- Typography uses **IBM Plex Sans Arabic** loaded via `@expo-google-fonts/ibm-plex-sans-arabic`.
- The quick OTP test button (`123456`) on the OTP screen is strictly guarded by `__DEV__` and does not appear in production builds.
