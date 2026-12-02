"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { onAuthStateChanged, User } from "firebase/auth";
import { doc, onSnapshot, Timestamp } from "firebase/firestore";
import { auth, db } from "@/lib/firebase";
import type { PublicPlan } from "@/lib/publicPlan";
import { Plan, isFull, isOpen, planFromDoc, sharePlan, spotsLeft, timeRange, toCategory } from "@/lib/plans";
import { getPlace } from "@/lib/places";
import { getUserProfile } from "@/lib/profile";
import { TrustScore, cancelRequest, chatIdFor, getTrustScore, sendJoinRequest } from "@/lib/requests";
import PlanCard from "../../components/PlanCard";
import SignInPanel from "../../components/SignInPanel";
import { Icon, Logo, Sheet, Spinner, Wordmark, btn } from "../../components/ui";

function fromPublic(p: PublicPlan): Plan {
    return {
        id: p.id,
        text: p.text,
        category: toCategory(p.category),
        userId: p.userId,
        userName: p.userName,
        userPhoto: p.userPhoto,
        createdAt: p.createdAt ? Timestamp.fromMillis(p.createdAt) : null,
        startsAt: p.startsAt ? Timestamp.fromMillis(p.startsAt) : null,
        expiresAt: Timestamp.fromMillis(p.expiresAt),
        latitude: 0,
        longitude: 0,
        place: p.place,
        spots: p.spots,
        going: p.going,
        goingCount: p.goingCount,
    };
}

type ReqStatus = "pending" | "accepted" | "rejected" | null;

export default function PlanView({ id, initial }: { id: string; initial: PublicPlan | null }) {
    const router = useRouter();
    const [plan, setPlan] = useState<Plan | null | undefined>(initial ? fromPublic(initial) : undefined);
    const [user, setUser] = useState<User | null>(null);
    const [authReady, setAuthReady] = useState(false);
    const [status, setStatus] = useState<ReqStatus>(null);
    const [trust, setTrust] = useState<TrustScore | null>(null);
    const [signInOpen, setSignInOpen] = useState(false);
    const [wantsToJoin, setWantsToJoin] = useState(false);
    const [busy, setBusy] = useState(false);
    const [message, setMessage] = useState<string | null>(null);

    useEffect(() => onAuthStateChanged(auth, (u) => { setUser(u); setAuthReady(true); }), []);

    // Live plan (anyone can read a single plan).
    useEffect(() => onSnapshot(doc(db, "posts", id),
        // An empty snapshot from the offline cache must not hide the plan the server already sent.
        (s) => { if (!s.exists() && s.metadata.fromCache) return; setPlan(s.exists() ? planFromDoc(s.id, s.data()) : null); },
        () => { if (plan === undefined) setPlan(null); },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    ), [id]);

    // My request for this plan, if any.
    useEffect(() => {
        if (!user) { setStatus(null); return; }
        return onSnapshot(doc(db, "requests", chatIdFor(id, user.uid)),
            (s) => setStatus(s.exists() ? (s.data().status as ReqStatus) : null),
            () => setStatus(null));
    }, [id, user]);

    useEffect(() => {
        if (!user || !plan || plan.userId === user.uid) return;
        getTrustScore(plan.userId).then(setTrust).catch(() => {});
    }, [user, plan?.userId]); // eslint-disable-line react-hooks/exhaustive-deps

    const isMine = !!user && !!plan && plan.userId === user.uid;

    const join = async () => {
        if (!plan) return;
        if (!user) { setWantsToJoin(true); setSignInOpen(true); return; }
        setBusy(true);
        setMessage(null);
        try {
            const profile = await getUserProfile(user.uid);
            if (!profile?.bio?.trim() || !profile.interests?.length) {
                // New people set up a profile first, then come straight back here.
                router.push(`/app?next=${encodeURIComponent(`/p/${id}`)}`);
                return;
            }
            const name = (profile.displayName || user.displayName || "Someone").split(" ")[0];
            await sendJoinRequest(plan.id, plan.text, user.uid, name, plan.userId, plan.userName, profile.photoURL ?? user.photoURL ?? null);
            setMessage(`Asked ${plan.userName}. You'll get a notification when they answer.`);
        } catch (e) {
            console.error(e);
            setMessage("Couldn't send. The plan may be full or over.");
        } finally {
            setBusy(false);
        }
    };

    // Finish joining after signing in from this page.
    useEffect(() => {
        if (user && wantsToJoin) {
            setSignInOpen(false);
            setWantsToJoin(false);
            join();
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [user, wantsToJoin]);

    const share = async () => {
        if (!plan) return;
        const r = await sharePlan(plan);
        if (r === "copied") setMessage("Link copied. Paste it into WhatsApp or your story.");
    };

    const open = plan ? isOpen(plan) : false;
    const place = plan ? getPlace(plan.place) : null;
    const left = plan ? spotsLeft(plan) : null;

    let heading = "";
    if (plan === null) heading = "This plan isn't here anymore";
    else if (plan && !open) heading = "This plan has ended";
    else if (isMine) heading = "Your plan";
    else if (plan) heading = `Join ${plan.userName}`;

    return (
        <div className="min-h-dvh bg-ground">
            <div className="relative">
                <div aria-hidden="true" className="absolute inset-x-0 top-0 h-[230px] bg-brand md:h-[260px]" />
                <div className="relative mx-auto max-w-2xl px-4 pt-4 md:pt-6">
                    <div className="flex items-center gap-2">
                        <Link href={user ? "/app" : "/"} className="flex items-center gap-2 text-white no-underline">
                            <Logo size={32} outlined />
                            <Wordmark className="text-[19px] text-white" />
                        </Link>
                        <span className="ml-auto">
                            {authReady && (user
                                ? <Link href="/app" className="inline-flex min-h-[40px] items-center rounded-lg bg-white px-3.5 text-[15px] font-bold text-navy no-underline hover:bg-white/90">Board</Link>
                                : <button type="button" onClick={() => setSignInOpen(true)} className="inline-flex min-h-[40px] items-center rounded-lg bg-white px-3.5 text-[15px] font-bold text-navy hover:bg-white/90">Sign in</button>)}
                        </span>
                    </div>
                    <h1 className="flyer mt-6 text-[40px] leading-[0.98] text-white md:text-[52px]">{heading || " "}</h1>

                    <div className="mt-5">
                        {plan === undefined && <div className="flex justify-center rounded-md bg-sheet py-16"><Spinner className="text-action" /></div>}
                        {plan === null && (
                            <div className="rounded-md bg-sheet p-6">
                                <p className="text-[16px] leading-[1.5]">It may have been deleted. Plans on SwayNow only last a few hours anyway.</p>
                                <Link href="/app" className={`${btn.primary} mt-4`}>See what&apos;s on now</Link>
                            </div>
                        )}
                        {plan && (
                            <PlanCard
                                plan={plan}
                                meId={user?.uid ?? null}
                                large
                                trust={isMine ? null : trust}
                                request={status === "accepted" ? "accepted" : status === "pending" ? "pending" : null}
                                busy={busy}
                                onJoin={open ? join : undefined}
                                onOpenChat={() => user && router.push(`/chat/${chatIdFor(plan.id, user.uid)}`)}
                                onShare={share}
                            />
                        )}
                    </div>
                </div>
            </div>

            {plan && (
                <div className="mx-auto max-w-2xl px-4 pb-14">
                    {message && <p role="status" className="mt-4 rounded-lg bg-action-soft px-4 py-3 text-[15px]">{message}</p>}
                    {status === "rejected" && <p className="mt-4 rounded-lg bg-sheet px-4 py-3 text-[15px] text-ink-2">{plan.userName} said not this time. There&apos;s always another plan on the board.</p>}

                    <ul className="mt-5 flex flex-col gap-3.5 rounded-md bg-sheet p-5">
                        <li className="flex gap-3">
                            <Icon name="clock" className="mt-0.5" />
                            <span><span className="block text-[15px] font-bold">{timeRange(plan)}</span>
                                <span className="block text-[14px] text-ink-2">{open ? "The plan disappears after that." : "This plan is over."}</span></span>
                        </li>
                        <li className="flex gap-3">
                            <Icon name="pin" className="mt-0.5" />
                            <span><span className="block text-[15px] font-bold">{place ? `Around ${place.longName}` : "Close to where it was posted"}</span>
                                <span className="block text-[14px] leading-[1.4] text-ink-2">{isMine ? "Share the exact spot in the chat with each person you accept." : `${plan.userName} shares the exact spot in your chat once you're in.`}</span></span>
                        </li>
                        <li className="flex gap-3">
                            <Icon name="people" className="mt-0.5" />
                            <span><span className="block text-[15px] font-bold">
                                {plan.spots == null ? "No limit" : `${plan.spots} ${plan.spots === 1 ? "spot" : "spots"}, ${left} still open`}
                            </span>
                                <span className="block text-[14px] text-ink-2">
                                    {plan.going.length ? `${plan.going.map((g) => g.uid === user?.uid ? "You" : g.name).join(", ")} ${plan.going.length === 1 && plan.going[0].uid !== user?.uid ? "is" : "are"} going.` : `${isMine ? "You decide" : `${plan.userName} decides`} who comes.`}
                                </span></span>
                        </li>
                    </ul>

                    {!user && open && !isFull(plan) && (
                        <div className="mt-5 rounded-md bg-sheet p-5">
                            <p className="text-[16px] font-bold">Tap “I&apos;m in” to ask {plan.userName}</p>
                            <p className="mt-1 text-[15px] leading-[1.45] text-ink-2">No app to download. Sign in with Google or email, it takes about 20 seconds.</p>
                        </div>
                    )}

                    {status === "pending" && user && (
                        <button type="button" onClick={async () => { await cancelRequest(plan.id, user.uid).catch(() => {}); setMessage("Request taken back."); }}
                                className={`${btn.quiet} mt-4 w-full`}>Take back my request</button>
                    )}

                    <button type="button" onClick={share} className={`${btn.secondary} mt-4 w-full`}><Icon name="share" size={20} />Share this plan</button>

                    {!open && <Link href="/app" className={`${btn.primary} mt-3 w-full`}>See what&apos;s on now</Link>}

                    <p className="mt-6 flex items-start gap-2 text-[14px] leading-[1.45] text-ink-2">
                        <Icon name="shieldPlain" size={18} className="mt-0.5" />
                        {user ? "Meet in a public place first. You can report or block anyone from their profile."
                            : `${plan.userName} sees your first name and photo when you ask. The exact spot is only shared after they say yes.`}
                    </p>
                    {!user && (
                        <div className="mt-8 border-t border-line pt-6">
                            <p className="text-[14px] leading-[1.45] text-ink-2">
                                SwayNow shows what people nearby are doing in the next few hours, so you can join. <Link href="/" className="font-semibold text-ink">How it works</Link>
                            </p>
                        </div>
                    )}
                </div>
            )}

            <Sheet open={signInOpen} onClose={() => { setSignInOpen(false); setWantsToJoin(false); }} label="Sign in to join">
                <div className="px-5 pb-6 pt-3 md:px-6 md:pt-6">
                    <h2 className="text-[20px] font-bold">{plan ? `Sign in so ${plan.userName} knows who's asking` : "Sign in"}</h2>
                    <p className="mt-1.5 mb-4 text-[15px] leading-[1.45] text-ink-2">Only your first name and photo are shown.</p>
                    <SignInPanel next={`/p/${id}`} />
                </div>
            </Sheet>
        </div>
    );
}
