import { Platform } from "react-native";
import Constants from "expo-constants";

// Single built-in configuration for the mobile app (public client identifiers only;
// RLS protects all Supabase data and server secrets stay off-device).
const BUILT_IN_CONFIG = {
  supabaseUrl: "https://nzjbalwmyuaujacmvxvx.supabase.co",
  supabasePublishableKey: "sb_publishable_z6ylmR-fefEL1kPqH6dVXA_M-YXzbwp",
  razorpayKeyId: "rzp_live_U5frFslBxEMAIS",
  productionApiUrl: "https://sarva.yulabs.in",
  localWebApiUrl: "http://localhost:8081",
  razorpayCheckoutScriptUrl: "https://checkout.razorpay.com/v1/checkout.js",
} as const;

type ExtraConfig = Partial<{
  supabaseUrl: string;
  supabasePublishableKey: string;
  razorpayKeyId: string;
  apiBaseUrl: string;
}>;

function extraConfig(): ExtraConfig {
  return (Constants.expoConfig?.extra ?? {}) as ExtraConfig;
}

function cleanUrl(raw: string | undefined | null): string {
  return (raw ?? "").trim().replace(/\/+$/, "");
}

function isLocalhost(url: string): boolean {
  return /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/i.test(url);
}

const extra = extraConfig();

export const SUPABASE_URL =
  cleanUrl(process.env.EXPO_PUBLIC_SUPABASE_URL) ||
  cleanUrl(extra.supabaseUrl) ||
  BUILT_IN_CONFIG.supabaseUrl;

export const SUPABASE_PUBLISHABLE_KEY =
  (process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "").trim() ||
  (extra.supabasePublishableKey ?? "").trim() ||
  BUILT_IN_CONFIG.supabasePublishableKey;

export const RAZORPAY_KEY_ID =
  (process.env.EXPO_PUBLIC_RAZORPAY_KEY_ID ?? "").trim() ||
  (extra.razorpayKeyId ?? "").trim() ||
  BUILT_IN_CONFIG.razorpayKeyId;

export const RAZORPAY_CHECKOUT_SCRIPT_URL = BUILT_IN_CONFIG.razorpayCheckoutScriptUrl;
export const VOICE_PREVIEWS_PUBLIC_URL = `${SUPABASE_URL}/storage/v1/object/public/voice-previews`;

export const isSupabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_PUBLISHABLE_KEY);

export const API_BASE_URL: string = (() => {
  const candidate =
    cleanUrl(process.env.EXPO_PUBLIC_API_BASE_URL) || cleanUrl(extra.apiBaseUrl);
  if (candidate && (Platform.OS === "web" || !isLocalhost(candidate))) {
    return candidate;
  }
  return Platform.OS === "web" && __DEV__
    ? BUILT_IN_CONFIG.localWebApiUrl
    : BUILT_IN_CONFIG.productionApiUrl;
})();
