"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { db } from "@/lib/firebase";
import AppShell, { PageHeader, useSway } from "../components/AppShell";
import { Avatar, Icon, Spinner, btn } from "../components/ui";
import { JoinRequest, chatIdFor } from "@/lib/requests";

export default function ChatsPage() {
    return (
        <AppShell active="chats">
            <Chats />
        </AppShell>
    );
}

function Chats() {
    const { user } = useSway();
    const me = user.uid;
    const [asHost, setAsHost] = useState<JoinRequest[] | null>(null);
    const [asGuest, setAsGuest] = useState<JoinRequest[] | null>(null);

    useEffect(() => {
        const u1 = onSnapshot(query(collection(db, "requests"), where("receiverUserId", "==", me), where("status", "==", "accepted")),
            (s) => setAsHost(s.docs.map((d) => ({ id: d.id, ...d.data() } as JoinRequest))), () => setAsHost([]));
        const u2 = onSnapshot(query(collection(db, "requests"), where("senderUserId", "==", me), where("status", "==", "accepted")),
            (s) => setAsGuest(s.docs.map((d) => ({ id: d.id, ...d.data() } as JoinRequest))), () => setAsGuest([]));
        return () => { u1(); u2(); };
    }, [me]);

    const loading = asHost === null || asGuest === null;
    const chats = [...(asHost ?? []), ...(asGuest ?? [])]
        .sort((a, b) => (b.createdAt?.seconds ?? 0) - (a.createdAt?.seconds ?? 0));

    return (
        <>
            <PageHeader title="Chats" />
            <div className="mx-auto max-w-3xl px-4 pb-12 pt-3 lg:px-8">
                {loading && <div className="flex justify-center py-16"><Spinner className="text-action" /></div>}
                {!loading && chats.length === 0 && (
                    <div className="rounded-md border-2 border-dashed border-perf p-6">
                        <h2 className="text-[18px] font-bold">No chats yet</h2>
                        <p className="mt-1.5 text-[15px] leading-[1.45] text-ink-2">A chat opens when a host says yes to you, or when you say yes to someone who wants to join your plan.</p>
                        <Link href="/app" className={`${btn.primary} mt-4`}>See what&apos;s on</Link>
                    </div>
                )}
                {!loading && chats.length > 0 && (
                    <ul className="overflow-hidden rounded-md bg-sheet shadow-[0_1px_1px_rgb(20_27_60/0.08)]">
                        {chats.map((r) => {
                            const iAmHost = r.receiverUserId === me;
                            const other = iAmHost ? r.senderUserName : (r.receiverUserName || "Host");
                            const otherId = iAmHost ? r.senderUserId : r.receiverUserId;
                            return (
                                <li key={r.id} className="border-b border-hair last:border-0">
                                    <Link href={`/chat/${chatIdFor(r.postId, r.senderUserId)}`} className="flex min-h-[72px] items-center gap-3 px-4 py-3 text-ink no-underline hover:bg-ground/60">
                                        <Avatar name={other} photo={iAmHost ? r.senderPhoto : null} seed={otherId} size={46} />
                                        <span className="min-w-0 flex-1">
                                            <span className="block text-[16px] font-bold">{other.split(" ")[0]}</span>
                                            <span className="block truncate text-[14px] text-ink-2">{iAmHost ? "Joining your plan: " : "Their plan: "}{r.postText}</span>
                                        </span>
                                        <Icon name="chevronRight" size={20} className="text-ink-2" />
                                    </Link>
                                </li>
                            );
                        })}
                    </ul>
                )}
            </div>
        </>
    );
}
