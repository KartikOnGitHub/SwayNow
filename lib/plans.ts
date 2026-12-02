import {
    addDoc, collection, deleteDoc, doc, increment, arrayUnion, limit, onSnapshot,
    query, serverTimestamp, setDoc, Timestamp, where, writeBatch, getDoc, orderBy,
} from "firebase/firestore";
import { db } from "./firebase";
import { buildAcceptedNotif } from "./notifications";
import type { JoinRequest } from "./requests";

// ── Categories ─────────────────────────────────────────────
// Stored in the post's `intent` field (the field name predates categories).

export type Category = "Food" | "Coffee" | "Walk" | "Sport" | "Study" | "Groceries" | "Going out" | "Other";

export const CATEGORIES: { value: Category; starter: string }[] = [
    { value: "Coffee",    starter: "Coffee nearby in 20 min, anyone?" },
    { value: "Food",      starter: "Getting food nearby, want to come?" },
    { value: "Walk",      starter: "Short walk to clear my head, join me" },
    { value: "Sport",     starter: "Need people for a quick game" },
    { value: "Study",     starter: "Studying for a few hours, quiet company welcome" },
    { value: "Groceries", starter: "Supermarket run, come along" },
    { value: "Going out", starter: "Heading out tonight, who's in?" },
];

// Each kind of plan is printed on its own colour of paper, like flyers on a notice board.
export const PAPER: Record<Category, { paper: string; edge: string }> = {
    Coffee:      { paper: "#F5E6D6", edge: "#D6BFA6" },
    Food:        { paper: "#FFE2C4", edge: "#E9BC8E" },
    Walk:        { paper: "#D7F1E0", edge: "#A6D6B8" },
    Sport:       { paper: "#FFDAD5", edge: "#EBAEA5" },
    Study:       { paper: "#DDE5FF", edge: "#AFBDEE" },
    Groceries:   { paper: "#FFF0AD", edge: "#E2CC72" },
    "Going out": { paper: "#ECDBFF", edge: "#C9ACEC" },
    Other:       { paper: "#FFFFFF", edge: "#C3C7D1" },
};

// Posts made before categories existed.
const LEGACY_INTENTS: Record<string, Category> = {
    Explore: "Walk", Party: "Going out", Chill: "Other", Study: "Study", Sports: "Sport",
};

export function toCategory(intent: string | undefined): Category {
    if (!intent) return "Other";
    if (CATEGORIES.some((c) => c.value === intent) || intent === "Other") return intent as Category;
    return LEGACY_INTENTS[intent] ?? "Other";
}

// ── Plan ───────────────────────────────────────────────────

export interface GoingPerson {
    uid: string;
    name: string;
    photo: string | null;
}

export interface Plan {
    id: string;
    text: string;
    category: Category;
    userId: string;
    userName: string;          // first name only on new plans
    userPhoto: string | null;
    createdAt: Timestamp | null;
    startsAt: Timestamp | null;
    expiresAt: Timestamp;
    latitude: number;
    longitude: number;
    place: string | null;
    spots: number | null;       // null = no limit
    going: GoingPerson[];
    goingCount: number;
}

export function planFromDoc(id: string, d: Record<string, unknown>): Plan {
    const going = Array.isArray(d.going) ? (d.going as GoingPerson[]) : [];
    return {
        id,
        text: String(d.text ?? ""),
        category: toCategory(d.intent as string | undefined),
        userId: String(d.userId ?? ""),
        userName: firstName(String(d.userName ?? "Someone")),
        userPhoto: (d.userPhoto as string | null) ?? null,
        createdAt: (d.createdAt as Timestamp | null) ?? null,
        startsAt: (d.startsAt as Timestamp | null) ?? null,
        expiresAt: d.expiresAt as Timestamp,
        latitude: Number(d.latitude ?? 0),
        longitude: Number(d.longitude ?? 0),
        place: (d.place as string | null) ?? null,
        spots: typeof d.spots === "number" ? d.spots : null,
        going,
        goingCount: typeof d.goingCount === "number" ? d.goingCount : going.length,
    };
}

export function firstName(name: string | null | undefined): string {
    const n = (name ?? "").trim();
    if (!n) return "Someone";
    return n.split(/\s+/)[0];
}

// ── Time ───────────────────────────────────────────────────

export function startMillis(p: Pick<Plan, "startsAt" | "createdAt">): number {
    return (p.startsAt ?? p.createdAt)?.toMillis() ?? Date.now();
}

export function isOpen(p: Pick<Plan, "expiresAt">, now = Date.now()): boolean {
    return !!p.expiresAt && p.expiresAt.toMillis() > now;
}

export function isLive(p: Pick<Plan, "startsAt" | "createdAt" | "expiresAt">, now = Date.now()): boolean {
    return startMillis(p) <= now && isOpen(p, now);
}

export function clock(ms: number): string {
    return new Date(ms).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
}

/** "in 25 min", "at 19:30" or "Now". */
export function startLabel(p: Pick<Plan, "startsAt" | "createdAt" | "expiresAt">, now = Date.now()): string {
    const s = startMillis(p);
    if (s <= now) return "Now";
    const mins = Math.ceil((s - now) / 60000);
    if (mins < 60) return `in ${mins} min`;
    return `at ${clock(s)}`;
}

export function untilLabel(p: Pick<Plan, "expiresAt">): string {
    return `until ${clock(p.expiresAt.toMillis())}`;
}

/** "Today, 19:30 to 21:00" */
export function timeRange(p: Pick<Plan, "startsAt" | "createdAt" | "expiresAt">): string {
    const s = startMillis(p);
    const e = p.expiresAt.toMillis();
    const sameDay = new Date(s).toDateString() === new Date().toDateString();
    return `${sameDay ? "Today" : "Tomorrow"}, ${clock(s)} to ${clock(e)}`;
}

export function partOfDay(now = new Date()): string {
    const h = now.getHours();
    if (h < 5) return "tonight";
    if (h < 12) return "this morning";
    if (h < 17) return "this afternoon";
    return "tonight";
}

// ── Spots ──────────────────────────────────────────────────

export function spotsLeft(p: Pick<Plan, "spots" | "goingCount">): number | null {
    if (p.spots == null) return null;
    return Math.max(0, p.spots - p.goingCount);
}

export function isFull(p: Pick<Plan, "spots" | "goingCount">): boolean {
    const left = spotsLeft(p);
    return left !== null && left <= 0;
}

// ── Create ─────────────────────────────────────────────────

export interface NewPlan {
    text: string;
    category: Category;
    startOffsetMin: number;   // 0, 30, 60, 120
    durationMin: number;      // 60, 120, 180, 240
    spots: number | null;
    place: string | null;
    latitude: number;         // already fuzzed
    longitude: number;
    userId: string;
    userName: string;
    userPhoto: string | null;
}

export async function createPlan(p: NewPlan): Promise<string> {
    const startMs = Date.now() + p.startOffsetMin * 60_000;
    const endMs = startMs + p.durationMin * 60_000;
    const ref = await addDoc(collection(db, "posts"), {
        text: p.text.trim().slice(0, 280),
        intent: p.category,
        userId: p.userId,
        userName: firstName(p.userName),
        userPhoto: p.userPhoto,
        createdAt: serverTimestamp(),
        startsAt: Timestamp.fromMillis(startMs),
        expiresAt: Timestamp.fromMillis(endMs),
        latitude: p.latitude,
        longitude: p.longitude,
        place: p.place,
        spots: p.spots,
        going: [],
        goingCount: 0,
    });
    return ref.id;
}

// ── Accept a join request ──────────────────────────────────
// The request and the plan's "going" list change together, so the strips on
// the plan always match who was accepted.

export async function acceptJoin(req: JoinRequest, hostFirstName: string): Promise<void> {
    const batch = writeBatch(db);
    batch.update(doc(db, "requests", req.id), { status: "accepted" });
    batch.update(doc(db, "posts", req.postId), {
        going: arrayUnion({
            uid: req.senderUserId,
            name: firstName(req.senderUserName),
            photo: req.senderPhoto ?? null,
        }),
        goingCount: increment(1),
    });
    await batch.commit();
    buildAcceptedNotif(req.senderUserId, req.receiverUserId, hostFirstName, req.postId, req.senderUserId)
        .catch(console.warn);
}

export async function getPlan(id: string): Promise<Plan | null> {
    const snap = await getDoc(doc(db, "posts", id));
    if (!snap.exists()) return null;
    return planFromDoc(snap.id, snap.data());
}

export function subscribeOpenPlans(cb: (plans: Plan[]) => void, onError: (e: unknown) => void) {
    // Only plans that haven't ended. Reading every plan ever made would burn
    // through the free Firestore quota as the app grows.
    const q = query(
        collection(db, "posts"),
        where("expiresAt", ">", Timestamp.now()),
        orderBy("expiresAt", "asc"),
        limit(300),
    );
    return onSnapshot(q, (snap) => {
        cb(snap.docs.map((d) => planFromDoc(d.id, d.data())));
    }, onError);
}

// ── Free status ────────────────────────────────────────────
// "I'm free until 20:00 for food or a walk." One document per person.

export const FREE_FOR = ["Food", "Walk", "Coffee", "Sport", "Study", "Going out", "Anything"] as const;
export type FreeFor = (typeof FREE_FOR)[number];

export interface FreeStatus {
    uid: string;
    name: string;
    photo: string | null;
    until: Timestamp;
    ups: string[];
    place: string | null;
    scope: "place" | "nearby";
    latitude: number | null;
    longitude: number | null;
}

export function untilOptions(now = new Date()): { label: string; ms: number }[] {
    const t = now.getTime();
    const tonight = new Date(now);
    tonight.setHours(23, 30, 0, 0);
    const opts = [
        { label: "30 min", ms: t + 30 * 60_000 },
        { label: "1 hour", ms: t + 60 * 60_000 },
        { label: "2 hours", ms: t + 120 * 60_000 },
    ];
    if (tonight.getTime() - t > 150 * 60_000) opts.push({ label: "Tonight", ms: tonight.getTime() });
    else opts.push({ label: "3 hours", ms: t + 180 * 60_000 });
    return opts;
}

export async function setFree(s: Omit<FreeStatus, "until"> & { untilMs: number }): Promise<void> {
    await setDoc(doc(db, "free", s.uid), {
        uid: s.uid,
        name: firstName(s.name),
        photo: s.photo,
        until: Timestamp.fromMillis(s.untilMs),
        ups: s.ups.slice(0, 7),
        place: s.place,
        scope: s.scope,
        latitude: s.latitude,
        longitude: s.longitude,
        updatedAt: serverTimestamp(),
    });
}

export async function clearFree(uid: string): Promise<void> {
    await deleteDoc(doc(db, "free", uid));
}

export function subscribeFree(cb: (list: FreeStatus[]) => void) {
    const q = query(
        collection(db, "free"),
        where("until", ">", Timestamp.now()),
        orderBy("until", "desc"),
        limit(100),
    );
    return onSnapshot(q, (snap) => {
        cb(snap.docs.map((d) => d.data() as FreeStatus));
    }, (e) => console.warn("Free list error:", e));
}

/** The most common thing free people said they're up for, other than "Anything". */
export function topFreeFor(list: FreeStatus[]): FreeFor | null {
    const counts = new Map<string, number>();
    for (const s of list) for (const u of s.ups) if (u !== "Anything") counts.set(u, (counts.get(u) ?? 0) + 1);
    let best: string | null = null;
    let n = 0;
    counts.forEach((c, k) => { if (c > n) { best = k; n = c; } });
    return best as FreeFor | null;
}

export function categoryForFree(f: FreeFor | null): Category {
    if (!f || f === "Anything") return "Other";
    return f as Category;
}

// ── Links ──────────────────────────────────────────────────

export const SITE = "https://swaynow.eu";

export function planUrl(id: string): string {
    const origin = typeof window !== "undefined" ? window.location.origin : SITE;
    return `${origin}/p/${id}`;
}

export async function sharePlan(p: Pick<Plan, "id" | "text" | "userName">): Promise<"shared" | "copied" | "failed"> {
    const url = planUrl(p.id);
    const text = `${p.text.slice(0, 120)}`;
    try {
        if (typeof navigator !== "undefined" && navigator.share && /Mobi|Android|iPhone|iPad/.test(navigator.userAgent)) {
            await navigator.share({ title: `${p.userName}'s plan on SwayNow`, text, url });
            return "shared";
        }
        await navigator.clipboard.writeText(url);
        return "copied";
    } catch (e) {
        if ((e as { name?: string })?.name === "AbortError") return "failed";
        try {
            await navigator.clipboard.writeText(url);
            return "copied";
        } catch {
            return "failed";
        }
    }
}
