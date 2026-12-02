// Reads one plan over Firestore's REST API, without signing in.
// Used by the public plan page and its link preview image.
// The security rules allow anyone to read a single plan by id (not to list them).

const PROJECT_ID = "sway-29d10";

export interface PublicPlan {
    id: string;
    text: string;
    category: string;
    userId: string;
    userName: string;
    userPhoto: string | null;
    createdAt: number | null;
    startsAt: number | null;
    expiresAt: number;
    spots: number | null;
    goingCount: number;
    going: { uid: string; name: string; photo: string | null }[];
    place: string | null;
}

type FsValue = {
    stringValue?: string;
    integerValue?: string;
    doubleValue?: number;
    booleanValue?: boolean;
    timestampValue?: string;
    nullValue?: null;
    arrayValue?: { values?: FsValue[] };
    mapValue?: { fields?: Record<string, FsValue> };
};

function val(v: FsValue | undefined): unknown {
    if (!v) return undefined;
    if ("stringValue" in v) return v.stringValue;
    if ("integerValue" in v) return Number(v.integerValue);
    if ("doubleValue" in v) return v.doubleValue;
    if ("booleanValue" in v) return v.booleanValue;
    if ("timestampValue" in v) return Date.parse(v.timestampValue!);
    if ("nullValue" in v) return null;
    if ("arrayValue" in v) return (v.arrayValue?.values ?? []).map(val);
    if ("mapValue" in v) {
        const out: Record<string, unknown> = {};
        for (const [k, x] of Object.entries(v.mapValue?.fields ?? {})) out[k] = val(x);
        return out;
    }
    return undefined;
}

export async function fetchPublicPlan(id: string): Promise<PublicPlan | null> {
    if (!/^[A-Za-z0-9]{6,40}$/.test(id)) return null;
    try {
        const res = await fetch(
            `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents/posts/${id}`,
            { next: { revalidate: 30 } },
        );
        if (!res.ok) return null;
        const json = await res.json() as { fields?: Record<string, FsValue> };
        const f = json.fields ?? {};
        const going = (val(f.going) as { uid?: string; name?: string; photo?: string | null }[] | undefined) ?? [];
        const name = String(val(f.userName) ?? "Someone").trim().split(/\s+/)[0] || "Someone";
        return {
            id,
            text: String(val(f.text) ?? ""),
            category: String(val(f.intent) ?? "Other"),
            userId: String(val(f.userId) ?? ""),
            userName: name,
            userPhoto: (val(f.userPhoto) as string | null) ?? null,
            createdAt: (val(f.createdAt) as number | null) ?? null,
            startsAt: (val(f.startsAt) as number | null) ?? null,
            expiresAt: Number(val(f.expiresAt) ?? 0),
            spots: typeof val(f.spots) === "number" ? (val(f.spots) as number) : null,
            goingCount: typeof val(f.goingCount) === "number" ? (val(f.goingCount) as number) : going.length,
            going: going.map((g) => ({ uid: String(g.uid ?? ""), name: String(g.name ?? ""), photo: g.photo ?? null })),
            place: (val(f.place) as string | null) ?? null,
        };
    } catch {
        return null;
    }
}

const BERLIN = "Europe/Berlin";

/** "Tue 19:30 to 21:00", in Berlin time (the server runs on UTC). */
export function berlinRange(p: PublicPlan): string {
    const start = p.startsAt ?? p.createdAt ?? Date.now();
    const day = new Date(start).toLocaleDateString("en-GB", { weekday: "short", timeZone: BERLIN });
    const t = (ms: number) => new Date(ms).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: BERLIN });
    return `${day} ${t(start)} to ${t(p.expiresAt)}`;
}

export function spotsText(p: PublicPlan): string {
    if (p.spots == null) return p.goingCount ? `${p.goingCount} going, anyone can join.` : "Anyone can join.";
    const left = Math.max(0, p.spots - p.goingCount);
    if (left === 0) return "It's full.";
    return `${left} ${left === 1 ? "spot" : "spots"} left.`;
}
