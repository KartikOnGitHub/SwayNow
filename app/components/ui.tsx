"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

// ── Logo ───────────────────────────────────────────────────
// White pin on the brand-blue rounded square. `outlined` adds a white ring
// so the square stays visible on a blue background.

export function Logo({ size = 36, outlined = false, title }: { size?: number; outlined?: boolean; title?: string }) {
    return (
        <svg width={size} height={size} viewBox="0 0 36 36" role={title ? "img" : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
            {outlined
                ? <rect x="1" y="1" width="34" height="34" rx="9.5" fill="#4F7FFF" stroke="#FFFFFF" strokeWidth="2" />
                : <rect width="36" height="36" rx="10" fill="#4F7FFF" />}
            <path d="M18 7.5c-4.4 0-8 3.5-8 7.9 0 5.9 8 13.1 8 13.1s8-7.2 8-13.1c0-4.4-3.6-7.9-8-7.9z" fill="#FFFFFF" />
            <circle cx="18" cy="15.3" r="3" fill="#4F7FFF" />
        </svg>
    );
}

export function Wordmark({ className = "" }: { className?: string }) {
    return <span className={`text-[20px] font-extrabold tracking-[-0.01em] ${className}`}>SwayNow</span>;
}

// ── Icons ──────────────────────────────────────────────────
// One stroke style everywhere: 24 grid, 1.8 stroke, round caps.

const PATHS: Record<string, React.ReactNode> = {
    board: <><rect x="4" y="4" width="7" height="9" rx="1.5" /><rect x="13" y="4" width="7" height="6" rx="1.5" /><rect x="4" y="15" width="7" height="5" rx="1.5" /><rect x="13" y="12" width="7" height="8" rx="1.5" /></>,
    calendar: <><rect x="4" y="5" width="16" height="15" rx="2" /><path d="M4 10h16M9 3v4M15 3v4" /></>,
    plus: <path d="M12 5v14M5 12h14" />,
    chat: <path d="M5 18.5V7a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H8z" />,
    user: <><circle cx="12" cy="8.5" r="3.5" /><path d="M5 20c1.2-3.5 4-5 7-5s5.8 1.5 7 5" /></>,
    bell: <><path d="M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15z" /><path d="M10 20.5a2 2 0 0 0 4 0" /></>,
    chevronDown: <path d="M7 10l5 5 5-5" />,
    chevronLeft: <path d="M15 5l-7 7 7 7" />,
    chevronRight: <path d="M9 5l7 7-7 7" />,
    share: <><path d="M12 15V4" /><path d="M8 8l4-4 4 4" /><path d="M5 12v7a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-7" /></>,
    link: <><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" /><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" /></>,
    shield: <><path d="M12 3l7 3v5.5c0 4.3-3 7.9-7 9.5-4-1.6-7-5.2-7-9.5V6z" /><path d="M9 12l2.2 2.2L15.5 10" /></>,
    shieldPlain: <path d="M12 3l7 3v5.5c0 4.3-3 7.9-7 9.5-4-1.6-7-5.2-7-9.5V6z" />,
    check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
    clock: <><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></>,
    pin: <><path d="M12 21s-6.5-5.6-6.5-11A6.5 6.5 0 0 1 18.5 10c0 5.4-6.5 11-6.5 11z" /><circle cx="12" cy="10" r="2.3" /></>,
    pinCheck: <><path d="M12 21s-6.5-5.6-6.5-11A6.5 6.5 0 0 1 18.5 10c0 5.4-6.5 11-6.5 11z" /><path d="M9.5 10l1.8 1.8 3.2-3.3" /></>,
    people: <><circle cx="9" cy="9" r="3" /><path d="M3.5 19c.8-3 3-4.5 5.5-4.5s4.7 1.5 5.5 4.5" /><path d="M15.5 6.2a3 3 0 0 1 0 5.6" /><path d="M17 14.8c1.8.6 3 2 3.5 4.2" /></>,
    lock: <><rect x="5" y="10.5" width="14" height="10" rx="2" /><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" /></>,
    x: <path d="M6 6l12 12M18 6L6 18" />,
    flag: <path d="M5 21V4h11l-1.5 4L16 12H5" />,
    block: <><circle cx="12" cy="12" r="8.5" /><path d="M6 6l12 12" /></>,
    mail: <><rect x="3.5" y="5.5" width="17" height="13" rx="2" /><path d="M4 7l8 6 8-6" /></>,
    send: <><path d="M5 12h13" /><path d="M13 6l6 6-6 6" /></>,
    logout: <><path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4" /><path d="M10 16l-4-4 4-4" /><path d="M6 12h10" /></>,
    building: <><rect x="5" y="3.5" width="14" height="17" rx="1.5" /><path d="M9 8h2M13 8h2M9 12h2M13 12h2M10.5 20.5v-4h3v4" /></>,
    edit: <><path d="M4 20h4L19 9l-4-4L4 16z" /><path d="M13.5 6.5l4 4" /></>,
    trash: <><path d="M5 7h14" /><path d="M10 7V5h4v2" /><path d="M7 7l1 13h8l1-13" /></>,
    phone: <><rect x="7" y="3" width="10" height="18" rx="2" /><path d="M11 18h2" /></>,
    sparkle: <path d="M12 4v4M12 16v4M4 12h4M16 12h4" />,
    repeat: <><path d="M4 11a7 7 0 0 1 12-5l2 2" /><path d="M18 4v4h-4" /><path d="M20 13a7 7 0 0 1-12 5l-2-2" /><path d="M6 20v-4h4" /></>,
    external: <><path d="M14 4h6v6" /><path d="M20 4l-9 9" /><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" /></>,
    copy: <><rect x="8" y="8" width="12" height="12" rx="2" /><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3" /></>,
    sliders: <><path d="M4 7h10M18 7h2M4 17h4M12 17h8" /><circle cx="16" cy="7" r="2" /><circle cx="10" cy="17" r="2" /></>,
    coffee: <><path d="M5 9h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5z" /><path d="M16 10h1.5a2.5 2.5 0 0 1 0 5H16" /><path d="M9 3.5c0 1.4 1 1.4 1 2.8M12.5 3.5c0 1.4 1 1.4 1 2.8" /></>,
    food: <><path d="M8 3v7M5.5 3v4a2.5 2.5 0 0 0 5 0V3M8 10v11" /><path d="M17 21V3c-2 1.5-3 4-3 7v3h3" /></>,
    walk: <><circle cx="13" cy="4.5" r="1.8" /><path d="M10 21l2.2-6.2L10 12l1-4.2 3 2.2 3 1" /><path d="M12.2 14.8l3 2.2.8 4" /><path d="M11 7.8l-3 2.2-1 3" /></>,
    sport: <><circle cx="12" cy="12" r="8.5" /><path d="M3.5 12h17" /><path d="M7 5.5c2.8 3.6 2.8 9.4 0 13M17 5.5c-2.8 3.6-2.8 9.4 0 13" /></>,
    study: <><path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H11v15H5.5A1.5 1.5 0 0 0 4 20.5z" /><path d="M20 5.5A1.5 1.5 0 0 0 18.5 4H13v15h5.5a1.5 1.5 0 0 1 1.5 1.5z" /></>,
    bag: <><path d="M5 8h14l-1 12H6z" /><path d="M9 8V6a3 3 0 0 1 6 0v2" /></>,
    night: <path d="M19 14.5A7.5 7.5 0 0 1 9.5 5a7.5 7.5 0 1 0 9.5 9.5z" />,
};

export type IconName = keyof typeof PATHS;

export function Icon({ name, size = 22, strokeWidth = 1.8, className = "" }: { name: IconName; size?: number; strokeWidth?: number; className?: string }) {
    return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth}
             strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={`shrink-0 ${className}`}>
            {PATHS[name]}
        </svg>
    );
}

export function MoreIcon({ size = 22 }: { size?: number }) {
    return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <circle cx="5" cy="12" r="1.8" /><circle cx="12" cy="12" r="1.8" /><circle cx="19" cy="12" r="1.8" />
        </svg>
    );
}

export function GoogleMark({ size = 20 }: { size?: number }) {
    return (
        <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
            <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
            <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
            <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
            <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
        </svg>
    );
}

// ── Avatar ─────────────────────────────────────────────────

const TINTS = ["#D9E3FF", "#FFE0D2", "#DDF0E2", "#EEE2FB", "#FFE9B8", "#D6F0F5"];

function tintFor(seed: string): string {
    let h = 0;
    for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) | 0;
    return TINTS[Math.abs(h) % TINTS.length];
}

export function Avatar({
    name, photo, size = 40, seed, ring, className = "",
}: { name: string; photo?: string | null; size?: number; seed?: string; ring?: "live" | "dashed" | "white"; className?: string }) {
    const initial = (name || "?").trim().charAt(0).toUpperCase() || "?";
    const ringClass = ring === "live" ? "ring-[2.5px] ring-live ring-offset-2 ring-offset-[var(--ring-offset,var(--color-ground))]"
        : ring === "white" ? "ring-2 ring-white"
        : "";
    return (
        <span
            aria-hidden="true"
            className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full font-bold text-ink ${ringClass} ${className}`}
            style={{ width: size, height: size, background: tintFor(seed ?? name), fontSize: Math.round(size * 0.4) }}
        >
            {photo
                // eslint-disable-next-line @next/next/no-img-element
                ? <img src={photo} alt="" referrerPolicy="no-referrer" className="absolute inset-0 h-full w-full object-cover" />
                : initial}
        </span>
    );
}

// ── Small pieces ───────────────────────────────────────────

export function Spinner({ className = "" }: { className?: string }) {
    return <span aria-hidden="true" className={`inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent ${className}`} />;
}

export function LiveDot() {
    return <span aria-hidden="true" className="inline-block h-2 w-2 rounded-full bg-live" />;
}

export const btn = {
    primary: "inline-flex min-h-[48px] items-center justify-center gap-2 rounded-lg bg-action px-5 text-[16px] font-bold text-white transition-colors hover:bg-action-deep disabled:cursor-not-allowed disabled:opacity-50",
    secondary: "inline-flex min-h-[48px] items-center justify-center gap-2 rounded-lg border-[1.5px] border-ink bg-transparent px-5 text-[16px] font-semibold text-ink transition-colors hover:bg-ink hover:text-white disabled:opacity-50",
    quiet: "inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-perf bg-sheet px-4 text-[15px] font-semibold text-ink transition-colors hover:border-ink disabled:opacity-50",
    text: "inline-flex min-h-[44px] items-center justify-center gap-1.5 px-2 text-[15px] font-semibold text-action hover:text-action-deep",
    icon: "inline-flex h-11 w-11 items-center justify-center rounded-full text-ink transition-colors hover:bg-ink/[0.06]",
};

export function chip(on: boolean): string {
    return `inline-flex h-10 shrink-0 items-center gap-1.5 rounded-md border px-3.5 text-[14px] font-semibold transition-colors ${
        on ? "border-ink bg-ink text-white" : "border-perf bg-sheet text-ink hover:border-ink"
    }`;
}

// ── Sheet ──────────────────────────────────────────────────
// Bottom sheet on phones, centred dialog on laptops.

export function Sheet({
    open, onClose, label, children, size = "md",
}: { open: boolean; onClose: () => void; label: string; children: React.ReactNode; size?: "md" | "lg" }) {
    const panel = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!open) return;
        const prev = document.activeElement as HTMLElement | null;
        const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
        document.addEventListener("keydown", onKey);
        const overflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        const t = setTimeout(() => {
            const first = panel.current?.querySelector<HTMLElement>("[data-autofocus], textarea, input, button");
            first?.focus();
        }, 30);
        return () => {
            clearTimeout(t);
            document.removeEventListener("keydown", onKey);
            document.body.style.overflow = overflow;
            prev?.focus?.();
        };
    }, [open, onClose]);

    if (!open || typeof document === "undefined") return null;
    // Rendered at the end of <body>, so a tilted or shadowed parent can't trap it.
    return createPortal(
        <div className="fixed inset-0 z-50 flex items-end justify-center md:items-center md:p-6" role="dialog" aria-modal="true" aria-label={label}>
            <div className="animate-fade absolute inset-0 bg-ink/45" onClick={onClose} />
            <div
                ref={panel}
                className={`animate-sheet relative max-h-[94dvh] w-full overflow-y-auto rounded-t-2xl bg-sheet pb-[env(safe-area-inset-bottom)] md:rounded-2xl ${size === "lg" ? "md:max-w-xl" : "md:max-w-md"}`}
            >
                <span aria-hidden="true" className="mx-auto mt-2.5 block h-1 w-10 rounded-full bg-perf md:hidden" />
                {children}
            </div>
        </div>,
        document.body,
    );
}

// ── Confirm ────────────────────────────────────────────────
// Used instead of the browser's confirm(), which some phone browsers and
// in-app browsers (Instagram, Facebook) silently skip.

export function ConfirmSheet({
    open, title, body, confirmLabel, danger = false, onConfirm, onClose,
}: {
    open: boolean;
    title: string;
    body?: string;
    confirmLabel: string;
    danger?: boolean;
    onConfirm: () => Promise<void> | void;
    onClose: () => void;
}) {
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const run = async () => {
        setBusy(true);
        setError(null);
        try {
            await onConfirm();
            onClose();
        } catch {
            setError("That didn't work. Check your connection and try again.");
        } finally {
            setBusy(false);
        }
    };

    return (
        <Sheet open={open} onClose={() => { if (!busy) { setError(null); onClose(); } }} label={title}>
            <div className="px-5 pb-6 pt-3 md:px-6 md:pt-6">
                <h2 className="text-[20px] font-bold leading-tight">{title}</h2>
                {body && <p className="mt-2 text-[15px] leading-[1.45] text-ink-2">{body}</p>}
                {error && <p role="alert" className="mt-3 rounded-lg bg-danger-soft px-4 py-3 text-[14px] text-danger">{error}</p>}
                <div className="mt-5 flex gap-2">
                    <button type="button" onClick={onClose} disabled={busy} className={`${btn.quiet} flex-1`}>Cancel</button>
                    <button type="button" onClick={run} disabled={busy} data-autofocus
                            className={`inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-lg px-4 text-[15px] font-bold text-white disabled:opacity-60 ${danger ? "bg-danger hover:opacity-90" : "bg-action hover:bg-action-deep"}`}>
                        {busy && <Spinner />}{confirmLabel}
                    </button>
                </div>
            </div>
        </Sheet>
    );
}
