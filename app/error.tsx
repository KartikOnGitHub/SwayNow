"use client";

import { useEffect } from "react";
import { Logo } from "./components/ui";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
    useEffect(() => {
        console.error("SwayNow error:", error);
    }, [error]);

    return (
        <main className="flex min-h-dvh items-center justify-center bg-ground px-6">
            <div className="w-full max-w-sm rounded-md bg-sheet p-6">
                <Logo size={40} title="SwayNow" />
                <h1 className="mt-5 text-[22px] font-bold">Something went wrong</h1>
                <p className="mt-2 text-[15px] leading-[1.5] text-ink-2">It&apos;s on our side, not yours. Try again, and if it keeps happening, reload the page.</p>
                {process.env.NODE_ENV === "development" && (
                    <pre className="mt-3 whitespace-pre-wrap break-all rounded-md bg-ground p-3 text-[12px] text-danger">{error.message}</pre>
                )}
                <div className="mt-5 flex gap-2">
                    <button type="button" onClick={() => reset()} className="inline-flex min-h-[48px] flex-1 items-center justify-center rounded-lg bg-action text-[15px] font-bold text-white hover:bg-action-deep">Try again</button>
                    <button type="button" onClick={() => { window.location.href = "/app"; }} className="inline-flex min-h-[48px] flex-1 items-center justify-center rounded-lg border border-perf text-[15px] font-semibold hover:border-ink">Go to the board</button>
                </div>
            </div>
        </main>
    );
}
