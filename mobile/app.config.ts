import type { ConfigContext, ExpoConfig } from "expo/config";

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: config.name ?? "Yulabs CRM",
  slug: config.slug ?? "yulabs-crm",
  extra: {
    ...(config.extra ?? {}),
    supabaseUrl: process.env.EXPO_PUBLIC_SUPABASE_URL?.trim() || "https://nzjbalwmyuaujacmvxvx.supabase.co",
    supabasePublishableKey:
      process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() ||
      "sb_publishable_z6ylmR-fefEL1kPqH6dVXA_M-YXzbwp",
    razorpayKeyId: process.env.EXPO_PUBLIC_RAZORPAY_KEY_ID?.trim() || "rzp_live_U5frFslBxEMAIS",
    apiBaseUrl: process.env.EXPO_PUBLIC_API_BASE_URL?.trim() || "https://sarva.yulabs.in",
  },
});
