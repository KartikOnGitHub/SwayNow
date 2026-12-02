"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { isSignInWithEmailLink, signInWithEmailLink } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { EMAIL_KEY } from "../../components/SignInPanel";
import { Logo, Spinner, btn } from "../../components/ui";

function safeNext(): string {
    const next = new URLSearchParams(window.location.search).get("next") ?? "/app";
    return next.startsWith("/") && !next.startsWith("//") ? next : "/app";
}

export default function EmailLinkPage() {
    const router = useRouter();
    const [state, setState] = useState<"working" | "needEmail" | "bad" | "error">("working");
    const [email, setEmail] = useState("");
    const [busy, setBusy] = useState(false);

    const finish = async (address: string) => {
        setBusy(true);
        try {
            await signInWithEmailLink(auth, address, window.location.href);
            try { localStorage.removeItem(EMAIL_KEY); } catch { /* ignore */ }
            router.replace(safeNext());
        } catch (e) {
            const code = (e as { code?: string })?.code ?? "";
            setState(code === "auth/invalid-email" ? "needEmail" : "error");
        } finally {
            setBusy(false);
        }
    };

    useEffect(() => {
        if (!isSignInWithEmailLink(auth, window.location.href)) { setState("bad"); return; }
        let saved: string | null = null;
        try { saved = localStorage.getItem(EMAIL_KEY); } catch { /* ignore */ }
        if (saved) finish(saved);
        else setState("needEmail");
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    return (
        <main className="flex min-h-dvh items-center justify-center bg-ground px-5">
            <div className="w-full max-w-sm rounded-md bg-sheet p-6">
                <Logo size={40} title="SwayNow" />
                {state === "working" && (
                    <p className="mt-5 flex items-center gap-2.5 text-[16px]"><Spinner className="text-action" />Signing you in</p>
                )}
                {state === "needEmail" && (
                    <form onSubmit={(e) => { e.preventDefault(); if (email.trim()) finish(email.trim()); }}>
                        <h1 className="mt-5 text-[20px] font-bold">Confirm your email</h1>
                        <p className="mt-1.5 text-[15px] leading-[1.45] text-ink-2">You opened the link on a different device or browser. Type the email you used.</p>
                        <label htmlFor="confirm-email" className="sr-only">Email</label>
                        <input id="confirm-email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)}
                               className="mt-4 min-h-[48px] w-full rounded-lg border border-perf px-4 text-[16px] outline-none focus:border-ink" />
                        <button type="submit" disabled={busy} className={`${btn.primary} mt-3 w-full`}>{busy && <Spinner />}Sign in</button>
                    </form>
                )}
                {(state === "bad" || state === "error") && (
                    <>
                        <h1 className="mt-5 text-[20px] font-bold">{state === "bad" ? "This link doesn't work" : "This link has expired"}</h1>
                        <p className="mt-1.5 text-[15px] leading-[1.45] text-ink-2">Sign-in links work once and expire after a while. Ask for a new one.</p>
                        <Link href="/app" className={`${btn.primary} mt-4 w-full`}>Get a new link</Link>
                    </>
                )}
            </div>
        </main>
    );
}
