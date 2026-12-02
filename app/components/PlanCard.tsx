"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Category, PAPER, Plan, isFull, isLive, isOpen, spotsLeft, startLabel, untilLabel } from "@/lib/plans";
import { formatDistance } from "@/lib/distance";
import type { TrustScore } from "@/lib/requests";
import { Avatar, Icon, IconName, LiveDot, MoreIcon, Sheet, Spinner } from "./ui";

export type RequestState = "pending" | "accepted" | null;

export interface PlanCardProps {
    plan: Plan;
    meId: string | null;
    distanceKm?: number | null;
    trust?: TrustScore | null;
    request?: RequestState;
    busy?: boolean;
    href?: string;
    large?: boolean;
    tilt?: number;              // degrees; notes on a board hang slightly crooked
    onJoin?: () => void;
    onOpenChat?: () => void;
    onShare?: () => void;
    onReport?: () => void;
    onBlock?: () => void;
    onDelete?: () => void;
    onCancelRequest?: () => void;
}

export const CATEGORY_ICON: Record<Category, IconName> = {
    Coffee: "coffee", Food: "food", Walk: "walk", Sport: "sport", Study: "study",
    Groceries: "bag", "Going out": "night", Other: "sparkle",
};

/** A gentle, stable tilt for the n-th note on a board. */
export function tiltFor(i: number): number {
    return [-0.7, 0.5, -0.3, 0.8, -0.5, 0.3][i % 6];
}

export default function PlanCard(props: PlanCardProps) {
    const { plan, meId, distanceKm, trust, href, large, tilt = 0 } = props;
    const isMine = !!meId && plan.userId === meId;
    const live = isLive(plan);
    const { paper } = PAPER[plan.category];
    const [menuOpen, setMenuOpen] = useState(false);

    const trustLine = isMine ? "Your plan"
        : trust && trust.metCount > 0 ? `Met ${trust.metCount} ${trust.metCount === 1 ? "person" : "people"} here`
        : trust ? "New here" : "";

    const metaSecond = distanceKm != null && distanceKm >= 0 ? formatDistance(distanceKm) : untilLabel(plan);

    const head = (
        <>
            <div className="flex items-center gap-2.5">
                <Avatar name={plan.userName} photo={plan.userPhoto} size={large ? 52 : 42} seed={plan.userId} ring="white" />
                <div className="flex min-w-0 flex-col gap-0.5">
                    <span className={`truncate font-bold ${large ? "text-[18px]" : "text-[16px]"}`}>{plan.userName}</span>
                    {trustLine && <span className="truncate text-[13px] text-ink-2">{trustLine}</span>}
                </div>
                <div className="ml-auto flex shrink-0 flex-col items-end gap-0.5">
                    <span className={`flex items-center gap-1.5 text-[14px] font-bold tabular-nums ${live ? "rounded-full bg-white/70 px-2 py-0.5" : ""}`}>
                        {live && <LiveDot />}{startLabel(plan)}
                    </span>
                    <span className="text-[13px] text-ink-2">{metaSecond}</span>
                </div>
            </div>
            <p className={`flyer mt-3 break-words ${large ? "text-[36px] leading-[1.02]" : "text-[28px] leading-[1.03]"}`}>{plan.text}</p>
            <p className="mt-2.5 flex items-center gap-1.5 text-[13px] font-semibold text-ink-2">
                <Icon name={CATEGORY_ICON[plan.category]} size={16} strokeWidth={2} />
                {plan.category === "Other" ? "Anything" : plan.category}
            </p>
        </>
    );

    return (
        <article className="pinned paper group relative" style={{ ["--tilt" as string]: `${tilt}deg`, zIndex: menuOpen ? 30 : undefined }}>
            <span aria-hidden="true" className="absolute -top-[7px] left-1/2 z-[1] -ml-[7px] h-[14px] w-[14px] rounded-full bg-ink shadow-[inset_-2px_-2px_0_rgb(255_255_255/0.22),0_2px_3px_rgb(20_27_60/0.35)]" />
            <div className="relative rounded-t-[4px]" style={{ background: paper }}>
                {href ? (
                    <Link href={href} className="block p-4 pr-12 pt-5 text-ink no-underline outline-offset-[-3px]">
                        {head}
                    </Link>
                ) : (
                    <div className="p-4 pr-12 pt-5">{head}</div>
                )}
                <CardMenu {...props} isMine={isMine} open={menuOpen} setOpen={setMenuOpen} />
            </div>
            <Strips {...props} isMine={isMine} />
        </article>
    );
}

// ── The tear-off strips ────────────────────────────────────
// Each spot is a strip. Taken spots are torn off and show who took them.

function Strips({ plan, meId, request, busy, onJoin, onOpenChat, onShare, large, isMine }: PlanCardProps & { isMine: boolean }) {
    const h = large ? "h-16" : "h-14";
    const { paper, edge } = PAPER[plan.category];
    const full = isFull(plan);
    const left = spotsLeft(plan);
    const meGoing = !!meId && plan.going.some((g) => g.uid === meId);
    const [tearing, setTearing] = useState(false);

    useEffect(() => {
        if (!tearing) return;
        const t = setTimeout(() => setTearing(false), 900);
        return () => clearTimeout(t);
    }, [tearing]);

    const openStrip = { background: paper, borderTopColor: edge };

    const join = () => {
        if (!onJoin) return;
        if (meId) {
            setTearing(true);
            try { navigator.vibrate?.(18); } catch { /* not supported */ }
        }
        onJoin();
    };

    // The one action strip
    let action: React.ReactNode;
    if (isMine) {
        action = (
            <button type="button" onClick={onShare} style={openStrip}
                    className="flex flex-[1.3] items-center justify-center gap-2 rounded-b-[3px] border-t-2 border-dashed text-[16px] font-bold text-ink transition-[filter] hover:brightness-95 active:scale-[0.98]">
                <Icon name="share" size={18} />Share
            </button>
        );
    } else if (request === "accepted" || meGoing) {
        action = (
            <button type="button" onClick={onOpenChat} style={{ borderTopColor: edge }}
                    className="flex flex-[1.3] items-center justify-center gap-2 rounded-b-[3px] border-t-2 border-dashed bg-action text-[16px] font-bold text-white transition-colors hover:bg-action-deep active:scale-[0.98]">
                <Icon name="chat" size={18} />Open chat
            </button>
        );
    } else if (request === "pending") {
        action = (
            <div className="relative flex flex-[1.3] flex-col items-center justify-center gap-0.5 pt-2">
                <div className="torn absolute inset-x-0 top-0 h-2" style={{ background: paper }} />
                <span className="text-[13px] font-bold">Asked</span>
                <span className="text-[12px] text-ink-2">Waiting for a yes</span>
            </div>
        );
    } else if (!isOpen(plan)) {
        action = <div className="flex flex-[1.3] items-center justify-center text-[13px] font-bold text-ink-2">Ended</div>;
    } else if (full) {
        action = <div className="flex flex-[1.3] items-center justify-center text-[13px] font-bold text-ink-2">Full</div>;
    } else {
        action = (
            <div className="relative flex flex-[1.3]">
                {tearing && <div className="torn absolute inset-x-0 top-0 h-2" style={{ background: paper }} />}
                <button type="button" onClick={join} disabled={busy || tearing} style={{ borderTopColor: edge }}
                        className={`flex flex-1 items-center justify-center gap-2 rounded-b-[3px] border-t-2 border-dashed bg-action text-[17px] font-bold text-white shadow-[inset_0_-3px_0_rgb(0_0_0/0.12)] transition-colors hover:bg-action-deep active:scale-[0.97] disabled:cursor-default ${tearing ? "animate-tear" : ""}`}>
                    {busy && !tearing ? <Spinner /> : "I'm in"}
                </button>
            </div>
        );
    }

    const going = plan.going.filter((g) => g.uid !== meId || request !== "pending");
    const smallPlan = plan.spots != null && plan.spots <= 4;

    if (smallPlan) {
        // One strip per spot.
        const actionTakesSpot = !isMine && !full && request !== "accepted" && !meGoing && isOpen(plan);
        const openCount = Math.max(0, (plan.spots ?? 0) - going.length - (actionTakesSpot ? 1 : 0));
        return (
            <div role="group" aria-label={`${plan.goingCount} going, ${left ?? 0} ${left === 1 ? "spot" : "spots"} left`} className={`flex ${h} gap-0.5`}>
                {going.map((g) => <TornStrip key={g.uid} name={g.uid === meId ? "You" : g.name} photo={g.photo} seed={g.uid} paper={paper} />)}
                {action}
                {Array.from({ length: openCount }).map((_, i) => (
                    <div key={i} style={openStrip} className="flex flex-1 items-center justify-center rounded-b-[3px] border-t-2 border-dashed text-[13px] text-ink-2">Open</div>
                ))}
            </div>
        );
    }

    // Bigger plans: who's going, the action, and how many spots are left.
    return (
        <div role="group" aria-label={`${plan.goingCount} going`} className={`flex ${h} gap-0.5`}>
            {going.length > 0 && (
                <div className="relative flex flex-[1.6] items-center justify-center gap-2 pt-2">
                    <div className="torn absolute inset-x-0 top-0 h-2" style={{ background: paper }} />
                    <span className="flex">
                        {going.slice(0, 3).map((g, i) => (
                            <Avatar key={g.uid} name={g.name} photo={g.photo} seed={g.uid} size={26} ring="white" className={i ? "-ml-2" : ""} />
                        ))}
                    </span>
                    <span className="text-[13px] font-bold">{plan.goingCount} going</span>
                </div>
            )}
            {action}
            {left != null && !full && (
                <div style={openStrip} className="flex flex-1 items-center justify-center rounded-b-[3px] border-t-2 border-dashed px-1 text-center text-[13px] text-ink-2">
                    {left} {left === 1 ? "spot" : "spots"} left
                </div>
            )}
            {left == null && going.length === 0 && (
                <div style={openStrip} className="flex flex-1 items-center justify-center rounded-b-[3px] border-t-2 border-dashed text-[13px] text-ink-2">Anyone can join</div>
            )}
        </div>
    );
}

function TornStrip({ name, photo, seed, paper }: { name: string; photo: string | null; seed: string; paper: string }) {
    return (
        <div className="relative flex min-w-0 flex-1 items-center justify-center gap-1.5 px-1 pt-2">
            <div className="torn absolute inset-x-0 top-0 h-2" style={{ background: paper }} />
            <Avatar name={name} photo={photo} seed={seed} size={24} ring="white" />
            <span className="truncate text-[13px] font-semibold text-ink-2">{name}<span className="sr-only"> is going</span></span>
        </div>
    );
}

// ── Menu ───────────────────────────────────────────────────

function CardMenu({ plan, isMine, onShare, onReport, onBlock, onDelete, meId, open, setOpen }: PlanCardProps & { isMine: boolean; open: boolean; setOpen: (v: boolean) => void }) {
    const box = useRef<HTMLDivElement>(null);
    const [sheet, setSheet] = useState(false);

    useEffect(() => {
        if (!open) return;
        const close = (e: PointerEvent | KeyboardEvent) => {
            if (e instanceof KeyboardEvent ? e.key === "Escape" : !box.current?.contains(e.target as Node)) setOpen(false);
        };
        document.addEventListener("pointerdown", close);
        document.addEventListener("keydown", close);
        return () => { document.removeEventListener("pointerdown", close); document.removeEventListener("keydown", close); };
    }, [open, setOpen]);

    if (!meId) return null;
    const items: { label: string; icon: IconName; run?: () => void; danger?: boolean }[] = (isMine
        ? [{ label: "Share link", icon: "link" as IconName, run: onShare }, { label: "Delete plan", icon: "trash" as IconName, run: onDelete, danger: true }]
        : [{ label: "Share link", icon: "link" as IconName, run: onShare }, { label: `Report ${plan.userName}`, icon: "flag" as IconName, run: onReport }, { label: `Block ${plan.userName}`, icon: "block" as IconName, run: onBlock, danger: true }]
    ).filter((i) => i.run);

    // Phones get a bottom sheet with big buttons; laptops get a small menu.
    const toggle = () => {
        const touch = typeof window !== "undefined" && window.matchMedia("(hover: none), (pointer: coarse)").matches;
        if (touch) setSheet(true);
        else setOpen(!open);
    };

    return (
        <div ref={box} className="absolute right-1.5 top-2.5">
            <button type="button" aria-label="More options" aria-expanded={open || sheet} onClick={toggle}
                    className="flex h-11 w-11 items-center justify-center rounded-full text-ink-2 hover:bg-black/[0.06] hover:text-ink">
                <MoreIcon size={20} />
            </button>
            {open && (
                <div role="menu" className="absolute right-0 top-12 z-40 min-w-[190px] overflow-hidden rounded-lg bg-sheet py-1 shadow-[0_10px_30px_rgb(20_27_60/0.18)] ring-1 ring-hair">
                    {items.map((i) => (
                        <button key={i.label} type="button" role="menuitem" onClick={() => { setOpen(false); i.run?.(); }}
                                className={`flex min-h-[44px] w-full items-center gap-2.5 px-4 text-left text-[15px] font-medium hover:bg-ground ${i.danger ? "text-danger" : "text-ink"}`}>
                            <Icon name={i.icon} size={18} />{i.label}
                        </button>
                    ))}
                </div>
            )}
            <Sheet open={sheet} onClose={() => setSheet(false)} label={`Options for ${plan.userName}'s plan`}>
                <div className="px-4 pb-4 pt-2">
                    <p className="truncate px-1 pb-2 text-[14px] text-ink-2">{plan.text}</p>
                    <div className="overflow-hidden rounded-xl bg-ground">
                        {items.map((i) => (
                            <button key={i.label} type="button" onClick={() => { setSheet(false); setTimeout(() => i.run?.(), 60); }}
                                    className={`flex min-h-[54px] w-full items-center gap-3 border-b border-line/60 px-4 text-left text-[16px] font-semibold last:border-0 active:bg-ground-deep ${i.danger ? "text-danger" : "text-ink"}`}>
                                <Icon name={i.icon} size={20} />{i.label}
                            </button>
                        ))}
                    </div>
                    <button type="button" onClick={() => setSheet(false)} className="mt-2 flex min-h-[54px] w-full items-center justify-center rounded-xl bg-ground text-[16px] font-bold text-ink active:bg-ground-deep">Cancel</button>
                </div>
            </Sheet>
        </div>
    );
}
