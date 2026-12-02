"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { addDoc, collection, doc, getDoc, onSnapshot, orderBy, query, serverTimestamp, Timestamp } from "firebase/firestore";
import { db } from "@/lib/firebase";
import AppShell, { useSway } from "../../components/AppShell";
import ReportSheet from "../../components/ReportSheet";
import { Avatar, ConfirmSheet, Icon, MoreIcon, Sheet, Spinner, btn } from "../../components/ui";
import { buildMessageNotif } from "@/lib/notifications";
import { Plan, clock, firstName, getPlan, isOpen, startMillis, timeRange } from "@/lib/plans";
import { getUserProfile } from "@/lib/profile";
import { blockUser, isBlockedEitherWay, reportUser, saveInteraction, unblockUser } from "@/lib/requests";

interface Message {
    id: string;
    senderId: string;
    senderName: string;
    text: string;
    kind?: "text" | "spot" | "checkin";
    mapUrl?: string;
    createdAt: Timestamp | null;
}

const MAP_PREFIX = "https://www.google.com/maps/";

export default function ChatPage() {
    const { chatId } = useParams<{ chatId: string }>();
    return (
        <AppShell active="chats" hideMobileNav signInNext={`/chat/${chatId}`}>
            <Chat chatId={chatId} />
        </AppShell>
    );
}

function Chat({ chatId }: { chatId: string }) {
    const sway = useSway();
    const router = useRouter();
    const me = sway.user.uid;
    const postId = chatId.slice(0, chatId.lastIndexOf("_"));

    const [access, setAccess] = useState<"checking" | "ok" | "pending" | "denied">("checking");
    const [other, setOther] = useState<{ id: string; name: string; photo: string | null }>({ id: "", name: "", photo: null });
    const [iAmHost, setIAmHost] = useState(false);
    const [plan, setPlan] = useState<Plan | null>(null);
    const [messages, setMessages] = useState<Message[]>([]);
    const [text, setText] = useState("");
    const [sending, setSending] = useState(false);
    const [block, setBlock] = useState({ blocked: false, iBlockedThem: false, theyBlockedMe: false });
    const [menu, setMenu] = useState(false);
    const [reporting, setReporting] = useState(false);
    const [spotOpen, setSpotOpen] = useState(false);
    const [metOpen, setMetOpen] = useState(false);
    const [reviewed, setReviewed] = useState(true);
    const [notice, setNotice] = useState<string | null>(null);
    const [confirmBlock, setConfirmBlock] = useState(false);
    const bottom = useRef<HTMLDivElement>(null);

    // Only the two people in an accepted request can open the chat.
    useEffect(() => {
        (async () => {
            try {
                const snap = await getDoc(doc(db, "requests", chatId));
                const req = snap.exists() ? snap.data() : null;
                if (!req || (req.senderUserId !== me && req.receiverUserId !== me)) { setAccess("denied"); return; }
                const host = req.receiverUserId === me;
                setIAmHost(host);
                const otherId = host ? req.senderUserId : req.receiverUserId;
                const otherName = firstName(host ? req.senderUserName : req.receiverUserName);
                setOther({ id: otherId, name: otherName, photo: host ? req.senderPhoto ?? null : null });
                setAccess(req.status === "accepted" ? "ok" : "pending");
                getUserProfile(otherId).then((p) => p && setOther((o) => ({ ...o, name: firstName(p.displayName) || o.name, photo: p.photoURL ?? o.photo }))).catch(() => {});
                getPlan(postId).then(setPlan).catch(() => {});
                isBlockedEitherWay(me, otherId).then(setBlock).catch(() => {});
                getDoc(doc(db, "interactions", `${postId}_${me}`)).then((s) => setReviewed(s.exists())).catch(() => {});
            } catch {
                setAccess("denied");
            }
        })();
    }, [chatId, me, postId]);

    useEffect(() => {
        if (access !== "ok") return;
        return onSnapshot(query(collection(db, "chats", chatId, "messages"), orderBy("createdAt", "asc")), (snap) => {
            setMessages(snap.docs.map((d) => ({ id: d.id, ...d.data() } as Message)));
            setTimeout(() => bottom.current?.scrollIntoView({ behavior: "smooth", block: "end" }), 50);
        }, () => setNotice("Couldn't load messages. Check your connection and reopen the chat."));
    }, [access, chatId]);

    const send = async (body: { text: string; kind?: Message["kind"]; mapUrl?: string }) => {
        if (block.blocked || access !== "ok") return false;
        try {
            await addDoc(collection(db, "chats", chatId, "messages"), {
                chatId,
                senderId: me,
                senderName: sway.name,
                text: body.text,
                kind: body.kind ?? "text",
                ...(body.mapUrl ? { mapUrl: body.mapUrl } : {}),
                createdAt: serverTimestamp(),
            });
            if (other.id) buildMessageNotif(other.id, me, sway.name, body.kind === "checkin" ? "is at the meeting spot" : body.text, chatId).catch(() => {});
            return true;
        } catch (e) {
            console.error(e);
            setNotice("Message not sent. Try again.");
            return false;
        }
    };

    const sendText = async (e?: React.FormEvent) => {
        e?.preventDefault();
        const t = text.trim();
        if (!t || sending) return;
        setSending(true);
        setText("");
        const ok = await send({ text: t.slice(0, 1000) });
        if (!ok) setText(t);
        setSending(false);
    };

    if (access === "checking") return <div className="flex h-dvh items-center justify-center"><Spinner className="text-action" /></div>;

    if (access !== "ok") {
        return (
            <div className="flex min-h-dvh flex-col items-center justify-center px-6 text-center">
                <span className="flex h-14 w-14 items-center justify-center rounded-full bg-sheet"><Icon name={access === "pending" ? "clock" : "lock"} size={26} /></span>
                <h1 className="mt-4 text-[22px] font-bold">{access === "pending" ? "Waiting for a yes" : "This chat isn't available"}</h1>
                <p className="mt-2 max-w-xs text-[15px] leading-[1.45] text-ink-2">
                    {access === "pending" ? "The chat opens as soon as the host accepts you." : "Chats are private to the two people in a plan."}
                </p>
                <Link href="/app" className={`${btn.primary} mt-5`}>Back to the board</Link>
            </div>
        );
    }

    const spots = messages.filter((m) => m.kind === "spot");
    const spot = spots[spots.length - 1];
    const now = Date.now();
    const ended = plan ? !isOpen(plan, now) : false;
    const nearStart = plan ? now >= startMillis(plan) - 30 * 60_000 && !ended : false;
    const checkedIn = messages.some((m) => m.kind === "checkin" && m.senderId === me);
    const name = other.name || "them";

    return (
        <div className="flex h-dvh flex-col lg:h-dvh">
            <header className="shrink-0 border-b border-line bg-sheet">
                <div className="mx-auto flex max-w-3xl items-center gap-2 px-2 py-2">
                    <button type="button" onClick={() => router.push("/chats")} aria-label="Back to chats" className={btn.icon}><Icon name="chevronLeft" size={24} strokeWidth={2} /></button>
                    <Link href={`/profile/${other.id}`} className="flex min-w-0 flex-1 items-center gap-2.5 text-ink no-underline">
                        <Avatar name={name} photo={other.photo} seed={other.id} size={40} />
                        <span className="min-w-0">
                            <span className="block text-[16px] font-bold">{name}</span>
                            <span className="block truncate text-[13px] text-ink-2">{plan ? `${plan.text.slice(0, 40)}${plan.text.length > 40 ? "…" : ""}, ${clock(startMillis(plan))}` : " "}</span>
                        </span>
                    </Link>
                    <div className="relative">
                        <button type="button" aria-label="More options" aria-expanded={menu} onClick={() => setMenu((v) => !v)} className={btn.icon}><MoreIcon /></button>
                        {menu && (
                            <div role="menu" className="absolute right-0 top-12 z-20 min-w-[200px] overflow-hidden rounded-lg bg-sheet py-1 shadow-[0_10px_30px_rgb(20_27_60/0.18)] ring-1 ring-hair">
                                <button type="button" role="menuitem" onClick={() => { setMenu(false); setMetOpen(true); }} className="flex min-h-[44px] w-full items-center gap-2.5 px-4 text-left text-[15px] hover:bg-ground"><Icon name="check" size={18} />How did it go?</button>
                                {plan && <Link role="menuitem" href={`/p/${plan.id}`} className="flex min-h-[44px] items-center gap-2.5 px-4 text-[15px] text-ink no-underline hover:bg-ground"><Icon name="calendar" size={18} />See the plan</Link>}
                                <button type="button" role="menuitem" onClick={() => { setMenu(false); setReporting(true); }} className="flex min-h-[44px] w-full items-center gap-2.5 px-4 text-left text-[15px] hover:bg-ground"><Icon name="flag" size={18} />Report {name}</button>
                                <button type="button" role="menuitem" onClick={async () => {
                                    setMenu(false);
                                    if (!block.iBlockedThem) { setConfirmBlock(true); return; }
                                    try {
                                        await unblockUser(me, other.id);
                                        setBlock({ blocked: false, iBlockedThem: false, theyBlockedMe: false });
                                    } catch {
                                        setNotice("Couldn't unblock. Try again.");
                                    }
                                }} className="flex min-h-[44px] w-full items-center gap-2.5 px-4 text-left text-[15px] text-danger hover:bg-ground"><Icon name="block" size={18} />{block.iBlockedThem ? "Unblock" : "Block"} {name}</button>
                            </div>
                        )}
                    </div>
                </div>

                <div className="mx-auto flex max-w-3xl items-center gap-3 border-t border-hair px-4 py-2.5">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-action-soft text-action"><Icon name="pin" size={21} /></span>
                    {spot ? (
                        <>
                            <span className="min-w-0 flex-1">
                                <span className="block text-[13px] text-ink-2">Meeting spot, from {spot.senderId === me ? "you" : name}</span>
                                <span className="block truncate text-[15px] font-bold">{spot.text}</span>
                            </span>
                            {spot.mapUrl?.startsWith(MAP_PREFIX) && <a href={spot.mapUrl} target="_blank" rel="noopener noreferrer" className={`${btn.quiet} min-h-[40px] px-3 text-[14px]`}>Directions</a>}
                            <button type="button" onClick={() => setSpotOpen(true)} className={`${btn.text} min-h-[40px] text-[14px]`}>Change</button>
                        </>
                    ) : (
                        <>
                            <span className="min-w-0 flex-1 text-[14px] leading-[1.35] text-ink-2">
                                {iAmHost ? "Tell them exactly where to meet." : `${name} will share the exact spot here.`}
                            </span>
                            <button type="button" onClick={() => setSpotOpen(true)} className={`${btn.quiet} min-h-[40px] px-3 text-[14px]`}>{iAmHost ? "Share spot" : "Suggest spot"}</button>
                        </>
                    )}
                </div>
            </header>

            {notice && <p role="alert" className="shrink-0 bg-danger-soft px-4 py-2 text-center text-[14px] text-danger">{notice}</p>}

            {ended && !reviewed && (
                <button type="button" onClick={() => setMetOpen(true)} className="mx-auto mt-3 flex w-[calc(100%-2rem)] max-w-3xl items-center gap-3 rounded-lg bg-ink px-4 py-3 text-left text-white">
                    <span className="flex-1 text-[15px] font-bold">How did it go with {name}?</span>
                    <span className="text-[14px] font-semibold text-white/80">Tell us</span>
                </button>
            )}

            <div role="log" aria-label="Messages" className="flex-1 overflow-y-auto overscroll-contain">
                <div className="mx-auto flex min-h-full max-w-3xl flex-col justify-end gap-2 px-4 py-4">
                    <p className="mb-1 text-center text-[13px] text-ink-2">
                        {iAmHost ? `You said yes to ${name}.` : `${name} said yes. You're going.`}{plan ? ` ${timeRange(plan)}.` : ""}
                    </p>
                    {messages.map((m) => {
                        const mine = m.senderId === me;
                        const at = m.createdAt ? clock(m.createdAt.toMillis()) : "";
                        if (m.kind === "checkin") {
                            return <p key={m.id} className="my-1 text-center text-[13px] font-semibold text-live">{mine ? "You" : firstName(m.senderName)} checked in at the spot{at ? ` at ${at}` : ""}</p>;
                        }
                        if (m.kind === "spot") {
                            return <p key={m.id} className="my-1 text-center text-[13px] text-ink-2">{mine ? "You" : firstName(m.senderName)} shared the spot: <span className="font-semibold text-ink">{m.text}</span></p>;
                        }
                        return (
                            <div key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                                <div className={`max-w-[78%] px-3.5 py-2.5 text-[15px] leading-[1.4] break-words ${
                                    mine ? "rounded-[16px_16px_4px_16px] bg-action text-white" : "rounded-[16px_16px_16px_4px] bg-sheet text-ink"
                                }`}>
                                    {m.text}
                                    <span className={`ml-2 inline-block translate-y-0.5 text-[11px] ${mine ? "text-white/75" : "text-ink-2"}`}>{at}</span>
                                </div>
                            </div>
                        );
                    })}
                    {messages.length === 0 && <p className="py-6 text-center text-[15px] text-ink-2">Say hi to {name}.</p>}
                    <div ref={bottom} />
                </div>
            </div>

            <div className="shrink-0 border-t border-line bg-sheet pb-[env(safe-area-inset-bottom)]">
                <div className="mx-auto max-w-3xl px-3 pt-2.5">
                    {nearStart && !checkedIn && !block.blocked && (
                        <button type="button" onClick={() => send({ text: "I'm here", kind: "checkin" })}
                                className={`${btn.secondary} mb-2 w-full min-h-[46px]`}><Icon name="pinCheck" size={20} />I&apos;m here</button>
                    )}
                    {block.theyBlockedMe ? (
                        <p className="py-4 text-center text-[14px] text-ink-2">You can&apos;t message {name} anymore.</p>
                    ) : block.iBlockedThem ? (
                        <p className="py-4 text-center text-[14px] text-ink-2">You blocked {name}. Unblock them from the menu to send messages.</p>
                    ) : (
                        <form onSubmit={sendText} className="flex items-end gap-2 pb-3">
                            <label htmlFor="chat-input" className="sr-only">Message {name}</label>
                            <textarea id="chat-input" value={text} rows={1} maxLength={1000}
                                      onChange={(e) => setText(e.target.value)}
                                      onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendText(); } }}
                                      placeholder={`Message ${name}`}
                                      className="max-h-32 min-h-[46px] flex-1 resize-none rounded-[23px] border border-perf bg-sheet px-4 py-3 text-[15px] leading-[1.35] outline-none focus:border-ink" />
                            <button type="submit" aria-label="Send" disabled={sending || !text.trim()}
                                    className="flex h-[46px] w-[46px] shrink-0 items-center justify-center rounded-full bg-action text-white disabled:opacity-40">
                                {sending ? <Spinner /> : <Icon name="send" size={20} strokeWidth={2.2} />}
                            </button>
                        </form>
                    )}
                </div>
            </div>

            <SpotSheet open={spotOpen} onClose={() => setSpotOpen(false)} onShare={async (t, mapUrl) => { await send({ text: t, kind: "spot", mapUrl }); }} />
            <MetSheet open={metOpen} onClose={() => setMetOpen(false)} name={name}
                      onSave={async (met, positive, review, noShow) => {
                          await saveInteraction(me, other.id, postId, met, positive, review, sway.name, noShow);
                          setReviewed(true);
                          sway.toast({ title: "Thanks for telling us", body: met ? `It shows on ${name}'s track record.` : undefined });
                      }} />
            <ConfirmSheet open={confirmBlock} title={`Block ${name}?`} danger confirmLabel="Block"
                          body="Neither of you can send messages here anymore, and you won't see each other's plans. They aren't told."
                          onClose={() => setConfirmBlock(false)}
                          onConfirm={async () => { await blockUser(me, other.id, name); setBlock({ blocked: true, iBlockedThem: true, theyBlockedMe: false }); }} />
            <ReportSheet open={reporting} name={name} onClose={() => setReporting(false)}
                         onSubmit={async (reason) => { await reportUser(me, other.id, name, postId, reason); sway.toast({ title: "Report sent", body: "Thank you. We'll take a look." }); }} />
        </div>
    );
}

// ── Share the meeting spot ─────────────────────────────────

function SpotSheet({ open, onClose, onShare }: { open: boolean; onClose: () => void; onShare: (text: string, mapUrl?: string) => Promise<void> }) {
    const [text, setText] = useState("");
    const [pin, setPin] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const submit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!text.trim()) return;
        setBusy(true);
        setError(null);
        let mapUrl: string | undefined;
        if (pin) {
            try {
                const pos = await new Promise<GeolocationPosition>((res, rej) => navigator.geolocation.getCurrentPosition(res, rej, { timeout: 9000, enableHighAccuracy: true }));
                mapUrl = `${MAP_PREFIX}search/?api=1&query=${pos.coords.latitude.toFixed(5)},${pos.coords.longitude.toFixed(5)}`;
            } catch {
                setError("Couldn't get your location. Share the spot as text, or turn location on.");
                setBusy(false);
                return;
            }
        }
        await onShare(text.trim().slice(0, 120), mapUrl);
        setBusy(false);
        setText("");
        setPin(false);
        onClose();
    };

    return (
        <Sheet open={open} onClose={onClose} label="Share the meeting spot">
            <form onSubmit={submit} className="px-5 pb-6 pt-3 md:px-6 md:pt-6">
                <h2 className="text-[20px] font-bold">Where exactly?</h2>
                <p className="mt-1.5 text-[15px] leading-[1.45] text-ink-2">Only the two of you see this. Pick somewhere public and easy to find.</p>
                <label htmlFor="spot-text" className="sr-only">Meeting spot</label>
                <input id="spot-text" value={text} onChange={(e) => setText(e.target.value)} maxLength={120} data-autofocus
                       placeholder="Gym entrance, house 3"
                       className="mt-4 min-h-[48px] w-full rounded-lg border border-perf px-4 text-[16px] outline-none focus:border-ink" />
                <label className="mt-3 flex min-h-[44px] cursor-pointer items-start gap-3 text-[15px] leading-[1.4]">
                    <input type="checkbox" checked={pin} onChange={(e) => setPin(e.target.checked)} className="mt-0.5 h-5 w-5 accent-action" />
                    <span>Add a map pin of where I am now<span className="block text-[13px] text-ink-2">Only if you&apos;re already at the spot.</span></span>
                </label>
                {error && <p role="alert" className="mt-2 text-[14px] text-danger">{error}</p>}
                <button type="submit" disabled={!text.trim() || busy} className={`${btn.primary} mt-4 w-full`}>{busy && <Spinner />}Share spot</button>
            </form>
        </Sheet>
    );
}

// ── After meeting ──────────────────────────────────────────

function MetSheet({ open, onClose, name, onSave }: {
    open: boolean; onClose: () => void; name: string;
    onSave: (met: boolean, positive: boolean, review: string | undefined, noShow: boolean) => Promise<void>;
}) {
    const [met, setMet] = useState<0 | 1 | 2 | null>(null);
    const [again, setAgain] = useState<boolean | null>(null);
    const [note, setNote] = useState("");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const option = (on: boolean) => `flex min-h-[50px] w-full items-center rounded-lg border-[1.5px] px-4 text-left text-[16px] font-semibold transition-colors ${on ? "border-ink bg-ink text-white" : "border-perf bg-sheet hover:border-ink"}`;
    const canSave = met !== null && (met !== 0 || again !== null);

    const save = async () => {
        if (!canSave) return;
        setBusy(true);
        setError(null);
        try {
            if (met === 0) await onSave(true, !!again, note.trim() || undefined, false);
            else await onSave(false, false, undefined, met === 1);
            onClose();
        } catch {
            setError("Couldn't save. Try again.");
        } finally {
            setBusy(false);
        }
    };

    return (
        <Sheet open={open} onClose={onClose} label={`How did it go with ${name}?`}>
            <div className="px-5 pb-6 pt-3 md:px-6 md:pt-6">
                <div className="flex items-start">
                    <h2 id="q-met" className="flyer flex-1 text-[32px] leading-none">Did you two meet?</h2>
                    <button type="button" onClick={onClose} className={`${btn.text} -mt-2 text-ink-2`}>Later</button>
                </div>
                <div role="group" aria-labelledby="q-met" className="mt-4 flex flex-col gap-2">
                    <button type="button" aria-pressed={met === 0} onClick={() => setMet(0)} className={option(met === 0)}>Yes, we met</button>
                    <button type="button" aria-pressed={met === 1} onClick={() => setMet(1)} className={option(met === 1)}>{name} didn&apos;t show up</button>
                    <button type="button" aria-pressed={met === 2} onClick={() => setMet(2)} className={option(met === 2)}>I didn&apos;t go</button>
                </div>

                {met === 0 && (
                    <>
                        <h3 id="q-again" className="mt-5 text-[17px] font-bold">Would you meet {name} again?</h3>
                        <div role="group" aria-labelledby="q-again" className="mt-2.5 grid grid-cols-2 gap-2">
                            <button type="button" aria-pressed={again === true} onClick={() => setAgain(true)} className={`${option(again === true)} justify-center`}>Yes</button>
                            <button type="button" aria-pressed={again === false} onClick={() => setAgain(false)} className={`${option(again === false)} justify-center`}>Not really</button>
                        </div>
                        <label htmlFor="met-note" className="mt-5 block text-[15px] font-bold">Say something about {name} <span className="font-normal text-ink-2">(optional)</span></label>
                        <textarea id="met-note" value={note} onChange={(e) => setNote(e.target.value.slice(0, 200))} rows={3}
                                  placeholder="Easy to talk to, brought an extra racket"
                                  className="mt-2 w-full resize-none rounded-lg border border-perf px-4 py-3 text-[15px] leading-[1.4] outline-none focus:border-ink" />
                        <p className="mt-1 text-[13px] text-ink-2">Shown on their profile with your first name.</p>
                    </>
                )}
                {met === 1 && <p className="mt-4 rounded-lg bg-ground p-4 text-[15px] leading-[1.45]">Thanks for telling us. A no-show counts on {name}&apos;s record, not yours. If it keeps happening, we step in.</p>}
                {met === 2 && <p className="mt-4 rounded-lg bg-ground p-4 text-[15px] leading-[1.45]">No problem. Next time, take back your request on the plan so the spot opens for someone else.</p>}

                {error && <p role="alert" className="mt-3 text-[14px] text-danger">{error}</p>}
                <button type="button" onClick={save} disabled={!canSave || busy} className={`${btn.primary} mt-5 w-full`}>{busy && <Spinner />}Done</button>
            </div>
        </Sheet>
    );
}
