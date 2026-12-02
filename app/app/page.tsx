"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { db } from "@/lib/firebase";
import AppShell, { BellLink, useSway } from "../components/AppShell";
import PlanCard, { RequestState } from "../components/PlanCard";
import ReportSheet from "../components/ReportSheet";
import { Avatar, Icon, Logo, Spinner, btn, chip } from "../components/ui";
import {
    FreeStatus, Plan, categoryForFree, clock, isOpen, partOfDay, sharePlan, startMillis,
    subscribeOpenPlans, topFreeFor,
} from "@/lib/plans";
import { getDistanceKm } from "@/lib/distance";
import { getPlace } from "@/lib/places";
import {
    TrustScore, blockUser, chatIdFor, deletePost, getBlockedUserIds, getTrustScore, reportUser, sendJoinRequest,
} from "@/lib/requests";

export default function BoardPage() {
    return (
        <AppShell active="board">
            <Board />
        </AppShell>
    );
}

const RADII = [2, 5, 10, 20];

function Board() {
    const sway = useSway();
    const router = useRouter();
    const me = sway.user.uid;
    const place = getPlace(sway.home);

    const [scope, setScope] = useState<"place" | "nearby">(place ? "place" : "nearby");
    const [radius, setRadius] = useState(5);
    const [plans, setPlans] = useState<Plan[]>([]);
    const [loading, setLoading] = useState(true);
    const [feedError, setFeedError] = useState(false);
    const [blocked, setBlocked] = useState<Set<string>>(new Set());
    const [requests, setRequests] = useState<Record<string, "pending" | "accepted" | "rejected">>({});
    const [busy, setBusy] = useState<string | null>(null);
    const [trust, setTrust] = useState<Record<string, TrustScore>>({});
    const [reporting, setReporting] = useState<Plan | null>(null);
    const [tick, setTick] = useState(0);

    // Remember the last board someone looked at.
    useEffect(() => {
        try {
            const saved = localStorage.getItem("swaynow_scope");
            if (saved === "nearby" || (saved === "place" && place)) setScope(saved);
            const r = Number(localStorage.getItem("swaynow_radius"));
            if (RADII.includes(r)) setRadius(r);
        } catch { /* storage blocked */ }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);
    const pickScope = (s: "place" | "nearby") => { setScope(s); try { localStorage.setItem("swaynow_scope", s); } catch {} };
    const pickRadius = (r: number) => { setRadius(r); try { localStorage.setItem("swaynow_radius", String(r)); } catch {} };

    useEffect(() => {
        const t = setInterval(() => setTick((n) => n + 1), 30_000);
        return () => clearInterval(t);
    }, []);

    // Coming back from sign-up that started on a shared plan link.
    useEffect(() => {
        const next = new URLSearchParams(window.location.search).get("next");
        if (next && next.startsWith("/") && !next.startsWith("//")) router.replace(next);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => {
        if (sway.locationState === "idle") sway.locate();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => subscribeOpenPlans(
        (list) => { setPlans(list); setLoading(false); setFeedError(false); },
        (e) => { console.error("Feed error:", e); setLoading(false); setFeedError(true); },
    ), []);

    useEffect(() => {
        getBlockedUserIds(me).then((ids) => setBlocked(new Set(ids))).catch(() => {});
        return onSnapshot(query(collection(db, "requests"), where("senderUserId", "==", me)), (s) => {
            const map: Record<string, "pending" | "accepted" | "rejected"> = {};
            s.docs.forEach((d) => { const r = d.data(); map[r.postId] = r.status; });
            setRequests(map);
        }, () => {});
    }, [me]);

    const now = Date.now();
    const coords = sway.coords;
    const dist = (lat: number | null, lng: number | null) =>
        coords && lat != null && lng != null ? getDistanceKm(coords.lat, coords.lng, lat, lng) : null;

    const visible = useMemo(() => plans
        .filter((p) => isOpen(p, now) && !blocked.has(p.userId) && requests[p.id] !== "rejected")
        .sort((a, b) => startMillis(a) - startMillis(b)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [plans, blocked, requests, tick]);

    const placePlans = place ? visible.filter((p) => p.place === place.id) : [];
    const nearbyPlans = visible.filter((p) => {
        const d = dist(p.latitude, p.longitude);
        return d === null ? !coords : d <= radius;
    });
    const list = scope === "place" && place ? placePlans : nearbyPlans;

    const freeHere = sway.free.filter((f) => {
        if (f.uid === me || f.until.toMillis() <= now || blocked.has(f.uid)) return false;
        if (scope === "place" && place) return f.place === place.id;
        if (f.scope === "place" && f.place !== place?.id) return false;
        const d = dist(f.latitude, f.longitude);
        return d !== null && d <= radius;
    });

    // Load "met N people" for authors on screen.
    const authorKey = list.map((p) => p.userId).join(",");
    useEffect(() => {
        const missing = Array.from(new Set(list.map((p) => p.userId))).filter((u) => u !== me && !(u in trust));
        if (!missing.length) return;
        missing.forEach((u) => {
            getTrustScore(u).then((t) => setTrust((prev) => ({ ...prev, [u]: t }))).catch(() => {});
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [authorKey]);

    // ── Actions ────────────────────────────────────────────
    const join = async (p: Plan) => {
        setBusy(p.id);
        try {
            await sendJoinRequest(p.id, p.text, me, sway.name, p.userId, p.userName, sway.photo);
            sway.toast({ title: `Asked ${p.userName}`, body: "You'll get a notification when they answer." });
        } catch (e) {
            console.error(e);
            sway.toast({ title: "Couldn't send", body: "The plan may be full or over. Try again." });
        } finally {
            setBusy(null);
        }
    };

    const share = async (p: Plan) => {
        const r = await sharePlan(p);
        if (r === "copied") sway.toast({ title: "Link copied", body: "Anyone with the link can see this plan and ask to join." });
    };

    const remove = async (p: Plan) => {
        if (!confirm("Delete this plan? People who joined will lose it.")) return;
        try {
            await deletePost(p.id, me);
            sway.toast({ title: "Plan deleted" });
        } catch {
            sway.toast({ title: "Couldn't delete", body: "Try again." });
        }
    };

    const block = async (p: Plan) => {
        if (!confirm(`Block ${p.userName}? You won't see each other's plans or messages.`)) return;
        await blockUser(me, p.userId, p.userName).catch(() => {});
        setBlocked((prev) => new Set([...prev, p.userId]));
        sway.toast({ title: `${p.userName} is blocked`, body: "You can unblock them from their profile." });
    };

    const requestState = (p: Plan): RequestState => {
        const r = requests[p.id];
        return r === "accepted" ? "accepted" : r === "pending" ? "pending" : null;
    };

    const title = scope === "place" && place ? `${place.name} ${partOfDay()}` : "Near you, right now";
    const otherCount = scope === "place" ? nearbyPlans.filter((p) => p.place !== place?.id).length : placePlans.length;

    let subtitle: React.ReactNode;
    if (loading) subtitle = "Loading plans";
    else if (scope === "place") subtitle = <>
        {list.length === 0 ? "No plans in the building yet." : list.length === 1 ? "1 plan in the building." : `${list.length} plans in the building.`}
        {coords && otherCount > 0 && <> <button type="button" onClick={() => pickScope("nearby")} className="font-semibold text-ink underline underline-offset-2">{otherCount} more within {radius} km</button></>}
    </>;
    else subtitle = coords
        ? <>{list.length === 0 ? `No plans within ${radius} km yet.` : `${list.length === 1 ? "1 plan" : `${list.length} plans`} within ${radius} km.`}</>
        : <>{list.length === 0 ? "No open plans yet." : `${list.length === 1 ? "1 plan" : `${list.length} plans`} open now.`}</>;

    return (
        <div className="mx-auto max-w-[1180px]">
            {/* Phone header */}
            <header className="flex items-center gap-2 px-3 pb-1 pt-3 lg:hidden">
                <Logo size={34} />
                <span className="ml-1 min-w-0 flex-1 truncate text-[19px] font-extrabold">SwayNow</span>
                <BellLink unread={sway.unread} />
            </header>

            <div className="px-5 pt-2 lg:px-10 lg:pt-10">
                <div className="flex flex-wrap items-end gap-x-6 gap-y-3">
                    <div className="min-w-0">
                        <h1 className="flyer text-[38px] leading-none lg:text-[56px]">{title}</h1>
                        <p className="mt-2 text-[15px] leading-[1.35] text-ink-2">{subtitle}</p>
                    </div>
                    {place && (
                        <div role="group" aria-label="Which board" className="flex rounded-lg bg-sheet p-1 ring-1 ring-hair lg:ml-auto">
                            {([["place", place.name], ["nearby", "Nearby"]] as const).map(([k, label]) => (
                                <button key={k} type="button" aria-pressed={scope === k} onClick={() => pickScope(k)}
                                        className={`flex min-h-[40px] items-center gap-1.5 rounded-md px-3.5 text-[14px] font-semibold transition-colors ${scope === k ? "bg-ink text-white" : "text-ink-2 hover:text-ink"}`}>
                                    <Icon name={k === "place" ? "building" : "pin"} size={17} />{label}
                                </button>
                            ))}
                        </div>
                    )}
                </div>

                {scope === "nearby" && (
                    <div className="mt-4 flex flex-wrap items-center gap-2">
                        {coords ? (
                            <>
                                <span className="mr-1 text-[14px] text-ink-2">Within</span>
                                {RADII.map((r) => (
                                    <button key={r} type="button" aria-pressed={radius === r} onClick={() => pickRadius(r)} className={`${chip(radius === r)} h-9`}>{r} km</button>
                                ))}
                            </>
                        ) : sway.locationState === "asking" ? (
                            <span className="flex items-center gap-2 text-[14px] text-ink-2"><Spinner />Finding where you are</span>
                        ) : (
                            <p className="flex flex-wrap items-center gap-x-2 text-[14px] text-ink-2">
                                Location is off, so you&apos;re seeing every open plan.
                                <button type="button" onClick={() => sway.locate()} className={`${btn.text} -ml-2 min-h-0 py-1`}>Use my location</button>
                            </p>
                        )}
                    </div>
                )}
            </div>

            <FreeRow free={freeHere} />

            <section aria-label="Plans" className="px-4 pb-10 pt-5 lg:px-10">
                {loading && (
                    <div className="flex justify-center py-16"><Spinner className="text-action" /></div>
                )}
                {!loading && feedError && (
                    <p className="rounded-md bg-sheet p-5 text-[15px]">Couldn&apos;t load plans. Check your connection and reload the page.</p>
                )}
                {!loading && !feedError && list.length === 0 && (
                    <Quiet free={freeHere} where={scope === "place" && place ? place.name : null} />
                )}
                {!loading && list.length > 0 && (
                    <div className="grid items-start gap-5 md:grid-cols-2 2xl:grid-cols-3">
                        {list.map((p) => (
                            <PlanCard
                                key={p.id}
                                plan={p}
                                meId={me}
                                href={`/p/${p.id}`}
                                distanceKm={scope === "nearby" ? dist(p.latitude, p.longitude) : null}
                                trust={p.userId === me ? null : trust[p.userId] ?? null}
                                request={requestState(p)}
                                busy={busy === p.id}
                                onJoin={() => join(p)}
                                onOpenChat={() => router.push(`/chat/${chatIdFor(p.id, me)}`)}
                                onShare={() => share(p)}
                                onDelete={() => remove(p)}
                                onReport={() => setReporting(p)}
                                onBlock={() => block(p)}
                            />
                        ))}
                    </div>
                )}
            </section>

            <ReportSheet
                open={!!reporting}
                name={reporting?.userName ?? ""}
                onClose={() => setReporting(null)}
                onSubmit={async (reason) => {
                    if (!reporting) return;
                    await reportUser(me, reporting.userId, reporting.userName, reporting.id, reason);
                    sway.toast({ title: "Report sent", body: "Thank you. We'll take a look." });
                }}
            />
        </div>
    );
}

// ── Who's free ─────────────────────────────────────────────

function FreeRow({ free }: { free: FreeStatus[] }) {
    const sway = useSway();
    const mine = sway.myFree;
    return (
        <section aria-labelledby="free-title" className="pt-6">
            <h2 id="free-title" className="px-5 text-[15px] font-bold lg:px-10">Free right now</h2>
            <ul className="no-scrollbar mt-1 flex gap-3 overflow-x-auto px-5 pb-1 pt-1.5 lg:px-10">
                <li className="w-[68px] shrink-0">
                    <button type="button" onClick={sway.openFree} className="flex w-full flex-col items-center gap-1.5 text-center">
                        {mine
                            ? <Avatar name={sway.name} photo={sway.photo} size={52} seed={sway.user.uid} ring="live" />
                            : <span className="flex h-[52px] w-[52px] items-center justify-center rounded-full border-2 border-dashed border-action text-action"><Icon name="plus" size={22} strokeWidth={2.2} /></span>}
                        <span className={`text-[13px] font-bold ${mine ? "text-ink" : "text-action"}`}>{mine ? "You" : "I'm free"}</span>
                        {mine && <span className="-mt-1 text-[12px] text-ink-2">till {clock(mine.until.toMillis())}</span>}
                    </button>
                </li>
                {free.map((f) => (
                    <li key={f.uid} className="w-[68px] shrink-0">
                        <a href={`/profile/${f.uid}`} className="flex flex-col items-center gap-1.5 text-center text-ink no-underline">
                            <Avatar name={f.name} photo={f.photo} size={52} seed={f.uid} ring="live" />
                            <span className="w-full truncate text-[13px] font-bold">{f.name}</span>
                            <span className="-mt-1 w-full truncate text-[12px] text-ink-2">{f.ups.slice(0, 2).join(", ")}</span>
                        </a>
                    </li>
                ))}
                {free.length === 0 && (
                    <li className="flex items-center pl-1 text-[14px] leading-[1.4] text-ink-2">
                        {mine ? "You're the first one free. Others see you now." : "Nobody's marked free yet. Be the first."}
                    </li>
                )}
            </ul>
        </section>
    );
}

// ── Nothing posted yet ─────────────────────────────────────

function Quiet({ free, where }: { free: FreeStatus[]; where: string | null }) {
    const sway = useSway();
    const top = topFreeFor(free);
    const category = categoryForFree(top);

    const invite = async () => {
        const url = typeof window !== "undefined" ? window.location.origin : "https://swaynow.eu";
        const text = where ? `I'm using SwayNow to find people in ${where} who are up for something right now. Join the board:` : "I'm using SwayNow to find people nearby who are up for something right now:";
        try {
            if (navigator.share && /Mobi|Android|iPhone/.test(navigator.userAgent)) await navigator.share({ title: "SwayNow", text, url });
            else { await navigator.clipboard.writeText(`${text} ${url}`); sway.toast({ title: "Invite copied", body: "Paste it into your building's group chat." }); }
        } catch { /* cancelled */ }
    };

    return (
        <div className="grid gap-5 md:grid-cols-2">
            <div className="rounded-md bg-sheet p-5 shadow-[0_1px_1px_rgb(20_27_60/0.08)]">
                {free.length > 0 ? (
                    <>
                        <h2 className="text-[20px] font-bold">No plans yet, but {free.length === 1 ? "1 person is" : `${free.length} people are`} free</h2>
                        <div className="mt-3 flex">
                            {free.slice(0, 5).map((f, i) => <Avatar key={f.uid} name={f.name} photo={f.photo} seed={f.uid} size={40} ring="white" className={i ? "-ml-2.5" : ""} />)}
                        </div>
                        <button type="button" onClick={() => sway.openComposer({ category })} className={`${btn.primary} mt-4 w-full`}>
                            {top && top !== "Anything" ? `Start a ${top.toLowerCase()} plan for them` : "Start a plan for them"}
                        </button>
                        <p className="mt-2.5 text-[14px] text-ink-2">They&apos;ll see it at the top of the board.</p>
                    </>
                ) : (
                    <>
                        <h2 className="text-[20px] font-bold">Nothing posted {where ? `in ${where}` : "nearby"} yet</h2>
                        <p className="mt-1.5 text-[15px] leading-[1.45] text-ink-2">
                            Plans here reach everyone {where ? "in the building" : "close by"}. Start something small, it&apos;s how every board gets going.
                        </p>
                        <div className="mt-4 flex flex-wrap gap-2">
                            {(["Coffee", "Walk", "Food", "Study"] as const).map((c) => (
                                <button key={c} type="button" onClick={() => sway.openComposer({ category: c })} className={chip(false)}>{c}</button>
                            ))}
                        </div>
                    </>
                )}
            </div>
            <div className="rounded-md border-2 border-dashed border-perf p-5">
                <h2 className="text-[18px] font-bold">Bring people in</h2>
                <p className="mt-1.5 text-[15px] leading-[1.45] text-ink-2">
                    Boards come alive when a few neighbours join. Send the link to your {where ? "building's" : "friends'"} group chat.
                </p>
                <button type="button" onClick={invite} className={`${btn.quiet} mt-4`}><Icon name="share" size={18} />Invite people</button>
            </div>
        </div>
    );
}
