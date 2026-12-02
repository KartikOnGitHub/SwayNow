"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { collection, limit, onSnapshot, orderBy, query, where } from "firebase/firestore";
import { db } from "@/lib/firebase";
import AppShell, { PageHeader, useSway } from "../components/AppShell";
import PlanCard from "../components/PlanCard";
import { Avatar, ConfirmSheet, Icon, Spinner, btn } from "../components/ui";
import { Plan, acceptJoin, getPlan, isFull, isOpen, planFromDoc, sharePlan, startLabel, timeRange } from "@/lib/plans";
import { JoinRequest, TrustScore, cancelRequest, chatIdFor, deletePost, getTrustScore, rejectRequest } from "@/lib/requests";

export default function PlansPage() {
    return (
        <AppShell active="plans">
            <Plans />
        </AppShell>
    );
}

function Plans() {
    const sway = useSway();
    const router = useRouter();
    const me = sway.user.uid;

    const [pending, setPending] = useState<JoinRequest[]>([]);
    const [mine, setMine] = useState<Plan[] | null>(null);
    const [sent, setSent] = useState<JoinRequest[]>([]);
    const [sentPlans, setSentPlans] = useState<Record<string, Plan | null>>({});
    const [trust, setTrust] = useState<Record<string, TrustScore>>({});
    const [acting, setActing] = useState<string | null>(null);
    const [deleting, setDeleting] = useState<Plan | null>(null);

    useEffect(() => {
        const u1 = onSnapshot(query(collection(db, "requests"), where("receiverUserId", "==", me), where("status", "==", "pending")), (s) => {
            setPending(s.docs.map((d) => ({ id: d.id, ...d.data() } as JoinRequest))
                .sort((a, b) => (b.createdAt?.seconds ?? 0) - (a.createdAt?.seconds ?? 0)));
        }, () => {});
        const u2 = onSnapshot(query(collection(db, "posts"), where("userId", "==", me), orderBy("createdAt", "desc"), limit(10)), (s) => {
            setMine(s.docs.map((d) => planFromDoc(d.id, d.data())));
        }, () => setMine([]));
        const u3 = onSnapshot(query(collection(db, "requests"), where("senderUserId", "==", me)), (s) => {
            setSent(s.docs.map((d) => ({ id: d.id, ...d.data() } as JoinRequest)).filter((r) => r.status !== "rejected"));
        }, () => {});
        return () => { u1(); u2(); u3(); };
    }, [me]);

    // Plans I asked to join, to know their times and whether they're still on.
    useEffect(() => {
        sent.filter((r) => !(r.postId in sentPlans)).forEach((r) => {
            getPlan(r.postId).then((p) => setSentPlans((prev) => ({ ...prev, [r.postId]: p }))).catch(() =>
                setSentPlans((prev) => ({ ...prev, [r.postId]: null })));
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [sent]);

    useEffect(() => {
        pending.filter((r) => !(r.senderUserId in trust)).forEach((r) => {
            getTrustScore(r.senderUserId).then((t) => setTrust((prev) => ({ ...prev, [r.senderUserId]: t }))).catch(() => {});
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [pending]);

    const openMine = (mine ?? []).filter((p) => isOpen(p));
    const joining = sent
        .map((r) => ({ r, p: sentPlans[r.postId] }))
        .filter(({ p }) => p && isOpen(p)) as { r: JoinRequest; p: Plan }[];

    const accept = async (r: JoinRequest) => {
        setActing(r.id);
        try {
            await acceptJoin(r, sway.name);
            const chat = chatIdFor(r.postId, r.senderUserId);
            sway.toast({ title: `${r.senderUserName.split(" ")[0]} is in`, body: "Say hi and share where to meet.", action: { label: "Open chat", run: () => router.push(`/chat/${chat}`) } });
        } catch (e) {
            console.error(e);
            sway.toast({ title: "Couldn't accept", body: "The plan may be full or over." });
        } finally {
            setActing(null);
        }
    };

    const decline = async (r: JoinRequest) => {
        setActing(r.id);
        try { await rejectRequest(r.id); } catch { sway.toast({ title: "Couldn't update. Try again." }); }
        finally { setActing(null); }
    };

    return (
        <>
            <PageHeader title="My plans" />
            <div className="mx-auto max-w-3xl px-4 pb-12 lg:px-8">
                {pending.length > 0 && (
                    <section aria-labelledby="asks" className="pt-4">
                        <h2 id="asks" className="px-1 text-[17px] font-bold">Waiting for your answer</h2>
                        <ul className="mt-3 flex flex-col gap-3">
                            {pending.map((r) => {
                                const plan = openMine.find((p) => p.id === r.postId) ?? (mine ?? []).find((p) => p.id === r.postId);
                                const full = plan ? isFull(plan) : false;
                                const t = trust[r.senderUserId];
                                const name = r.senderUserName.split(" ")[0];
                                return (
                                    <li key={r.id} className="rounded-md bg-sheet p-4 shadow-[0_1px_1px_rgb(20_27_60/0.08)]">
                                        <Link href={`/profile/${r.senderUserId}`} className="flex items-center gap-3 text-ink no-underline">
                                            <Avatar name={name} photo={r.senderPhoto} seed={r.senderUserId} size={48} />
                                            <span className="min-w-0 flex-1">
                                                <span className="block text-[16px] font-bold">{name} wants to join</span>
                                                <span className="block text-[14px] text-ink-2">{t ? (t.metCount ? `Met ${t.metCount} ${t.metCount === 1 ? "person" : "people"} here` : "New here") : " "}</span>
                                            </span>
                                            <span className="text-[14px] font-semibold text-action">Profile</span>
                                        </Link>
                                        <p className="mt-3 rounded-md bg-ground px-3 py-2.5 text-[14px] leading-[1.4] text-ink-2">{r.postText}</p>
                                        <div className="mt-3 flex gap-2">
                                            <button type="button" onClick={() => decline(r)} disabled={acting === r.id} className={`${btn.quiet} flex-1`}>Not this time</button>
                                            <button type="button" onClick={() => accept(r)} disabled={acting === r.id || full} className={`${btn.primary} flex-1 min-h-[44px] text-[15px]`}>
                                                {acting === r.id ? <Spinner /> : full ? "Plan is full" : `Accept ${name}`}
                                            </button>
                                        </div>
                                    </li>
                                );
                            })}
                        </ul>
                    </section>
                )}

                <section aria-labelledby="hosting" className="pt-7">
                    <h2 id="hosting" className="px-1 text-[17px] font-bold">You&apos;re hosting</h2>
                    {mine === null ? (
                        <div className="flex justify-center py-10"><Spinner className="text-action" /></div>
                    ) : openMine.length === 0 ? (
                        <div className="mt-3 rounded-md border-2 border-dashed border-perf p-5">
                            <p className="text-[15px] leading-[1.45] text-ink-2">No open plans. Post what you&apos;re doing in the next few hours and people nearby can join.</p>
                            <button type="button" onClick={() => sway.openComposer()} className={`${btn.primary} mt-3`}><Icon name="plus" size={20} strokeWidth={2.4} />Post a plan</button>
                        </div>
                    ) : (
                        <div className="mt-3 grid gap-5 md:grid-cols-2">
                            {openMine.map((p) => (
                                <PlanCard key={p.id} plan={p} meId={me} href={`/p/${p.id}`}
                                          onShare={async () => { const r = await sharePlan(p); if (r === "copied") sway.toast({ title: "Link copied" }); }}
                                          onDelete={() => setDeleting(p)} />
                            ))}
                        </div>
                    )}
                </section>

                <section aria-labelledby="joining" className="pt-8">
                    <h2 id="joining" className="px-1 text-[17px] font-bold">You&apos;re joining</h2>
                    {joining.length === 0 ? (
                        <p className="mt-2 px-1 text-[15px] text-ink-2">Plans you ask to join show up here. <Link href="/app" className="font-semibold text-action">See the board</Link></p>
                    ) : (
                        <ul className="mt-3 flex flex-col gap-2.5">
                            {joining.map(({ r, p }) => (
                                <li key={r.id} className="flex flex-wrap items-center gap-3 rounded-md bg-sheet p-4 shadow-[0_1px_1px_rgb(20_27_60/0.08)]">
                                    <Avatar name={p.userName} photo={p.userPhoto} seed={p.userId} size={44} />
                                    <Link href={`/p/${p.id}`} className="min-w-0 flex-1 text-ink no-underline">
                                        <span className="block truncate text-[16px] font-bold">{p.text}</span>
                                        <span className="block text-[14px] text-ink-2">{p.userName}, {startLabel(p) === "Now" ? timeRange(p) : startLabel(p)}</span>
                                    </Link>
                                    {r.status === "accepted" ? (
                                        <Link href={`/chat/${chatIdFor(r.postId, me)}`} className={`${btn.primary} min-h-[44px] text-[15px]`}><Icon name="chat" size={18} />Chat</Link>
                                    ) : (
                                        <div className="flex items-center gap-2">
                                            <span className="rounded-md bg-ground px-2.5 py-1 text-[13px] font-semibold text-ink-2">Waiting</span>
                                            <button type="button" onClick={async () => { await cancelRequest(r.postId, me).catch(() => {}); }} className={`${btn.text} text-ink-2`}>Take back</button>
                                        </div>
                                    )}
                                </li>
                            ))}
                        </ul>
                    )}
                </section>
            </div>
            <ConfirmSheet open={!!deleting} title="Delete this plan?" body="It disappears from the board, and people who joined lose it."
                          confirmLabel="Delete plan" danger onClose={() => setDeleting(null)}
                          onConfirm={async () => { if (deleting) { await deletePost(deleting.id, me); sway.toast({ title: "Plan deleted" }); } }} />
        </>
    );
}
