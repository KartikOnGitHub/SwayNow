"use client";

import { useEffect, useState } from "react";
import { GoogleAuthProvider, sendSignInLinkToEmail, signInWithPopup } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { GoogleMark, Icon, Spinner, btn } from "./ui";

export const EMAIL_KEY = "swaynow_email_for_signin";

type InApp = { name: string; android: boolean; ios: boolean } | null;

/** Instagram, Facebook, TikTok and similar apps open links in their own browser,
 *  where Google refuses to sign anyone in. */
function detectInAppBrowser(): InApp {
    if (typeof navigator === "undefined") return null;
    const ua = navigator.userAgent;
    const android = /Android/i.test(ua);
    const ios = /iPhone|iPad|iPod/i.test(ua);
    if (/Instagram/i.test(ua)) return { name: "Instagram", android, ios };
    if (/FBAN|FBAV|FB_IAB|FBIOS/i.test(ua)) return { name: "Facebook", android, ios };
    if (/musical_ly|TikTok|Bytedance/i.test(ua)) return { name: "TikTok", android, ios };
    if (/Snapchat/i.test(ua)) return { name: "Snapchat", android, ios };
    if (/LinkedInApp/i.test(ua)) return { name: "LinkedIn", android, ios };
    if (/\bLine\//i.test(ua)) return { name: "LINE", android, ios };
    return null;
}

export default function SignInPanel({ next = "/app", compact = false }: { next?: string; compact?: boolean }) {
    const [inApp, setInApp] = useState<InApp>(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [mode, setMode] = useState<"choose" | "email" | "sent">("choose");
    const [email, setEmail] = useState("");
    const [copied, setCopied] = useState(false);

    useEffect(() => { setInApp(detectInAppBrowser()); }, []);

    const google = async () => {
        setBusy(true);
        setError(null);
        try {
            await signInWithPopup(auth, new GoogleAuthProvider());
        } catch (err) {
            const code = (err as { code?: string })?.code ?? "";
            if (code === "auth/popup-closed-by-user" || code === "auth/cancelled-popup-request") setError(null);
            else if (code === "auth/popup-blocked") setError("Your browser blocked the sign-in window. Allow pop-ups for swaynow.eu, or use email.");
            else if (code === "auth/unauthorized-domain") setError("Sign-in isn't set up for this address yet. Open swaynow.eu instead.");
            else if (code === "auth/network-request-failed") setError("No connection. Check your internet and try again.");
            else setError("Google sign-in didn't work. Try again, or use email.");
        } finally {
            setBusy(false);
        }
    };

    const sendLink = async (e: React.FormEvent) => {
        e.preventDefault();
        const value = email.trim();
        if (!/^\S+@\S+\.\S+$/.test(value)) { setError("That email address doesn't look right."); return; }
        setBusy(true);
        setError(null);
        try {
            const url = `${window.location.origin}/auth/email?next=${encodeURIComponent(next)}`;
            await sendSignInLinkToEmail(auth, value, { url, handleCodeInApp: true });
            try { localStorage.setItem(EMAIL_KEY, value); } catch { /* private mode */ }
            setMode("sent");
        } catch (err) {
            const code = (err as { code?: string })?.code ?? "";
            if (code === "auth/operation-not-allowed") setError("Email sign-in isn't switched on yet. Please use Google for now.");
            else if (code === "auth/quota-exceeded") setError("Too many sign-in emails today. Please use Google, or try again tomorrow.");
            else setError("Couldn't send the email. Check the address and try again.");
        } finally {
            setBusy(false);
        }
    };

    const copyLink = async () => {
        try {
            await navigator.clipboard.writeText(window.location.href);
            setCopied(true);
            setTimeout(() => setCopied(false), 2500);
        } catch { /* ignore */ }
    };

    const chromeIntent = typeof window !== "undefined"
        ? `intent://${window.location.host}${window.location.pathname}${window.location.search}#Intent;scheme=https;package=com.android.chrome;end`
        : "";

    return (
        <div className="flex flex-col gap-2.5">
            {inApp && mode === "choose" && (
                <div className="mb-1 rounded-lg bg-action-soft p-4 text-[14px] leading-[1.45]">
                    <p className="font-bold">You&apos;re in {inApp.name}&apos;s browser</p>
                    <p className="mt-1 text-ink-2">
                        Google sign-in doesn&apos;t work here.{" "}
                        {inApp.ios ? "Tap the ⋯ menu and choose “Open in browser”, or sign in with email below." : "Open the page in Chrome, or sign in with email below."}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                        {inApp.android && <a href={chromeIntent} className={btn.quiet}><Icon name="external" size={18} />Open in Chrome</a>}
                        <button type="button" onClick={copyLink} className={btn.quiet}><Icon name="copy" size={18} />{copied ? "Link copied" : "Copy link"}</button>
                    </div>
                </div>
            )}

            {mode === "choose" && (
                <>
                    <button type="button" onClick={google} disabled={busy}
                            className="inline-flex min-h-[52px] items-center justify-center gap-2.5 rounded-lg border border-perf bg-sheet text-[16px] font-semibold text-ink transition-colors hover:border-ink disabled:opacity-60">
                        {busy ? <Spinner /> : <GoogleMark />}
                        Continue with Google
                    </button>
                    <button type="button" onClick={() => { setMode("email"); setError(null); }}
                            className="inline-flex min-h-[52px] items-center justify-center gap-2.5 rounded-lg border-[1.5px] border-ink text-[16px] font-semibold text-ink transition-colors hover:bg-ink hover:text-white">
                        <Icon name="mail" size={20} />
                        Continue with email
                    </button>
                </>
            )}

            {mode === "email" && (
                <form onSubmit={sendLink} className="flex flex-col gap-2.5">
                    <label htmlFor="signin-email" className="text-[15px] font-bold">Your email</label>
                    <input id="signin-email" type="email" inputMode="email" autoComplete="email" required
                           value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" data-autofocus
                           className="min-h-[52px] rounded-lg border border-perf bg-sheet px-4 text-[16px] outline-none focus:border-ink" />
                    <p className="text-[14px] leading-[1.45] text-ink-2">We&apos;ll email you a sign-in link. No password needed.</p>
                    <button type="submit" disabled={busy} className={btn.primary}>
                        {busy && <Spinner />}Email me a link
                    </button>
                    <button type="button" onClick={() => { setMode("choose"); setError(null); }} className={btn.text}>Back</button>
                </form>
            )}

            {mode === "sent" && (
                <div role="status" className="rounded-lg bg-action-soft p-4 text-[15px] leading-[1.45]">
                    <p className="font-bold">Check your inbox</p>
                    <p className="mt-1 text-ink-2">We sent a sign-in link to {email.trim()}. Open it on this device. It can take a minute, and sometimes lands in spam.</p>
                    <button type="button" onClick={() => setMode("email")} className={`${btn.text} -ml-2 mt-1`}>Use a different email</button>
                </div>
            )}

            {error && <p role="alert" className="rounded-lg bg-danger-soft px-4 py-3 text-[14px] text-danger">{error}</p>}

            {!compact && (
                <p className="mt-2 text-[13px] leading-[1.45] text-ink-2">
                    By continuing you agree to the <a href="/legal/terms" className="font-semibold text-ink underline">Terms</a> and
                    the <a href="/legal/privacy" className="font-semibold text-ink underline">Privacy Policy</a>.
                </p>
            )}
        </div>
    );
}
