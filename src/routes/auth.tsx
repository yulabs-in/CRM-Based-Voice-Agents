import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { AlertCircle, ArrowLeft, Eye, EyeOff, Loader2, MailCheck } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { lovable } from "@/integrations/lovable";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Logo } from "@/components/app/Logo";
import { friendlyError } from "@/lib/auth-errors";
import { PasswordStrength } from "@/components/app/PasswordStrength";

type Mode = "signin" | "signup" | "forgot";
type Search = { mode?: Mode; redirect?: string };

const safePath = (p?: string) => (p && p.startsWith("/") && !p.startsWith("//") ? p : "/dashboard");

export const Route = createFileRoute("/auth")({
  validateSearch: (s: Record<string, unknown>): Search => ({
    mode: s.mode === "signup" || s.mode === "forgot" ? s.mode : undefined,
    redirect: typeof s.redirect === "string" ? s.redirect : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Sign in — Yulabs" },
      { name: "description", content: "Sign in or create your Yulabs workspace." },
      { property: "og:title", content: "Sign in — Yulabs" },
      { property: "og:description", content: "Sign in or create your Yulabs workspace." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

function GoogleIcon() {
  return (
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24">
      <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
      <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z" />
      <path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z" />
      <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" />
    </svg>
  );
}

function AuthPage() {
  const search = Route.useSearch();
  const navigate = useNavigate();
  const [mode, setMode] = useState<Mode>(search.mode ?? "signin");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState<string | null>(null);
  const [error, setError] = useState<{ text: string; unconfirmed?: boolean } | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const target = safePath(search.redirect);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (data.user) navigate({ to: target, replace: true });
    });
    const { data } = supabase.auth.onAuthStateChange((e, s) => {
      if (e === "SIGNED_IN" && s) navigate({ to: target, replace: true });
    });
    return () => data.subscription.unsubscribe();
  }, [navigate, target]);

  const switchMode = (next: Mode) => {
    setMode(next);
    setError(null);
  };

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      if (mode === "signin") {
        const { error } = await supabase.auth.signInWithPassword({
          email: form.email.trim(),
          password: form.password,
        });
        if (error) throw error;
      } else if (mode === "signup") {
        const { error } = await supabase.auth.signUp({
          email: form.email.trim(),
          password: form.password,
          options: {
            data: { full_name: form.name.trim() },
            emailRedirectTo: window.location.origin + target,
          },
        });
        if (error) throw error;
        setSent(`We sent a confirmation link to ${form.email.trim()}. Open it, then sign in.`);
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(form.email.trim(), {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (error) throw error;
        setSent("If that email has an account, a reset link is on its way.");
      }
    } catch (err) {
      setError(friendlyError(err instanceof Error ? err.message : "Something went wrong"));
    } finally {
      setBusy(false);
    }
  }

  async function resendConfirmation() {
    setBusy(true);
    const { error } = await supabase.auth.resend({
      type: "signup",
      email: form.email.trim(),
      options: { emailRedirectTo: window.location.origin + target },
    });
    setBusy(false);
    if (error) setError(friendlyError(error.message));
    else setSent(`We sent a new confirmation link to ${form.email.trim()}.`);
  }

  async function google() {
    if (search.redirect) sessionStorage.setItem("yulabs.redirect", target);
    const r = await lovable.auth.signInWithOAuth("google", {
      redirect_uri: window.location.origin + "/auth",
    });
    if (r.error) setError({ text: "Google sign-in didn't work. Use your email and password instead." });
  }

  const copy = {
    signin: { title: "Sign in to your account", cta: "Sign in" },
    signup: { title: "Create an account", cta: "Sign up" },
    forgot: { title: "Reset your password", cta: "Send reset link" },
  }[mode];

  const canSubmit =
    !busy &&
    form.email.trim().length > 0 &&
    (mode === "forgot" || form.password.length >= (mode === "signup" ? 8 : 1));

  return (
    <div className="flex min-h-screen flex-col bg-[#f7f7f4] text-[#0a0a0a]">
      <header className="flex justify-center pt-8 pb-4">
        <Link to="/" aria-label="Yulabs home">
          <Logo />
        </Link>
      </header>

      <main className="flex flex-1 items-center justify-center px-4 py-8">
        <div className="w-full max-w-[360px] animate-rise">
          {sent ? (
            <div className="rounded-2xl border border-black/10 bg-white p-7 text-center shadow-soft">
              <span className="mx-auto grid size-12 place-items-center rounded-xl bg-emerald-50 text-emerald-700">
                <MailCheck className="size-5" />
              </span>
              <h1 className="font-display mt-4 text-xl font-medium">Check your email</h1>
              <p className="mt-2 text-sm text-[#5c5c5c]">{sent}</p>
              <Button
                variant="outline"
                className="mt-6 w-full rounded-[10px]"
                onClick={() => {
                  setSent(null);
                  switchMode("signin");
                }}
              >
                Back to sign in
              </Button>
            </div>
          ) : (
            <div>
              {mode === "forgot" && (
                <button
                  type="button"
                  onClick={() => switchMode("signin")}
                  className="mb-4 inline-flex items-center gap-1.5 text-xs font-medium text-[#5c5c5c] hover:text-black"
                >
                  <ArrowLeft className="size-3.5" /> Back to sign in
                </button>
              )}

              <h1 className="font-display text-center text-[24px] font-semibold tracking-tight text-[#0a0a0a]">
                {copy.title}
              </h1>

              {error && (
                <div
                  role="alert"
                  className="mt-5 flex gap-2.5 rounded-[10px] border border-red-200 bg-red-50 p-3 text-xs text-red-700"
                >
                  <AlertCircle className="mt-0.5 size-4 shrink-0" />
                  <div className="space-y-1">
                    <p>{error.text}</p>
                    {error.unconfirmed && (
                      <button
                        type="button"
                        onClick={resendConfirmation}
                        disabled={busy}
                        className="font-semibold underline underline-offset-2"
                      >
                        Resend confirmation email
                      </button>
                    )}
                  </div>
                </div>
              )}

              {mode !== "forgot" && (
                <>
                  <button
                    type="button"
                    onClick={google}
                    className="mt-6 flex h-10 w-full items-center justify-center gap-2.5 rounded-[10px] border border-black/10 bg-white text-sm font-medium text-[#0a0a0a] transition hover:bg-black/[0.02]"
                  >
                    <GoogleIcon />
                    {mode === "signup" ? "Sign up with Google" : "Sign in with Google"}
                  </button>
                  <div className="my-5 flex items-center gap-3 text-xs text-[#8a8a8a]">
                    <span className="h-px flex-1 bg-black/[0.08]" />
                  </div>
                </>
              )}

              <form
                onSubmit={submit}
                className={mode === "forgot" ? "mt-6 space-y-4" : "space-y-4"}
                noValidate={false}
              >
                {mode === "signup" && (
                  <div className="space-y-1.5">
                    <Label htmlFor="name" className="text-[13px] font-medium text-[#0a0a0a]">
                      Full name
                    </Label>
                    <Input
                      id="name"
                      autoComplete="name"
                      required
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      className="h-10 rounded-[10px] border-black/10"
                      placeholder="Your name"
                    />
                  </div>
                )}

                <div className="space-y-1.5">
                  <Label htmlFor="email" className="text-[13px] font-medium text-[#0a0a0a]">
                    Email
                  </Label>
                  <Input
                    id="email"
                    type="email"
                    autoComplete="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="h-10 rounded-[10px] border-black/10"
                    placeholder="you@company.com"
                  />
                </div>

                {mode !== "forgot" && (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="pw" className="text-[13px] font-medium text-[#0a0a0a]">
                        Password
                      </Label>
                      {mode === "signin" && (
                        <button
                          type="button"
                          onClick={() => switchMode("forgot")}
                          className="text-xs text-[#5c5c5c] hover:text-black hover:underline"
                        >
                          Forgot password?
                        </button>
                      )}
                    </div>
                    <div className="relative">
                      <Input
                        id="pw"
                        type={showPassword ? "text" : "password"}
                        autoComplete={mode === "signin" ? "current-password" : "new-password"}
                        required
                        minLength={8}
                        value={form.password}
                        onChange={(e) => setForm({ ...form, password: e.target.value })}
                        className="h-10 rounded-[10px] border-black/10 pr-10"
                        placeholder={mode === "signup" ? "At least 8 characters" : ""}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        aria-label={showPassword ? "Hide password" : "Show password"}
                        className="absolute right-1.5 top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded-md text-[#8a8a8a] hover:bg-black/[0.04] hover:text-black"
                      >
                        {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                      </button>
                    </div>
                    {mode === "signup" && form.password && <PasswordStrength value={form.password} />}
                  </div>
                )}

                <Button
                  type="submit"
                  className="h-10 w-full rounded-[10px] bg-[#0a0a0a] text-white hover:bg-[#0a0a0a]/90 disabled:bg-black/35 disabled:text-white"
                  disabled={!canSubmit}
                >
                  {busy && <Loader2 className="animate-spin" />}
                  {copy.cta}
                </Button>
              </form>

              {mode !== "forgot" && (
                <p className="mt-5 text-center text-[13px] text-[#5c5c5c]">
                  {mode === "signup" ? "Already registered? " : "New to Yulabs? "}
                  <button
                    type="button"
                    onClick={() => switchMode(mode === "signup" ? "signin" : "signup")}
                    className="font-medium text-[#0a0a0a] underline underline-offset-4"
                  >
                    {mode === "signup" ? "Sign in" : "Create an account"}
                  </button>
                </p>
              )}
            </div>
          )}
        </div>
      </main>

      <footer className="border-t border-black/[0.06] bg-[#ecece8] px-4 py-3.5 text-center text-xs text-[#5c5c5c]">
        By continuing, you agree to our{" "}
        <Link to="/docs/$slug" params={{ slug: "introduction" }} className="underline underline-offset-2">
          Terms of Service
        </Link>{" "}
        and{" "}
        <Link to="/docs/$slug" params={{ slug: "introduction" }} className="underline underline-offset-2">
          Privacy Policy
        </Link>
        .
      </footer>
    </div>
  );
}
