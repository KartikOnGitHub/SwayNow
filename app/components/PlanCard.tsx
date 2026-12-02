"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Plan, isFull, isLive, isOpen, spotsLeft, startLabel, untilLabel } from "@/lib/plans";
import { formatDistance } from "@/lib/distance";
import type { TrustScore } from "@/lib/requests";
import { Avatar, Icon, IconName, LiveDot, MoreIcon, Spinner } from "./ui";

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
    onJoin?: () => void;
    onOpenChat?: () => void;
    onShare?: () => void;
    onReport?: () => void;
    onBlock?: () => void;
    onDelete?: () => void;
    onCancelRequest?: () => void;
}

export default function PlanCard(props: PlanCardProps) {
    const { plan, meId, distanceKm, trust, href, large } = props;
    const isMine = !!meId && plan.userId === meId;
    const live = isLive(plan);

    const trustLine = isMine ? "Your plan"
        : trust && trust.metCount > 0 ? `Met ${trust.metCount} ${trust.metCount === 1 ? "person" : "people"} here`
        : trust ? "New here" : "";

    const metaSecond = distanceKm != null && distanceKm >= 0 ? formatDistance(distanceKm) : untilLabel(plan);

    const head = (
        <>
            <div className="flex items-center gap-2.5">
                <Avatar name={plan.userName} photo={plan.userPhoto} size={large ? 52 : 40} seed={plan.userId} />
                <div className="flex min-w-0 flex-col gap-0.5">
                    <span className={`truncate font-bold ${large ? "text-[18px]" : "text-[16px]"}`}>{plan.userName}</span>
                    {trustLine && <span className="truncate text-[13px] text-ink-2">{trustLine}</span>}
                </div>
                <div className="ml-auto flex shrink-0 flex-col items-end gap-0.5">
                    <span className="flex items-center gap-1.5 text-[14px] font-bold tabular-nums">
                        {live && <LiveDot />}{startLabel(plan)}
                    </span>
                    <span className="text-[13px] text-ink-2">{metaSecond}</span>
                </div>
            </div>
            <p className={`flyer mt-3.5 break-words ${large ? "text-[34px] leading-[1.02]" : "text-[27px] leading-[1.04]"}`}>{plan.text}</p>
        </>
    );

    return (
        <article className="paper group relative focus-within:z-10">
            <div className="relative rounded-t-[4px] bg-sheet">
                {href ? (
                    <Link href={href} className="block p-4 pr-12 text-ink no-underline outline-offset-[-3px] md:pr-12">
                        {head}
                    </Link>
                ) : (
                    <div className="p-4 pr-12">{head}</div>
                )}
                <CardMenu {...props} isMine={isMine} />
            </div>
            <Strips {...props} isMine={isMine} />
        </article>
    );
}

// ── The tear-off strips ────────────────────────────────────
// Each spot is a strip. Taken spots are torn off and show who took them.

function Strips({ plan, meId, request, busy, onJoin, onOpenChat, onShare, large, isMine }: PlanCardProps & { isMine: boolean }) {
    const h = large ? "h-16" : "h-14";
    const full = isFull(plan);
    const left = spotsLeft(plan);
    const meGoing = !!meId && plan.going.some((g) => g.uid === meId);

    // The one action strip
    let action: React.ReactNode;
    if (isMine) {
        action = <ActionStrip label="Share" icon="share" tone="white" onClick={onShare} />;
    } else if (request === "accepted" || meGoing) {
        action = <ActionStrip label="Open chat" icon="chat" tone="blue" onClick={onOpenChat} />;
    } else if (request === "pending") {
        action = (
            <div className="relative flex flex-[1.3] flex-col items-center justify-center gap-0.5 pt-2">
                <div className="torn absolute inset-x-0 top-0 h-2 bg-sheet" />
                <span className="text-[13px] font-bold">Asked</span>
                <span className="text-[12px] text-ink-2">Waiting</span>
            </div>
        );
    } else if (!isOpen(plan)) {
        action = <div className="flex flex-[1.3] items-center justify-center text-[13px] font-bold text-ink-2">Ended</div>;
    } else if (full) {
        action = <div className="flex flex-[1.3] items-center justify-center text-[13px] font-bold text-ink-2">Full</div>;
    } else {
        action = (
            <button type="button" onClick={onJoin} disabled={busy}
                    className="flex flex-[1.3] items-center justify-center gap-2 rounded-b-[3px] border-t-2 border-dashed border-perf bg-action text-[17px] font-bold text-white transition-colors hover:bg-action-deep disabled:opacity-70">
                {busy ? <Spinner /> : "I'm in"}
            </button>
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
                {going.map((g) => <TornStrip key={g.uid} name={g.uid === meId ? "You" : g.name} photo={g.photo} seed={g.uid} />)}
                {action}
                {Array.from({ length: openCount }).map((_, i) => (
                    <div key={i} className="flex flex-1 items-center justify-center rounded-b-[3px] border-t-2 border-dashed border-perf bg-sheet text-[13px] text-ink-2">Open</div>
                ))}
            </div>
        );
    }

    // Bigger plans: who's going, the action, and how many spots are left.
    return (
        <div role="group" aria-label={`${plan.goingCount} going`} className={`flex ${h} gap-0.5`}>
            {going.length > 0 && (
                <div className="relative flex flex-[1.6] items-center justify-center gap-2 pt-2">
                    <div className="torn absolute inset-x-0 top-0 h-2 bg-sheet" />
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
                <div className="flex flex-1 items-center justify-center rounded-b-[3px] border-t-2 border-dashed border-perf bg-sheet px-1 text-center text-[13px] text-ink-2">
                    {left} {left === 1 ? "spot" : "spots"} left
                </div>
            )}
            {left == null && going.length === 0 && (
                <div className="flex flex-1 items-center justify-center rounded-b-[3px] border-t-2 border-dashed border-perf bg-sheet text-[13px] text-ink-2">Anyone can join</div>
            )}
        </div>
    );
}

function TornStrip({ name, photo, seed }: { name: string; photo: string | null; seed: string }) {
    return (
        <div className="relative flex min-w-0 flex-1 items-center justify-center gap-1.5 px-1 pt-2">
            <div className="torn absolute inset-x-0 top-0 h-2 bg-sheet" />
            <Avatar name={name} photo={photo} seed={seed} size={24} />
            <span className="truncate text-[13px] font-semibold text-ink-2">{name}<span className="sr-only"> is going</span></span>
        </div>
    );
}

function ActionStrip({ label, icon, tone, onClick }: { label: string; icon: IconName; tone: "blue" | "white"; onClick?: () => void }) {
    return (
        <button type="button" onClick={onClick}
                className={`flex flex-[1.3] items-center justify-center gap-2 rounded-b-[3px] border-t-2 border-dashed border-perf text-[16px] font-bold transition-colors ${
                    tone === "blue" ? "bg-action text-white hover:bg-action-deep" : "bg-sheet text-ink hover:bg-ground-deep"
                }`}>
            <Icon name={icon} size={18} />{label}
        </button>
    );
}

// ── Menu ───────────────────────────────────────────────────

function CardMenu({ isMine, onShare, onReport, onBlock, onDelete, meId }: PlanCardProps & { isMine: boolean }) {
    const [open, setOpen] = useState(false);
    const box = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!open) return;
        const close = (e: MouseEvent | KeyboardEvent) => {
            if (e instanceof KeyboardEvent ? e.key === "Escape" : !box.current?.contains(e.target as Node)) setOpen(false);
        };
        document.addEventListener("mousedown", close);
        document.addEventListener("keydown", close);
        return () => { document.removeEventListener("mousedown", close); document.removeEventListener("keydown", close); };
    }, [open]);

    if (!meId) return null;
    const items: { label: string; icon: IconName; run?: () => void; danger?: boolean }[] = isMine
        ? [{ label: "Share link", icon: "link", run: onShare }, { label: "Delete plan", icon: "trash", run: onDelete, danger: true }]
        : [{ label: "Share link", icon: "link", run: onShare }, { label: "Report", icon: "flag", run: onReport }, { label: "Block", icon: "block", run: onBlock, danger: true }];

    return (
        <div ref={box} className="absolute right-1.5 top-1.5">
            <button type="button" aria-label="More options" aria-expanded={open} onClick={() => setOpen((v) => !v)}
                    className="flex h-10 w-10 items-center justify-center rounded-full text-ink-2 hover:bg-ground hover:text-ink">
                <MoreIcon size={20} />
            </button>
            {open && (
                <div role="menu" className="absolute right-0 top-11 z-20 min-w-[170px] overflow-hidden rounded-lg bg-sheet py-1 shadow-[0_10px_30px_rgb(20_27_60/0.18)] ring-1 ring-hair">
                    {items.filter((i) => i.run).map((i) => (
                        <button key={i.label} type="button" role="menuitem" onClick={() => { setOpen(false); i.run?.(); }}
                                className={`flex min-h-[44px] w-full items-center gap-2.5 px-4 text-left text-[15px] font-medium hover:bg-ground ${i.danger ? "text-danger" : "text-ink"}`}>
                            <Icon name={i.icon} size={18} />{i.label}
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
}
