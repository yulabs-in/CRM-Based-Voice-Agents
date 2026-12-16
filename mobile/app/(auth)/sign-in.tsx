import { useEffect, useState } from "react";
import { Platform, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { router } from "expo-router";
import Svg, { Path } from "react-native-svg";
import { AlertCircle, Eye, EyeOff, MailCheck } from "lucide-react-native";
import { z } from "zod";
import { supabase, isSupabaseConfigured } from "@/lib/supabase";
import { COLORS, FONTS, RADIUS } from "@/theme/tokens";
import { ActionButton, AppScreen, triggerHaptic } from "@/components/ui/Primitives";
import { SarvaLogo } from "@/components/ui/SarvaLogo";
import { MotionPressable, RiseIn } from "@/components/motion/RiseIn";

type Mode = "signup" | "signin" | "forgot";

const AuthSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

function GoogleMark() {
  return (
    <Svg width={18} height={18} viewBox="0 0 24 24">
      <Path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
      />
      <Path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
      />
      <Path
        fill="#FBBC05"
        d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
      />
      <Path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
      />
    </Svg>
  );
}

export default function SignInScreen() {
  const [mode, setMode] = useState<Mode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sentMessage, setSentMessage] = useState<string | null>(null);

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_IN" && session) {
        router.replace("/");
      }
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const canSubmit =
    mode === "forgot"
      ? email.trim().includes("@")
      : email.trim().includes("@") && password.length >= 6;

  async function handleGoogle() {
    setError(null);
    triggerHaptic();
    if (!isSupabaseConfigured) {
      setError("Missing Supabase env configuration in mobile/.env");
      return;
    }
    if (Platform.OS === "web" && typeof window !== "undefined") {
      const { error: err } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: window.location.origin },
      });
      if (err) setError(err.message);
      return;
    }
    setSentMessage("Use email & password below on mobile, or configure deep-link OAuth scheme in Supabase.");
  }

  async function handleSubmit() {
    setError(null);
    setSentMessage(null);
    if (!isSupabaseConfigured) {
      setError("Missing EXPO_PUBLIC_SUPABASE_URL or EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY in mobile/.env");
      return;
    }

    if (mode === "forgot") {
      const parsedEmail = z.string().trim().email("Enter a valid email address").safeParse(email);
      if (!parsedEmail.success) {
        setError(parsedEmail.error.issues[0]?.message ?? "Invalid email");
        return;
      }
      setBusy(true);
      try {
        const { error: err } = await supabase.auth.resetPasswordForEmail(parsedEmail.data);
        if (err) throw err;
        setSentMessage("If that email has an account, a password reset link is on its way.");
      } catch (e) {
        setError(e instanceof Error ? e.message : "Could not send reset email");
      } finally {
        setBusy(false);
      }
      return;
    }

    const parsed = AuthSchema.safeParse({ email, password });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Check your email and password");
      return;
    }

    setBusy(true);
    try {
      if (mode === "signin") {
        const { error: err } = await supabase.auth.signInWithPassword({
          email: parsed.data.email,
          password: parsed.data.password,
        });
        if (err) throw err;
        triggerHaptic("success");
        router.replace("/");
      } else {
        const { error: err } = await supabase.auth.signUp({
          email: parsed.data.email,
          password: parsed.data.password,
        });
        if (err) throw err;
        triggerHaptic("success");
        setSentMessage(`Confirmation link sent to ${parsed.data.email}. Open it, then sign in.`);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Authentication failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AppScreen hasTabBar={false} contentStyle={styles.screenWrap}>
      <RiseIn style={styles.logoHeader}>
        <SarvaLogo size="lg" />
      </RiseIn>

      <RiseIn style={styles.centerColumn}>
        <Text style={styles.heading}>
          {mode === "signup"
            ? "Create an account"
            : mode === "signin"
              ? "Welcome back"
              : "Reset password"}
        </Text>

        {mode !== "forgot" ? (
          <>
            <MotionPressable onPress={() => void handleGoogle()} style={styles.googleBtn}>
              <GoogleMark />
              <Text style={styles.googleText}>
                {mode === "signup" ? "Sign up with Google" : "Sign in with Google"}
              </Text>
            </MotionPressable>
            <View style={styles.hairline} />
          </>
        ) : null}

        {sentMessage ? (
          <View style={styles.infoBox}>
            <MailCheck size={16} color={COLORS.success} />
            <Text style={styles.infoText}>{sentMessage}</Text>
          </View>
        ) : null}

        {error ? (
          <View style={styles.errorBox}>
            <AlertCircle size={16} color={COLORS.destructive} />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

        <View style={styles.fieldGroup}>
          <Text style={styles.label}>Email</Text>
          <TextInput
            value={email}
            onChangeText={setEmail}
            placeholder="name@company.in"
            placeholderTextColor={COLORS.subtleForeground}
            autoCapitalize="none"
            keyboardType="email-address"
            style={styles.input}
          />
        </View>

        {mode !== "forgot" ? (
          <View style={styles.fieldGroup}>
            <View style={styles.pwLabelRow}>
              <Text style={styles.label}>Password</Text>
              {mode === "signin" ? (
                <Pressable onPress={() => { setMode("forgot"); setError(null); }}>
                  <Text style={styles.forgotText}>Forgot password?</Text>
                </Pressable>
              ) : null}
            </View>
            <View style={styles.pwInputWrap}>
              <TextInput
                value={password}
                onChangeText={setPassword}
                placeholder="••••••••"
                placeholderTextColor={COLORS.subtleForeground}
                secureTextEntry={!showPassword}
                style={styles.pwInput}
              />
              <Pressable
                onPress={() => setShowPassword((v) => !v)}
                style={styles.eyeHit}
                accessibilityLabel="Toggle password visibility"
              >
                {showPassword ? (
                  <EyeOff size={17} color={COLORS.mutedForeground} />
                ) : (
                  <Eye size={17} color={COLORS.mutedForeground} />
                )}
              </Pressable>
            </View>
          </View>
        ) : null}

        <ActionButton
          label={
            mode === "signup"
              ? "Sign up"
              : mode === "signin"
                ? "Sign in"
                : "Send reset link"
          }
          onPress={handleSubmit}
          loading={busy}
          disabled={!canSubmit}
          style={[
            styles.submitBtn,
            !canSubmit && { backgroundColor: "#a8a8a8", opacity: 1 },
          ]}
        />

        <View style={styles.footerSwitch}>
          {mode === "signup" ? (
            <Pressable onPress={() => { setMode("signin"); setError(null); setSentMessage(null); }}>
              <Text style={styles.switchText}>
                Already registered? <Text style={styles.switchLink}>Sign in</Text>
              </Text>
            </Pressable>
          ) : mode === "signin" ? (
            <Pressable onPress={() => { setMode("signup"); setError(null); setSentMessage(null); }}>
              <Text style={styles.switchText}>
                New to Yulabs? <Text style={styles.switchLink}>Create an account</Text>
              </Text>
            </Pressable>
          ) : (
            <Pressable onPress={() => { setMode("signin"); setError(null); setSentMessage(null); }}>
              <Text style={styles.switchLink}>Back to sign in</Text>
            </Pressable>
          )}
        </View>
      </RiseIn>

      <View style={styles.legalStrip}>
        <Text style={styles.legalText}>
          By continuing, you agree to Yulabs Terms of Service and Privacy Policy.
        </Text>
      </View>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  screenWrap: {
    flexGrow: 1,
    justifyContent: "space-between",
    paddingHorizontal: 22,
    paddingTop: 22,
    paddingBottom: 16,
  },
  logoHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    paddingTop: 6,
  },
  logo: { width: 118, height: 34 },
  centerColumn: {
    width: "100%",
    maxWidth: 380,
    alignSelf: "center",
    gap: 14,
    paddingVertical: 20,
  },
  heading: {
    fontFamily: FONTS.sansBold,
    fontSize: 25,
    letterSpacing: -0.4,
    color: COLORS.foreground,
    textAlign: "center",
    marginBottom: 4,
  },
  googleBtn: {
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.card,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  googleText: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 14,
    color: COLORS.foreground,
  },
  hairline: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 2,
  },
  fieldGroup: { gap: 6 },
  pwLabelRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  label: {
    fontFamily: FONTS.sansSemiBold,
    fontSize: 13,
    color: COLORS.foreground,
  },
  forgotText: { fontFamily: FONTS.sans, fontSize: 12, color: COLORS.mutedForeground },
  input: {
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.card,
    paddingHorizontal: 13,
    fontFamily: FONTS.sans,
    fontSize: 14,
    color: COLORS.foreground,
  },
  pwInputWrap: {
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.card,
    flexDirection: "row",
    alignItems: "center",
    paddingLeft: 13,
    paddingRight: 8,
  },
  pwInput: {
    flex: 1,
    height: 42,
    fontFamily: FONTS.sans,
    fontSize: 14,
    color: COLORS.foreground,
  },
  eyeHit: {
    width: 34,
    height: 34,
    alignItems: "center",
    justifyContent: "center",
  },
  submitBtn: {
    borderRadius: 10,
    marginTop: 4,
  },
  footerSwitch: { alignItems: "center", marginTop: 4 },
  switchText: { fontFamily: FONTS.sans, fontSize: 13.5, color: COLORS.mutedForeground },
  switchLink: {
    fontFamily: FONTS.sansSemiBold,
    color: COLORS.foreground,
    textDecorationLine: "underline",
  },
  infoBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: COLORS.successSoft,
    borderRadius: 10,
    padding: 11,
  },
  infoText: { flex: 1, fontFamily: FONTS.sansMedium, fontSize: 12.5, color: COLORS.success },
  errorBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: COLORS.dangerSoft,
    borderRadius: 10,
    padding: 11,
  },
  errorText: { flex: 1, fontFamily: FONTS.sansMedium, fontSize: 12.5, color: COLORS.destructive },
  legalStrip: {
    backgroundColor: COLORS.secondary,
    marginHorizontal: -22,
    paddingHorizontal: 20,
    paddingVertical: 14,
    alignItems: "center",
  },
  legalText: {
    fontFamily: FONTS.sans,
    fontSize: 11.5,
    color: COLORS.mutedForeground,
    textAlign: "center",
  },
});
