"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { signOut, updateProfile } from "firebase/auth";
import { collection, getDocs, limit, orderBy, query, Timestamp, where } from "firebase/firestore";
import { auth, db } from "@/lib/firebase";
import AppShell, { PageHeader, useSway } from "../../components/AppShell";
import ReportSheet from "../../components/ReportSheet";
import { Avatar, ConfirmSheet, Icon, Sheet, Spinner, btn, chip } from "../../components/ui";
import { INTEREST_OPTIONS, LANGUAGE_OPTIONS, UserProfile, cleanLabel, getUserProfile, saveUserProfile } from "@/lib/profile";
import { PLACES, getPlace } from "@/lib/places";
import { Plan, firstName, isOpen, planFromDoc } from "@/lib/plans";
import {
    Review, TrustScore, blockUser, deleteReview, editReview, getReviews, getTrustScore, isUserBlocked, reportUser, unblockUser,
} from "@/lib/requests";

export default function ProfilePage() {
    const { userId } = useParams<{ userId: string }>();
    return (
        <AppShell active="none">
            <Profile userId={userId} />
        </AppShell>
    );
}

function since(ts: Timestamp | null | undefined): string | null {
    if (!ts) return null;
    return new Date(ts.toMillis()).toLocaleDateString("en-GB", { month: "long", year: "numeric" });
}

function joinAnd(list: string[]): string {
    if (list.length <= 1) return list.join("");
    return `${list.slice(0, -1).join(", ")} and ${list[list.length - 1]}`;
}

function Profile({ userId }: { userId: string }) {
    const sway = useSway();
    const router = useRouter();
    const me = sway.user.uid;
    const isMe = userId === me;

    const [profile, setProfile] = useState<UserProfile | null | undefined>(undefined);
    const [trust, setTrust] = useState<TrustScore | null>(null);
    const [reviews, setReviews] = useState<Review[]>([]);
    const [plans, setPlans] = useState<Plan[]>([]);
    const [blocked, setBlocked] = useState(false);
    const [reporting, setReporting] = useState(false);
    const [editing, setEditing] = useState(false);
    const [editingReview, setEditingReview] = useState<string | null>(null);
    const [reviewText, setReviewText] = useState("");
    const [confirmBlock, setConfirmBlock] = useState(false);
    const [deletingReview, setDeletingReview] = useState<string | null>(null);

    useEffect(() => {
        let cancelled = false;
        (async () => {
            const [p, t, r, posts] = await Promise.all([
                isMe ? Promise.resolve(sway.profile) : getUserProfile(userId),
                getTrustScore(userId).catch(() => null),
                getReviews(userId).catch(() => []),
                getDocs(query(collection(db, "posts"), where("userId", "==", userId), orderBy("createdAt", "desc"), limit(20)))
                    .then((s) => s.docs.map((d) => planFromDoc(d.id, d.data()))).catch(() => [] as Plan[]),
            ]);
            if (cancelled) return;
            setProfile(p);
            setTrust(t);
            setReviews(r);
            setPlans(posts);
            if (!isMe) isUserBlocked(me, userId).then(setBlocked).catch(() => {});
        })();
        return () => { cancelled = true; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [userId, isMe]);

    // My own profile updates live while I edit it.
    const shown = isMe ? sway.profile : profile;

    if (shown === undefined) {
        return <><PageHeader title="" back={() => router.back()} /><div className="flex justify-center py-20"><Spinner className="text-action" /></div></>;
    }
    if (shown === null) {
        return (
            <>
                <PageHeader title="Profile" back={() => router.back()} />
                <p className="mx-auto max-w-3xl px-5 py-10 text-[15px] text-ink-2">This profile doesn&apos;t exist anymore.</p>
            </>
        );
    }

    const name = firstName(shown.displayName);
    const home = getPlace(shown.home);
    const hosted = plans.length;
    const openPlans = plans.filter((p) => isOpen(p));
    const languages = shown.languages ?? [];
    const interests = (shown.interests ?? []).map(cleanLabel);
    const memberSince = since(shown.createdAt ?? shown.onboardedAt);

    return (
        <>
            <PageHeader title={isMe ? "You" : name} back={isMe ? undefined : () => router.back()}
                        right={isMe ? <button type="button" onClick={() => setEditing(true)} className="inline-flex min-h-[40px] items-center rounded-lg bg-white px-3.5 text-[15px] font-bold text-ink lg:hidden">Edit</button> : undefined} />
            <div className="mx-auto grid max-w-5xl gap-6 px-4 pb-12 pt-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:px-8">
                <div className="flex flex-col gap-5">
                    <section className="rounded-md bg-sheet p-5 shadow-[0_1px_1px_rgb(20_27_60/0.08)]">
                        <div className="flex items-center gap-4">
                            <Avatar name={name} photo={shown.photoURL} seed={userId} size={84} />
                            <div className="min-w-0">
                                <h2 className="flyer text-[40px] leading-[0.95]">{name}</h2>
                                {home && <p className="mt-1.5 flex items-center gap-1.5 text-[14px] text-ink-2"><Icon name="building" size={16} />{home.longName}</p>}
                                {memberSince && <p className="mt-0.5 text-[14px] text-ink-2">On SwayNow since {memberSince}</p>}
                            </div>
                        </div>
                        {shown.bio && <p className="mt-4 text-[16px] leading-[1.5]">{shown.bio}</p>}
                        {languages.length > 0 && <p className="mt-3 text-[14px] text-ink-2">Speaks {joinAnd(languages)}</p>}
                        {interests.length > 0 && (
                            <ul className="mt-3 flex flex-wrap gap-1.5">
                                {interests.map((i) => <li key={i} className="rounded-[4px] border border-perf px-2.5 py-1 text-[13px] font-semibold">{i}</li>)}
                            </ul>
                        )}
                        {isMe && (
                            <button type="button" onClick={() => setEditing(true)} className={`${btn.quiet} mt-5 hidden lg:inline-flex`}><Icon name="edit" size={18} />Edit profile</button>
                        )}
                    </section>

                    <section className="px-1">
                        <h3 className="text-[16px] font-bold">Track record</h3>
                        {trust && trust.metCount > 0 ? (
                            <ul className="mt-2.5 flex flex-col gap-2 text-[15px] leading-[1.35]">
                                <li className="flex gap-2.5"><Icon name="check" size={18} strokeWidth={2.2} className="mt-px text-action" />Met {trust.metCount} {trust.metCount === 1 ? "person" : "people"} through SwayNow</li>
                                <li className="flex gap-2.5"><Icon name="check" size={18} strokeWidth={2.2} className="mt-px text-action" />{trust.positiveCount} of {trust.metCount} would meet {isMe ? "you" : name} again</li>
                                {hosted > 0 && <li className="flex gap-2.5"><Icon name="check" size={18} strokeWidth={2.2} className="mt-px text-action" />Hosted {hosted} {hosted === 1 ? "plan" : "plans"}</li>}
                            </ul>
                        ) : (
                            <p className="mt-2 text-[15px] leading-[1.45] text-ink-2">
                                {isMe ? "Your track record builds up after each meetup, when people say they met you." : `${name} is new here. No meetups yet.`}
                                {hosted > 0 && ` Hosted ${hosted} ${hosted === 1 ? "plan" : "plans"} so far.`}
                            </p>
                        )}
                    </section>

                    {!isMe && (
                        <div className="flex gap-2 px-1">
                            <button type="button" onClick={() => setReporting(true)} className={`${btn.quiet} flex-1`}><Icon name="flag" size={18} />Report</button>
                            <button type="button" onClick={async () => {
                                if (!blocked) { setConfirmBlock(true); return; }
                                try {
                                    await unblockUser(me, userId);
                                    setBlocked(false);
                                    sway.toast({ title: `${name} is unblocked` });
                                } catch {
                                    sway.toast({ title: "Couldn't unblock", body: "Check your connection and try again." });
                                }
                            }} className={`${btn.quiet} flex-1`}><Icon name="block" size={18} />{blocked ? "Unblock" : "Block"}</button>
                        </div>
                    )}

                    {isMe && (
                        <section className="overflow-hidden rounded-md bg-sheet shadow-[0_1px_1px_rgb(20_27_60/0.08)]">
                            <button type="button" onClick={sway.openInstall} className="flex min-h-[52px] w-full items-center gap-3 border-b border-hair px-4 text-left text-[15px] font-semibold hover:bg-ground/60">
                                <Icon name="phone" size={20} />Add SwayNow to your phone
                            </button>
                            <Link href="/legal/privacy" className="flex min-h-[52px] items-center gap-3 border-b border-hair px-4 text-[15px] font-semibold text-ink no-underline hover:bg-ground/60"><Icon name="lock" size={20} />Privacy</Link>
                            <Link href="/legal/terms" className="flex min-h-[52px] items-center gap-3 border-b border-hair px-4 text-[15px] font-semibold text-ink no-underline hover:bg-ground/60"><Icon name="shieldPlain" size={20} />Terms and community rules</Link>
                            <button type="button" onClick={async () => { await signOut(auth); router.push("/"); }} className="flex min-h-[52px] w-full items-center gap-3 px-4 text-left text-[15px] font-semibold text-danger hover:bg-ground/60">
                                <Icon name="logout" size={20} />Sign out
                            </button>
                        </section>
                    )}
                </div>

                <div className="flex flex-col gap-6">
                    <section>
                        <h3 className="px-1 text-[16px] font-bold">What people said</h3>
                        {reviews.length === 0 ? (
                            <p className="mt-2 px-1 text-[15px] text-ink-2">No reviews yet. They appear after people meet.</p>
                        ) : (
                            <ul className="mt-2.5 flex flex-col gap-2">
                                {reviews.map((rev) => (
                                    <li key={rev.id} className="rounded-md bg-sheet px-4 py-3.5 shadow-[0_1px_1px_rgb(20_27_60/0.08)]">
                                        {editingReview === rev.id ? (
                                            <div>
                                                <label htmlFor={`rev-${rev.id}`} className="sr-only">Edit your review</label>
                                                <textarea id={`rev-${rev.id}`} value={reviewText} onChange={(e) => setReviewText(e.target.value.slice(0, 200))} rows={3}
                                                          className="w-full resize-none rounded-lg border border-perf px-3 py-2 text-[15px] outline-none focus:border-ink" />
                                                <div className="mt-2 flex gap-2">
                                                    <button type="button" className={btn.quiet} onClick={() => setEditingReview(null)}>Cancel</button>
                                                    <button type="button" className={`${btn.primary} min-h-[44px] text-[15px]`} onClick={async () => {
                                                        if (!reviewText.trim()) return;
                                                        await editReview(rev.id, me, reviewText).catch(() => {});
                                                        setReviews((prev) => prev.map((r) => r.id === rev.id ? { ...r, text: reviewText.trim() } : r));
                                                        setEditingReview(null);
                                                    }}>Save</button>
                                                </div>
                                            </div>
                                        ) : (
                                            <>
                                                <blockquote className="text-[15px] leading-[1.45]">{rev.text}</blockquote>
                                                <p className="mt-1.5 text-[13px] text-ink-2">
                                                    {firstName(rev.authorName)}{rev.createdAt ? `, ${new Date(rev.createdAt.toMillis()).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}` : ""}
                                                </p>
                                                {rev.authorId === me && (
                                                    <div className="mt-1 flex gap-1">
                                                        <button type="button" className={`${btn.text} -ml-2 min-h-[36px] text-[14px]`} onClick={() => { setEditingReview(rev.id); setReviewText(rev.text); }}>Edit</button>
                                                        <button type="button" className={`${btn.text} min-h-[36px] text-[14px] text-danger hover:text-danger`} onClick={() => setDeletingReview(rev.id)}>Delete</button>
                                                    </div>
                                                )}
                                            </>
                                        )}
                                    </li>
                                ))}
                            </ul>
                        )}
                    </section>

                    {plans.length > 0 && (
                        <section>
                            <h3 className="px-1 text-[16px] font-bold">{isMe ? "Your plans" : `${name}'s plans`}</h3>
                            <ul className="mt-2.5 flex flex-col gap-2">
                                {plans.slice(0, 6).map((p) => (
                                    <li key={p.id}>
                                        <Link href={`/p/${p.id}`} className="flex items-start gap-3 rounded-md bg-sheet px-4 py-3 text-ink no-underline shadow-[0_1px_1px_rgb(20_27_60/0.08)] hover:bg-sheet/80">
                                            <span className="min-w-0 flex-1">
                                                <span className="block text-[15px] font-semibold leading-[1.35]">{p.text}</span>
                                                <span className="block text-[13px] text-ink-2">{p.createdAt ? new Date(p.createdAt.toMillis()).toLocaleDateString("en-GB", { day: "numeric", month: "short" }) : ""}</span>
                                            </span>
                                            {openPlans.some((o) => o.id === p.id) && <span className="shrink-0 rounded-md bg-action-soft px-2 py-0.5 text-[12px] font-bold text-action">Open</span>}
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        </section>
                    )}
                </div>
            </div>

            {!isMe && (
                <ReportSheet open={reporting} name={name} onClose={() => setReporting(false)}
                             onSubmit={async (reason) => {
                                 await reportUser(me, userId, name, `profile_${userId}`, reason);
                                 sway.toast({ title: "Report sent", body: "Thank you. We'll take a look." });
                             }} />
            )}
            {isMe && <EditProfile open={editing} onClose={() => setEditing(false)} />}
            <ConfirmSheet open={confirmBlock} title={`Block ${name}?`} danger confirmLabel="Block"
                          body="You won't see each other's plans, and neither of you can send messages. They aren't told."
                          onClose={() => setConfirmBlock(false)}
                          onConfirm={async () => { await blockUser(me, userId, name); setBlocked(true); sway.toast({ title: `${name} is blocked` }); }} />
            <ConfirmSheet open={!!deletingReview} title="Delete your review?" danger confirmLabel="Delete"
                          onClose={() => setDeletingReview(null)}
                          onConfirm={async () => {
                              if (!deletingReview) return;
                              await deleteReview(deletingReview, me);
                              setReviews((prev) => prev.filter((r) => r.id !== deletingReview));
                          }} />
        </>
    );
}

// ── Edit my profile ────────────────────────────────────────

function EditProfile({ open, onClose }: { open: boolean; onClose: () => void }) {
    const sway = useSway();
    const p = sway.profile;
    const [name, setName] = useState(firstName(p.displayName));
    const [home, setHome] = useState<string | null>(p.home ?? null);
    const [bio, setBio] = useState(p.bio ?? "");
    const [interests, setInterests] = useState<string[]>((p.interests ?? []).map(cleanLabel));
    const [languages, setLanguages] = useState<string[]>(p.languages ?? []);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!open) return;
        setName(firstName(p.displayName));
        setHome(p.home ?? null);
        setBio(p.bio ?? "");
        setInterests((p.interests ?? []).map(cleanLabel));
        setLanguages(p.languages ?? []);
        setError(null);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open]);

    const toggle = (list: string[], set: (v: string[]) => void, v: string) => set(list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
    const valid = name.trim().length > 0 && bio.trim().length > 0 && interests.length > 0;

    const save = async () => {
        if (!valid) return;
        setSaving(true);
        setError(null);
        try {
            if (sway.user.displayName !== name.trim()) await updateProfile(sway.user, { displayName: name.trim() }).catch(() => {});
            await saveUserProfile({ uid: sway.user.uid, displayName: name.trim(), bio: bio.trim(), interests, languages, home });
            sway.toast({ title: "Profile saved" });
            onClose();
        } catch {
            setError("Couldn't save. Try again.");
        } finally {
            setSaving(false);
        }
    };

    return (
        <Sheet open={open} onClose={onClose} label="Edit profile" size="lg">
            <div className="px-5 pb-6 pt-3 md:px-6 md:pt-6">
                <div className="flex items-center">
                    <h2 className="flex-1 text-[20px] font-bold">Edit profile</h2>
                    <button type="button" onClick={onClose} className={`${btn.text} text-ink-2`}>Cancel</button>
                </div>

                <label htmlFor="ep-name" className="mt-4 block text-[15px] font-bold">First name</label>
                <input id="ep-name" value={name} onChange={(e) => setName(e.target.value.slice(0, 30))}
                       className="mt-2 min-h-[48px] w-full rounded-lg border border-perf px-4 text-[16px] outline-none focus:border-ink" />

                <fieldset className="mt-5">
                    <legend className="text-[15px] font-bold">Your building</legend>
                    <div className="mt-2 overflow-hidden rounded-lg border border-hair">
                        {PLACES.map((pl) => (
                            <label key={pl.id} className="flex min-h-[48px] cursor-pointer items-center gap-3 border-b border-hair px-4 text-[15px]">
                                <input type="radio" name="ep-home" checked={home === pl.id} onChange={() => setHome(pl.id)} className="h-5 w-5 accent-action" />
                                {pl.longName}
                            </label>
                        ))}
                        <label className="flex min-h-[48px] cursor-pointer items-center gap-3 px-4 text-[15px]">
                            <input type="radio" name="ep-home" checked={home === null} onChange={() => setHome(null)} className="h-5 w-5 accent-action" />
                            None of these
                        </label>
                    </div>
                </fieldset>

                <label htmlFor="ep-bio" className="mt-5 block text-[15px] font-bold">About you</label>
                <textarea id="ep-bio" value={bio} onChange={(e) => setBio(e.target.value.slice(0, 240))} rows={3}
                          className="mt-2 w-full resize-none rounded-lg border border-perf px-4 py-3 text-[16px] leading-[1.45] outline-none focus:border-ink" />

                <fieldset className="mt-4">
                    <legend className="text-[15px] font-bold">Into</legend>
                    <div className="mt-2 flex flex-wrap gap-2">
                        {INTEREST_OPTIONS.map((i) => (
                            <button key={i} type="button" aria-pressed={interests.includes(i)} onClick={() => toggle(interests, setInterests, i)} className={chip(interests.includes(i))}>{i}</button>
                        ))}
                    </div>
                </fieldset>

                <fieldset className="mt-5">
                    <legend className="text-[15px] font-bold">Languages</legend>
                    <div className="mt-2 flex max-h-48 flex-wrap gap-2 overflow-y-auto">
                        {LANGUAGE_OPTIONS.map((l) => (
                            <button key={l} type="button" aria-pressed={languages.includes(l)} onClick={() => toggle(languages, setLanguages, l)} className={chip(languages.includes(l))}>{l}</button>
                        ))}
                    </div>
                </fieldset>

                {error && <p role="alert" className="mt-4 rounded-lg bg-danger-soft px-4 py-3 text-[14px] text-danger">{error}</p>}
                <button type="button" onClick={save} disabled={!valid || saving} className={`${btn.primary} mt-6 w-full`}>{saving && <Spinner />}Save</button>
            </div>
        </Sheet>
    );
}
