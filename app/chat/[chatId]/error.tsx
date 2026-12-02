"use client";

import Link from "next/link";

export default function ChatError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
    return (
        <main className="flex min-h-dvh items-center justify-center bg-ground px-6">
            <div className="w-full max-w-sm rounded-md bg-sheet p-6">
                <h1 className="text-[22px] font-bold">The chat didn&apos;t load</h1>
                <p className="mt-2 text-[15px] leading-[1.5] text-ink-2">Check your connection and try again.</p>
                <div className="mt-5 flex gap-2">
                    <button type="button" onClick={() => reset()} className="inline-flex min-h-[48px] flex-1 items-center justify-center rounded-lg bg-action text-[15px] font-bold text-white hover:bg-action-deep">Try again</button>
                    <Link href="/chats" className="inline-flex min-h-[48px] flex-1 items-center justify-center rounded-lg border border-perf text-[15px] font-semibold text-ink no-underline hover:border-ink">All chats</Link>
                </div>
            </div>
        </main>
    );
}
