"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { collection, doc, onSnapshot, orderBy, query, Timestamp, updateDoc, where } from "firebase/firestore";
import { db } from "@/lib/firebase";
import AppShell, { PageHeader, useSway } from "../components/AppShell";
import { Icon, IconName, Spinner } from "../components/ui";

interface Notif {
    id: string;
    type: string;
    title: string;
    body: string;
    read: boolean;
    data?: Record<string, string>;
    createdAt: Timestamp | null;
}

export default function NotificationsPage() {
    return (
        <AppShell active="notifications">
            <Notifications />
        </AppShell>
    );
}

const ICONS: Record<string, IconName> = {
    join_request: "people",
    request_accepted: "check",
    request_rejected: "x",
    new_message: "chat",
};

function ago(ts: Timestamp | null): string {
    if (!ts) return "";
    const mins = Math.floor((Date.now() - ts.toMillis()) / 60000);
    if (mins < 1) return "just now";
    if (mins < 60) return `${mins} min ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs} h ago`;
    return `${Math.floor(hrs / 24)} d ago`;
}

function Notifications() {
    const router = useRouter();
    const { user } = useSway();
    const [list, setList] = useState<Notif[] | null>(null);

    useEffect(() => {
        const q = query(collection(db, "notifications"), where("toUserId", "==", user.uid), orderBy("createdAt", "desc"));
        return onSnapshot(q, (snap) => {
            const items = snap.docs.map((d) => ({ id: d.id, ...d.data() } as Notif));
            setList(items);
            // Clear the badge shortly after the list has been seen.
            const unread = items.filter((n) => !n.read);
            if (unread.length) setTimeout(() => unread.forEach((n) => updateDoc(doc(db, "notifications", n.id), { read: true }).catch(() => {})), 1500);
        }, () => setList([]));
    }, [user.uid]);

    const open = (n: Notif) => {
        if (!n.read) updateDoc(doc(db, "notifications", n.id), { read: true }).catch(() => {});
        if (n.type === "join_request") router.push("/plans");
        else if (n.data?.chatId) router.push(`/chat/${n.data.chatId}`);
    };

    return (
        <>
            <PageHeader title="Notifications" />
            <div className="mx-auto max-w-3xl px-4 pb-12 pt-3 lg:px-8">
                {list === null && <div className="flex justify-center py-16"><Spinner className="text-action" /></div>}
                {list?.length === 0 && (
                    <div className="rounded-md border-2 border-dashed border-perf p-6">
                        <h2 className="text-[18px] font-bold">Nothing yet</h2>
                        <p className="mt-1.5 text-[15px] leading-[1.45] text-ink-2">You&apos;ll see it here when someone asks to join your plan, says yes to you, or sends you a message.</p>
                    </div>
                )}
                {list && list.length > 0 && (
                    <ul className="overflow-hidden rounded-md bg-sheet shadow-[0_1px_1px_rgb(20_27_60/0.08)]">
                        {list.map((n) => (
                            <li key={n.id} className="border-b border-hair last:border-0">
                                <button type="button" onClick={() => open(n)} className={`flex w-full items-start gap-3 px-4 py-3.5 text-left hover:bg-ground/60 ${n.read ? "" : "bg-action-soft/60"}`}>
                                    <span className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${n.read ? "bg-ground text-ink-2" : "bg-action text-white"}`}>
                                        <Icon name={ICONS[n.type] ?? "bell"} size={20} />
                                    </span>
                                    <span className="min-w-0 flex-1">
                                        <span className="flex items-start gap-2">
                                            <span className="flex-1 text-[15px] font-bold">{n.title.replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, "").trim()}</span>
                                            <span className="shrink-0 pt-0.5 text-[13px] text-ink-2">{ago(n.createdAt)}</span>
                                        </span>
                                        <span className="mt-0.5 block text-[14px] leading-[1.4] text-ink-2">{n.body}</span>
                                    </span>
                                    {!n.read && <span className="sr-only">Unread</span>}
                                </button>
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </>
    );
}
