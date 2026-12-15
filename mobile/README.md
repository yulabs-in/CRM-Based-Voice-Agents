# Yulabs CRM Mobile

Standalone Expo + React Native mobile application sharing the Yulabs `#f7f7f4` / `#ecece8` / `#0a0a0a` theme, `Manrope` / `Fira Code` / `EB Garamond` typography, spring animations, and Supabase RLS backend. Opens directly into Sign In -> Animated Onboarding -> Voice Agents / CRM Workspace tabs.

## Key Features
- **Voice Agents & CRM Switcher:** Compact top-right `Voice / CRM` toggle with adaptive 4-tab glossy blurred bottom dock (`Overview · Builder/CRM · Calls · More`).
- **Built-In Client Configuration:** Client-safe endpoints & public keys live directly in `src/lib/config.ts` and `app.config.ts` (`expo.extra`) so Android APKs work reliably without relying on `.env` inlining.
- **Organization Credits & Razorpay Checkout:** Live wallet balance, credit count, estimated AI talk minutes, and Razorpay payment checkout for top-ups & plans.
- **Security:** Supabase JWT sessions are encrypted on device (`expo-secure-store` Keychain/Keystore with 1800-char chunking and Android cloud backup disabled); server secrets remain off-device.

## Run Locally
```bash
npm install
npm start
```
Press `a` for Android emulator, scan the QR code in Expo Go, or run `npm run web`.
