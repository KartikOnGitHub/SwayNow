import Link from "next/link";
import { Logo } from "./components/ui";

export default function NotFound() {
    return (
        <main className="flex min-h-dvh items-center justify-center bg-ground px-6">
            <div className="w-full max-w-sm">
                <div className="paper -rotate-1">
                    <div className="rounded-t-[4px] bg-sheet p-6">
                        <Logo size={40} title="SwayNow" />
                        <h1 className="flyer mt-5 text-[40px] leading-none">This page isn&apos;t here</h1>
                        <p className="mt-3 text-[16px] leading-[1.5] text-ink-2">The link may be old. Plans on SwayNow only last a few hours.</p>
                    </div>
                    <div aria-hidden="true" className="flex h-10 gap-0.5">
                        <div className="relative flex-1"><div className="torn absolute inset-x-0 top-0 h-2 bg-sheet" /></div>
                        <div className="relative flex-1"><div className="torn absolute inset-x-0 top-0 h-2 bg-sheet" /></div>
                        <div className="flex-1 rounded-b-[3px] border-t-2 border-dashed border-perf bg-sheet" />
                    </div>
                </div>
                <Link href="/app" className="mt-8 inline-flex min-h-[52px] w-full items-center justify-center rounded-lg bg-action text-[16px] font-bold text-white no-underline hover:bg-action-deep">See what&apos;s on now</Link>
            </div>
        </main>
    );
}
