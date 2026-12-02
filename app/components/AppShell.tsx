"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { onAuthStateChanged, signOut, User } from "firebase/auth";
import { collection, deleteField, doc, getDoc, onSnapshot, query, serverTimestamp, setDoc, where } from "firebase/firestore";
import { auth, db } from "@/lib/firebase";
import { UserProfile } from "@/lib/profile";
import { FreeStatus, firstName, subscribeFree } from "@/lib/plans";
import Composer, { ComposerPrefill } from "./Composer";
import FreeSheet from "./FreeSheet";
import InstallGuide, { useFirstRunInstallPrompt } from "./InstallGuide";
import Onboarding from "./Onboarding";
import SignInPanel from "./SignInPanel";
import { Avatar, Icon, IconName, Logo, Spinner, Wordmark, btn } from "./ui";

// ── Context ────────────────────────────────────────────────

type Coords = { lat: number; lng: number };
type LocationState = "idle" | "asking" | "ok" | "denied" | "unsupported";

export interface Toast {
    title: string;
    body?: string;
    href?: string;
    action?: { label: string; run: () => void };
}

interface Sway {
    user: User;
    profile: UserProfile;
    name: string;                 // first name
    photo: string | null;
    home: string | null;
    coords: Coords | null;
    locationState: LocationState;
    locate: () => Promise<Coords | null>;
    free: FreeStatus[];
    myFree: FreeStatus | null;
    pendingCount: number;
    unread: number;
    openComposer: (prefill?: ComposerPrefill) => void;
    openFree: () => void;
    openInstall: () => void;
    toast: (t: Toast) => void;
}

const SwayContext = createContext<Sway | null>(null);

export function useSway(): Sway {
    const ctx = useContext(SwayContext);
    if (!ctx) throw new Error("useSway must be used inside <AppShell>");
    return ctx;
}

// ── Shell ──────────────────────────────────────────────────

export type NavKey = "board" | "plans" | "chats" | "notifications" | "you" | "none";

export default function AppShell({
    active, children, hideMobileNav = false, signInNext,
}: { active: NavKey; children: React.ReactNode; hideMobileNav?: boolean; signInNext?: string }) {
    const router = useRouter();
    const pathname = usePathname();
    const [phase, setPhase] = useState<"loading" | "signedOut" | "ready">("loading");
    const [user, setUser] = useState<User | null>(null);
    const [profile, setProfile] = useState<UserProfile | null>(null);
    const [profileLoaded, setProfileLoaded] = useState(false);

    const [coords, setCoords] = useState<Coords | null>(null);
    const [locationState, setLocationState] = useState<LocationState>("idle");
    const coordsAt = useRef(0);

    const [free, setFreeList] = useState<FreeStatus[]>([]);
    const [pendingCount, setPendingCount] = useState(0);
    const [unread, setUnread] = useState(0);

    const [composerOpen, setComposerOpen] = useState(false);
    const [prefill, setPrefill] = useState<ComposerPrefill | null>(null);
    const [freeOpen, setFreeOpen] = useState(false);
    const [installOpen, setInstallOpen] = useState(false);
    const [toastMsg, setToastMsg] = useState<Toast | null>(null);
    const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

    const showToast = useCallback((t: Toast) => {
        setToastMsg(t);
        if (toastTimer.current) clearTimeout(toastTimer.current);
        toastTimer.current = setTimeout(() => setToastMsg(null), t.action ? 7000 : 5000);
    }, []);

    // Auth + profile
    useEffect(() => {
        let unsubProfile: (() => void) | null = null;
        const unsub = onAuthStateChanged(auth, async (u) => {
            unsubProfile?.();
            unsubProfile = null;
            setUser(u);
            if (!u) {
                setProfile(null);
                setProfileLoaded(false);
                setPhase("signedOut");
                return;
            }
            const ref = doc(db, "users", u.uid);
            try {
                const snap = await getDoc(ref);
                if (!snap.exists()) {
                    await setDoc(ref, {
                        uid: u.uid,
                        displayName: firstName(u.displayName ?? ""),
                        photoURL: u.photoURL ?? null,
                        age: null,
                        gender: null,
                        languages: [],
                        interests: [],
                        bio: "",
                        createdAt: serverTimestamp(),
                        updatedAt: serverTimestamp(),
                    });
                } else {
                    const data = snap.data();
                    // Keep the Google photo fresh and remove emails older accounts stored.
                    const photoChanged = !!u.photoURL && data.photoURL !== u.photoURL;
                    if (data.banned !== true && (photoChanged || "email" in data)) {
                        await setDoc(ref, {
                            ...(photoChanged ? { photoURL: u.photoURL } : {}),
                            email: deleteField(),
                            updatedAt: serverTimestamp(),
                        }, { merge: true }).catch(() => {});
                    }
                }
            } catch (e) {
                console.warn("User doc error:", e);
            }
            unsubProfile = onSnapshot(ref, (s) => {
                setProfile(s.exists() ? ({ uid: u.uid, ...s.data() } as UserProfile) : null);
                setProfileLoaded(true);
                setPhase("ready");
            }, () => { setProfileLoaded(true); setPhase("ready"); });
        });
        return () => { unsub(); unsubProfile?.(); };
    }, []);

    const uid = user?.uid;

    // Live data every screen needs
    useEffect(() => {
        if (!uid || phase !== "ready") return;
        const unsubFree = subscribeFree(setFreeList);
        const unsubPending = onSnapshot(
            query(collection(db, "requests"), where("receiverUserId", "==", uid), where("status", "==", "pending")),
            (s) => setPendingCount(s.size),
            () => {},
        );
        let first = true;
        const unsubNotif = onSnapshot(
            query(collection(db, "notifications"), where("toUserId", "==", uid)),
            (s) => {
                setUnread(s.docs.filter((d) => !d.data().read).length);
                if (first) { first = false; return; }
                for (const change of s.docChanges()) {
                    if (change.type !== "added") continue;
                    const n = change.doc.data() as { type?: string; title?: string; body?: string; read?: boolean; data?: { chatId?: string }; createdAt?: { seconds: number } };
                    if (n.read || !n.createdAt || Date.now() / 1000 - n.createdAt.seconds > 60) continue;
                    const href = n.type === "join_request" ? "/plans" : n.data?.chatId ? `/chat/${n.data.chatId}` : "/notifications";
                    showToast({ title: n.title ?? "SwayNow", body: n.body, href });
                }
            },
            () => {},
        );
        return () => { unsubFree(); unsubPending(); unsubNotif(); };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [uid, phase]);

    const locate = useCallback(async (): Promise<Coords | null> => {
        if (coords && Date.now() - coordsAt.current < 5 * 60_000) return coords;
        if (typeof navigator === "undefined" || !navigator.geolocation) {
            setLocationState("unsupported");
            return null;
        }
        setLocationState("asking");
        try {
            const pos = await new Promise<GeolocationPosition>((res, rej) =>
                navigator.geolocation.getCurrentPosition(res, rej, { timeout: 9000, maximumAge: 60_000 }));
            const c = { lat: pos.coords.latitude, lng: pos.coords.longitude };
            coordsAt.current = Date.now();
            setCoords(c);
            setLocationState("ok");
            return c;
        } catch {
            setLocationState("denied");
            return null;
        }
    }, [coords]);

    const ready = phase === "ready" && user && profileLoaded;
    const needsProfile = !!ready && (!profile || !profile.bio?.trim() || !(profile.interests?.length));
    const [installPrompt, dismissInstallPrompt] = useFirstRunInstallPrompt(!!ready && !needsProfile && !profile?.banned);

    // ── Gates ──────────────────────────────────────────────
    if (phase === "loading" || (phase === "ready" && !profileLoaded)) {
        return (
            <main className="flex min-h-dvh items-center justify-center bg-ground">
                <div className="flex flex-col items-center gap-4">
                    <Logo size={48} title="SwayNow" />
                    <Spinner className="text-action" />
                </div>
            </main>
        );
    }

    if (phase === "signedOut" || !user) return <SignedOut next={signInNext} />;

    if (profile?.banned) {
        return (
            <main className="flex min-h-dvh items-center justify-center bg-ground px-6">
                <div className="max-w-sm rounded-md bg-sheet p-6 text-center">
                    <h1 className="text-[22px] font-bold">Your account is suspended</h1>
                    <p className="mt-2 text-[15px] leading-[1.45] text-ink-2">
                        Your access to SwayNow was removed for breaking the community rules.
                        {profile.bannedReason ? ` Reason: ${profile.bannedReason}.` : ""}
                    </p>
                    <button type="button" onClick={() => signOut(auth)} className={`${btn.secondary} mt-5`}>Sign out</button>
                </div>
            </main>
        );
    }

    if (needsProfile) return <Onboarding user={user} profile={profile} onDone={() => { /* the profile listener picks it up */ }} />;

    const me = profile!;
    const name = firstName(me.displayName || user.displayName);
    const photo = me.photoURL ?? user.photoURL ?? null;
    const myFree = free.find((f) => f.uid === user.uid && f.until.toMillis() > Date.now()) ?? null;

    const value: Sway = {
        user, profile: me, name, photo, home: me.home ?? null,
        coords, locationState, locate,
        free, myFree, pendingCount, unread,
        openComposer: (p) => { setPrefill(p ?? null); setComposerOpen(true); },
        openFree: () => setFreeOpen(true),
        openInstall: () => setInstallOpen(true),
        toast: showToast,
    };

    const current: NavKey = active === "none" && pathname === `/profile/${user.uid}` ? "you" : active;

    const nav: { key: NavKey; label: string; href: string; icon: IconName; badge?: number }[] = [
        { key: "board", label: "Board", href: "/app", icon: "board" },
        { key: "plans", label: "My plans", href: "/plans", icon: "calendar", badge: pendingCount },
        { key: "chats", label: "Chats", href: "/chats", icon: "chat" },
        { key: "notifications", label: "Notifications", href: "/notifications", icon: "bell", badge: unread },
        { key: "you", label: "You", href: `/profile/${user.uid}`, icon: "user" },
    ];

    return (
        <SwayContext.Provider value={value}>
            <div className="min-h-dvh bg-ground lg:pl-64">
                {/* Laptop sidebar */}
                <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-line bg-sheet lg:flex">
                    <Link href="/app" className="flex items-center gap-2.5 px-6 pb-6 pt-7">
                        <Logo size={34} />
                        <Wordmark />
                    </Link>
                    <nav aria-label="Main" className="flex flex-col gap-0.5 px-3">
                        {nav.map((n) => (
                            <Link key={n.key} href={n.href} aria-current={current === n.key ? "page" : undefined}
                                  className={`flex min-h-[44px] items-center gap-3 rounded-lg px-3 text-[15px] transition-colors ${
                                      current === n.key ? "bg-ground font-bold text-ink" : "font-medium text-ink-2 hover:bg-ground hover:text-ink"
                                  }`}>
                                <Icon name={n.icon} />
                                {n.label}
                                {!!n.badge && <span className="ml-auto rounded-full bg-action px-2 py-0.5 text-[12px] font-bold text-white">{n.badge > 9 ? "9+" : n.badge}</span>}
                            </Link>
                        ))}
                    </nav>
                    <div className="mt-6 flex flex-col gap-2 px-6">
                        <button type="button" onClick={() => value.openComposer()} className={btn.primary}>
                            <Icon name="plus" size={20} strokeWidth={2.4} />Post a plan
                        </button>
                        <button type="button" onClick={() => setFreeOpen(true)} className={btn.quiet}>
                            {myFree ? "You're free" : "I'm free"}
                        </button>
                    </div>
                    <div className="mt-auto flex items-center gap-3 border-t border-hair px-6 py-4">
                        <Avatar name={name} photo={photo} size={32} seed={user.uid} />
                        <span className="min-w-0 flex-1 truncate text-[14px] font-semibold">{name}</span>
                        <button type="button" onClick={() => setInstallOpen(true)} className="text-[13px] font-semibold text-ink-2 hover:text-ink">Phone app</button>
                    </div>
                </aside>

                <div className={hideMobileNav ? "" : "pb-[calc(84px+env(safe-area-inset-bottom))] lg:pb-0"}>
                    {children}
                </div>

                {/* Phone bottom bar */}
                {!hideMobileNav && (
                    <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-line bg-sheet pb-[env(safe-area-inset-bottom)] lg:hidden">
                        {[nav[0], nav[1]].map((n) => <BottomItem key={n.key} item={n} active={current === n.key} />)}
                        <button type="button" onClick={() => value.openComposer()} className="flex min-h-[64px] flex-col items-center justify-center gap-1 text-[12px] font-bold text-ink">
                            <span className="flex h-8 w-11 items-center justify-center rounded-lg bg-action text-white"><Icon name="plus" size={22} strokeWidth={2.4} /></span>
                            Post
                        </button>
                        {[nav[2], nav[4]].map((n) => <BottomItem key={n.key} item={n} active={current === n.key} />)}
                    </nav>
                )}

                {toastMsg && (
                    <div role="status" className="animate-sheet fixed inset-x-3 bottom-[calc(92px+env(safe-area-inset-bottom))] z-40 mx-auto max-w-md lg:bottom-6 lg:left-auto lg:right-6 lg:mx-0">
                        <div className="flex items-start gap-3 rounded-lg bg-ink px-4 py-3 text-white shadow-[0_10px_30px_rgb(20_27_60/0.3)]">
                            <button type="button" className="min-w-0 flex-1 text-left" onClick={() => { if (toastMsg.href) router.push(toastMsg.href); setToastMsg(null); }}>
                                <span className="block text-[15px] font-bold">{toastMsg.title}</span>
                                {toastMsg.body && <span className="mt-0.5 block text-[14px] leading-[1.4] text-white/80">{toastMsg.body}</span>}
                            </button>
                            {toastMsg.action && (
                                <button type="button" onClick={() => { toastMsg.action!.run(); setToastMsg(null); }}
                                        className="min-h-[36px] shrink-0 rounded-md bg-white px-3 text-[14px] font-bold text-ink">
                                    {toastMsg.action.label}
                                </button>
                            )}
                            <button type="button" aria-label="Dismiss" onClick={() => setToastMsg(null)} className="-mr-1 shrink-0 text-white/70 hover:text-white">
                                <Icon name="x" size={20} />
                            </button>
                        </div>
                    </div>
                )}

                <Composer
                    open={composerOpen}
                    onClose={() => setComposerOpen(false)}
                    prefill={prefill}
                    user={{ uid: user.uid, name, photo }}
                    home={me.home ?? null}
                    getCoords={locate}
                    onPosted={(id, text) => {
                        setComposerOpen(false);
                        showToast({
                            title: "Plan posted",
                            body: "Share it to your building's group chat to fill the spots faster.",
                            action: {
                                label: "Share",
                                run: async () => {
                                    const { sharePlan } = await import("@/lib/plans");
                                    const r = await sharePlan({ id, text, userName: name });
                                    if (r === "copied") showToast({ title: "Link copied", body: "Paste it into WhatsApp or your story." });
                                },
                            },
                        });
                        if (current !== "board") router.push("/app");
                    }}
                />
                <FreeSheet
                    open={freeOpen}
                    onClose={() => setFreeOpen(false)}
                    current={myFree}
                    user={{ uid: user.uid, name, photo }}
                    home={me.home ?? null}
                    getCoords={locate}
                    onSaved={(m) => showToast({ title: m })}
                />
                <InstallGuide open={installOpen || installPrompt} onClose={() => { setInstallOpen(false); dismissInstallPrompt(); }} />
            </div>
        </SwayContext.Provider>
    );
}

function BottomItem({ item, active }: { item: { label: string; href: string; icon: IconName; badge?: number }; active: boolean }) {
    return (
        <Link href={item.href} aria-current={active ? "page" : undefined}
              className={`relative flex min-h-[64px] flex-col items-center justify-center gap-1 text-[12px] ${active ? "font-bold text-ink" : "font-medium text-ink-2"}`}>
            <Icon name={item.icon} size={24} />
            {item.label}
            {!!item.badge && (
                <span className="absolute left-1/2 top-2 ml-2 min-w-[18px] rounded-full border-2 border-sheet bg-action px-1 text-center text-[11px] font-bold leading-[14px] text-white">
                    {item.badge > 9 ? "9+" : item.badge}
                </span>
            )}
        </Link>
    );
}

// ── Header used by inner pages ─────────────────────────────

export function PageHeader({ title, back, right }: { title: string; back?: string | (() => void); right?: React.ReactNode }) {
    const router = useRouter();
    const { unread } = useSway();
    const goBack = () => {
        if (typeof back === "function") back();
        else if (typeof back === "string") router.push(back);
    };
    return (
        <header className="bg-brand text-white">
            <div className="mx-auto flex max-w-5xl items-center gap-1 px-2 pb-5 pt-2 lg:px-8 lg:pb-7 lg:pt-10">
                {back ? (
                    <button type="button" onClick={goBack} aria-label="Back" className="inline-flex h-11 w-11 items-center justify-center rounded-full text-white hover:bg-white/15">
                        <Icon name="chevronLeft" size={24} strokeWidth={2} />
                    </button>
                ) : (
                    <Link href="/app" aria-label="SwayNow board" className="flex h-11 w-11 items-center justify-center lg:hidden"><Logo size={30} outlined /></Link>
                )}
                <h1 className="flyer min-w-0 flex-1 truncate px-1 text-[30px] leading-tight text-white lg:text-[52px] lg:leading-none">{title}</h1>
                {right}
                <BellLink unread={unread} light />
            </div>
        </header>
    );
}

export function BellLink({ unread, light = false }: { unread: number; light?: boolean }) {
    return (
        <Link href="/notifications" aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"}
              className={`relative inline-flex h-11 w-11 items-center justify-center rounded-full transition-colors lg:hidden ${light ? "text-white hover:bg-white/15" : "text-ink hover:bg-ink/[0.06]"}`}>
            <Icon name="bell" size={24} />
            {unread > 0 && <span aria-hidden="true" className={`absolute right-[10px] top-[9px] h-2.5 w-2.5 rounded-full border-2 ${light ? "border-brand bg-white" : "border-ground bg-action"}`} />}
        </Link>
    );
}

// ── Signed out ─────────────────────────────────────────────

function SignedOut({ next }: { next?: string }) {
    return (
        <main className="min-h-dvh bg-ground lg:grid lg:grid-cols-2">
            <section className="relative hidden overflow-hidden bg-brand px-14 py-12 text-white lg:flex lg:flex-col">
                <Link href="/" className="flex items-center gap-2.5"><Logo size={36} outlined /><Wordmark className="text-white" /></Link>
                <div className="my-auto max-w-md">
                    <SampleNote />
                    <p className="flyer mt-12 text-[56px] leading-[0.98]">Your friends are busy. Someone nearby isn&apos;t.</p>
                </div>
            </section>
            <section className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-6 pb-8 pt-7 lg:justify-center lg:py-12">
                <Link href="/" className="flex items-center gap-2.5 lg:hidden"><Logo size={38} /><Wordmark /></Link>
                <div className="mt-8 lg:hidden"><SampleNote /></div>
                <h1 className="flyer mt-9 text-[40px] leading-none lg:mt-0">
                    <span className="lg:hidden">Your friends are busy. Someone nearby isn&apos;t.</span>
                    <span className="hidden lg:inline">Sign in to SwayNow</span>
                </h1>
                <p className="mt-3 text-[16px] leading-[1.45] text-ink-2">Post what you&apos;re doing in the next few hours. People close by can join you.</p>
                <div className="mt-auto pt-8 lg:mt-8">
                    <SignInPanel next={next ?? "/app"} />
                </div>
            </section>
        </main>
    );
}

/** A decorative plan note, used on sign-in screens. */
export function SampleNote() {
    return (
        <div aria-hidden="true" className="paper ml-3 w-[296px] -rotate-2 text-ink">
            <div className="rounded-t-[4px] bg-sheet p-3.5">
                <div className="flex items-center gap-2.5">
                    <Avatar name="Mina" size={32} seed="mina" />
                    <span className="text-[15px] font-bold">Mina</span>
                    <span className="ml-auto text-[13px] font-bold">in 10 min</span>
                </div>
                <p className="flyer mt-2.5 text-[24px] leading-[1.04]">Sunset walk to Tierpark, leaving from the main entrance</p>
            </div>
            <div className="flex h-[46px] gap-0.5">
                {["Tom", "Rahel"].map((n) => (
                    <div key={n} className="relative flex flex-1 items-center justify-center pt-[7px]">
                        <div className="torn absolute inset-x-0 top-0 h-[7px] bg-sheet" />
                        <Avatar name={n} size={22} seed={n} />
                    </div>
                ))}
                <div className="flex flex-[1.3] items-center justify-center rounded-b-[3px] border-t-2 border-dashed border-perf bg-action text-[15px] font-bold text-white">I&apos;m in</div>
                <div className="flex flex-1 items-center justify-center rounded-b-[3px] border-t-2 border-dashed border-perf bg-sheet text-[12px] text-ink-2">Open</div>
            </div>
        </div>
    );
}
