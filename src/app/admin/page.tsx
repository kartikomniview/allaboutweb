"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { Eye, EyeOff, Lock, Store, TriangleAlert, UserRound } from "lucide-react";
import {
  AuthError,
  checkSession,
  LOGIN_DOMAIN,
  USERNAME_RE,
  cleanUsername,
  getRememberedEmail,
  loginNameOf,
  login,
  loginWithGoogle,
  saveBrowserCredential,
  setRememberedEmail,
  toLoginEmail,
} from "@/lib/adminAuth";
import { Spinner } from "@/components/admin/ui";
import AuthLayout, {
  AuthActions,
  AuthDivider,
  AuthLoading,
  AuthSupportLink,
  AuthSwitchLink,
  authButtonClass,
  authFieldErrorClass as fieldErrorClass,
  authFormClass,
  authInputClass as inputClass,
  authInputIconClass as iconClass,
  authLabelClass as labelClass,
} from "@/components/admin/AuthLayout";
import GoogleSignInButton, { googleSignInEnabled } from "@/components/admin/GoogleSignInButton";
import { flagField, ripple } from "@/components/admin/ripple";
import { whatsappUrl } from "@/lib/contact";
import "@/components/admin/admin.css";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type FieldErrors = { email?: string; password?: string };

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [capsLock, setCapsLock] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [checking, setChecking] = useState(true);
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  // Skip the form if this device already has a valid session; otherwise
  // prefill the email remembered from the last successful sign-in.
  useEffect(() => {
    checkSession()
      .then((user) => {
        if (user) {
          router.replace("/admin/dashboard");
          return;
        }
        const saved = getRememberedEmail();
        if (saved) setEmail(loginNameOf(saved));
        setChecking(false);
      })
      .catch(() => setChecking(false));
  }, [router]);

  function trackCapsLock(e: KeyboardEvent<HTMLInputElement>) {
    setCapsLock(e.getModifierState("CapsLock"));
  }

  function validate(): FieldErrors {
    const next: FieldErrors = {};
    const value = email.trim().toLowerCase();
    if (!value) next.email = "Enter your username.";
    else if (value.includes("@") ? !EMAIL_RE.test(value) : !USERNAME_RE.test(value)) {
      next.email = "Check your username: letters, numbers, dots, dashes or underscores.";
    }
    if (!password) next.password = "Enter your password.";
    return next;
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const errors = validate();
    setFieldErrors(errors);
    setError(null);
    if (errors.email) return flagField(emailRef.current);
    if (errors.password) return flagField(passwordRef.current);

    // "mystore" logs in as mystore@catalog24.in; a full email is used as it is.
    const trimmed = toLoginEmail(email);
    setSubmitting(true);
    try {
      await login(trimmed, password);
      setRememberedEmail(remember ? trimmed : null);
      if (remember) await saveBrowserCredential(trimmed, password);
      router.replace("/admin/dashboard");
    } catch (err) {
      setError(err instanceof AuthError ? err.message : "Something went wrong. Please try again.");
      setSubmitting(false);
    }
  }

  // "Continue with Google": logs in to the store that uses this Google account.
  async function handleGoogle(credential: string) {
    setError(null);
    setFieldErrors({});
    setGoogleBusy(true);
    try {
      await loginWithGoogle(credential);
      router.replace("/admin/dashboard");
    } catch (err) {
      setError(err instanceof AuthError ? err.message : "Something went wrong. Please try again.");
      setGoogleBusy(false);
    }
  }

  if (checking) return <AuthLoading label="Checking session…" />;

  return (
    <AuthLayout
      title="Log in"
      subtitle="Manage your store's products and details."
      homeHref="/"
      contentClassName="admin-fade-in"
    >
      <form onSubmit={handleSubmit} noValidate className={authFormClass}>
        {googleSignInEnabled && (
          <>
            <GoogleSignInButton onCredential={handleGoogle} busy={googleBusy} />
            <AuthDivider label="or log in with your username" />
          </>
        )}
        <div className="flex flex-col gap-5">
          <div data-field>
            <label htmlFor="admin-email" className={labelClass}>
              Username
            </label>
            <div className="relative">
              <UserRound className={iconClass} aria-hidden />
              <input
                ref={emailRef}
                id="admin-email"
                name="username"
                type="text"
                inputMode="email"
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                enterKeyHint="next"
                data-autofocus={email ? undefined : ""}
                value={email}
                onChange={(e) => {
                  setEmail(cleanUsername(e.target.value));
                  if (fieldErrors.email) setFieldErrors((f) => ({ ...f, email: undefined }));
                }}
                aria-invalid={!!fieldErrors.email}
                aria-describedby={fieldErrors.email ? "admin-email-error" : "admin-email-domain"}
                className={`${inputClass} ${email.includes("@") ? "" : "pr-[8.5rem]"}`}
                placeholder="yourstore"
              />
              {/* The fixed domain, shown after the username (hidden if a full email is typed) */}
              {!email.includes("@") && (
                <span
                  id="admin-email-domain"
                  className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-sm text-slate"
                >
                  @{LOGIN_DOMAIN}
                </span>
              )}
            </div>
            {fieldErrors.email && (
              <p id="admin-email-error" className={fieldErrorClass}>
                {fieldErrors.email}
              </p>
            )}
          </div>

          <div data-field>
            <label htmlFor="admin-password" className={labelClass}>
              Password
            </label>
            <div className="relative">
              <Lock className={iconClass} aria-hidden />
              <input
                ref={passwordRef}
                id="admin-password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                autoCapitalize="none"
                spellCheck={false}
                enterKeyHint="go"
                data-autofocus={email ? "" : undefined}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (fieldErrors.password) setFieldErrors((f) => ({ ...f, password: undefined }));
                }}
                onKeyDown={trackCapsLock}
                onKeyUp={trackCapsLock}
                onBlur={() => setCapsLock(false)}
                aria-invalid={!!fieldErrors.password}
                aria-describedby={fieldErrors.password ? "admin-password-error" : undefined}
                className={`${inputClass} pr-12`}
                placeholder="Enter your password"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                onPointerDown={ripple}
                aria-label={showPassword ? "Hide password" : "Show password"}
                aria-pressed={showPassword}
                className="absolute right-0.5 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center overflow-hidden rounded-md text-slate transition-colors hover:text-ink"
              >
                {showPassword ? <EyeOff className="h-[18px] w-[18px]" aria-hidden /> : <Eye className="h-[18px] w-[18px]" aria-hidden />}
              </button>
            </div>
            {fieldErrors.password ? (
              <p id="admin-password-error" className={fieldErrorClass}>
                {fieldErrors.password}
              </p>
            ) : (
              capsLock && (
                <p className="mt-1.5 flex items-center gap-1.5 text-[11px] font-medium text-amber-700">
                  <TriangleAlert className="h-3.5 w-3.5" aria-hidden />
                  Caps Lock is on
                </p>
              )
            )}
          </div>

          <div className="-my-1.5 flex items-center justify-between gap-3">
            <label className="flex min-h-11 min-w-0 cursor-pointer select-none items-center gap-3 text-[13px] text-ink/80">
              <input
                type="checkbox"
                checked={remember}
                onChange={(e) => setRemember(e.target.checked)}
                className="h-[18px] w-[18px] shrink-0 cursor-pointer rounded-sm border-line accent-primary"
              />
              Remember me
            </label>
            {/* There's no self-service reset: support resets the password over WhatsApp. */}
            <a
              href={whatsappUrl(
                `Hi Catalog24 support, I forgot my password${
                  email.trim() && !fieldErrors.email ? ` (username: ${email.trim()})` : ""
                }. Please help me reset it.`,
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 shrink-0 items-center rounded-sm text-[13px] font-semibold text-primary hover:underline focus-visible:outline-none! focus-visible:ring-[3px] focus-visible:ring-primary/20"
            >
              Forgot password?
            </a>
          </div>
        </div>

        <AuthActions>
          {error && (
            <div
              role="alert"
              className="admin-fade-in mb-3 flex items-start gap-2.5 rounded-md border border-red-200 bg-red-50 px-3.5 py-3 text-xs font-medium text-red-700"
            >
              <TriangleAlert className="mt-px h-4 w-4 shrink-0" aria-hidden />
              <span>{error}</span>
            </div>
          )}
          <button type="submit" disabled={submitting || googleBusy} onPointerDown={ripple} className={authButtonClass}>
            {submitting ? (
              <>
                <Spinner className="h-4 w-4" />
                Logging in…
              </>
            ) : (
              "Log in"
            )}
          </button>
          <AuthSwitchLink
            prompt="New to Catalog24?"
            href="/admin/register"
            label="Create your store"
            icon={<Store className="h-[18px] w-[18px]" aria-hidden />}
          />
          <AuthSupportLink
            prompt="Facing issues in login?"
            message="Hi Catalog24 support, I need help logging in to my store."
          />
        </AuthActions>
      </form>
    </AuthLayout>
  );
}
