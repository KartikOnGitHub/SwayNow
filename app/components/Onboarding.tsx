"use client";

import { useState } from "react";
import { User, updateProfile, signOut } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { INTEREST_OPTIONS, LANGUAGE_OPTIONS, UserProfile, cleanLabel, saveUserProfile } from "@/lib/profile";
import { PLACES } from "@/lib/places";
import { firstName } from "@/lib/plans";
import { Avatar, Logo, Spinner, btn, chip } from "./ui";

const COMMON_LANGUAGES = ["English", "German", "Spanish", "French", "Italian", "Turkish", "Arabic", "Hindi", "Russian", "Polish", "Portuguese", "Mandarin"];

export default function Onboarding({ user, profile, onDone }: { user: User; profile: UserProfile | null; onDone: () => void }) {
    const [name, setName] = useState(firstName(profile?.displayName || user.displayName || ""));
    const [home, setHome] = useState<string | null>(profile?.home ?? null);
    const [homeAnswered, setHomeAnswered] = useState(profile?.home !== undefined);
    const [bio, setBio] = useState(profile?.bio ?? "");
    const [interests, setInterests] = useState<string[]>((profile?.interests ?? []).map(cleanLabel));
    const [languages, setLanguages] = useState<string[]>(profile?.languages ?? []);
    const [moreLangs, setMoreLangs] = useState(false);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const cleanName = name.trim() === "Someone" ? "" : name.trim();
    const ready = cleanName.length > 0 && bio.trim().length >= 10 && interests.length > 0;

    const toggle = (list: string[], set: (v: string[]) => void, v: string) =>
        set(list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

    const save = async () => {
        if (!ready) return;
        setSaving(true);
        setError(null);
        try {
            if (user.displayName !== cleanName) await updateProfile(user, { displayName: cleanName }).catch(() => {});
            await saveUserProfile({
                uid: user.uid,
                displayName: cleanName,
                photoURL: user.photoURL ?? null,
                bio: bio.trim(),
                interests,
                languages,
                home: homeAnswered ? home : null,
            });
            onDone();
        } catch (e) {
            console.error("Onboarding save failed:", e);
            setError("Couldn't save. Check your connection and try again.");
        } finally {
            setSaving(false);
        }
    };

    const langs = moreLangs ? LANGUAGE_OPTIONS : COMMON_LANGUAGES;

    return (
        <main className="min-h-dvh bg-ground">
            <div className="mx-auto w-full max-w-xl px-5 pb-16 pt-8 md:pt-14">
                <div className="flex items-center gap-2.5">
                    <Logo size={32} />
                    <span className="text-[18px] font-extrabold">SwayNow</span>
                </div>

                <div className="mt-8 flex items-center gap-4">
                    <Avatar name={cleanName || "?"} photo={user.photoURL} size={64} seed={user.uid} />
                    <div>
                        <h1 className="flyer text-[36px] leading-none">Set up your profile</h1>
                        <p className="mt-1.5 text-[15px] text-ink-2">People see this before they meet you.</p>
                    </div>
                </div>

                <section className="mt-8 rounded-md bg-sheet p-5 shadow-[0_1px_1px_rgb(20_27_60/0.08)]">
                    <label htmlFor="ob-name" className="block text-[15px] font-bold">Your first name</label>
                    <input id="ob-name" value={name} onChange={(e) => setName(e.target.value.slice(0, 30))} autoComplete="given-name"
                           className="mt-2 min-h-[48px] w-full rounded-lg border border-perf px-4 text-[16px] outline-none focus:border-ink" />
                    <p className="mt-1.5 text-[13px] text-ink-2">Only your first name is shown. Never your email.</p>

                    <fieldset className="mt-6">
                        <legend className="text-[15px] font-bold">Do you live in one of these buildings?</legend>
                        <p className="mt-1 text-[13px] text-ink-2">You&apos;ll see your building&apos;s own board, even when you&apos;re out.</p>
                        <div className="mt-2.5 overflow-hidden rounded-lg border border-hair">
                            {PLACES.map((p) => (
                                <label key={p.id} className="flex min-h-[48px] cursor-pointer items-center gap-3 border-b border-hair px-4 text-[15px]">
                                    <input type="radio" name="home" checked={homeAnswered && home === p.id}
                                           onChange={() => { setHome(p.id); setHomeAnswered(true); }} className="h-5 w-5 accent-action" />
                                    {p.longName}
                                </label>
                            ))}
                            <label className="flex min-h-[48px] cursor-pointer items-center gap-3 px-4 text-[15px]">
                                <input type="radio" name="home" checked={homeAnswered && home === null}
                                       onChange={() => { setHome(null); setHomeAnswered(true); }} className="h-5 w-5 accent-action" />
                                None of these
                            </label>
                        </div>
                    </fieldset>

                    <label htmlFor="ob-bio" className="mt-6 block text-[15px] font-bold">A line about you</label>
                    <textarea id="ob-bio" value={bio} onChange={(e) => setBio(e.target.value.slice(0, 240))} rows={3}
                              placeholder="New to Berlin, studying computer science. Always up for a walk or a late dinner."
                              className="mt-2 w-full resize-none rounded-lg border border-perf px-4 py-3 text-[16px] leading-[1.45] outline-none placeholder:text-[#7A809A] focus:border-ink" />
                    <p className="mt-1 text-right text-[13px] text-ink-2">{bio.length} / 240</p>

                    <fieldset className="mt-4">
                        <legend className="text-[15px] font-bold">What are you into?</legend>
                        <p className="mt-1 text-[13px] text-ink-2">Pick at least one.</p>
                        <div className="mt-2.5 flex flex-wrap gap-2">
                            {INTEREST_OPTIONS.map((it) => (
                                <button key={it} type="button" aria-pressed={interests.includes(it)} onClick={() => toggle(interests, setInterests, it)} className={chip(interests.includes(it))}>
                                    {it}
                                </button>
                            ))}
                        </div>
                    </fieldset>

                    <fieldset className="mt-6">
                        <legend className="text-[15px] font-bold">Languages you speak <span className="font-normal text-ink-2">(optional)</span></legend>
                        <div className="mt-2.5 flex flex-wrap gap-2">
                            {langs.map((l) => (
                                <button key={l} type="button" aria-pressed={languages.includes(l)} onClick={() => toggle(languages, setLanguages, l)} className={chip(languages.includes(l))}>
                                    {l}
                                </button>
                            ))}
                            {!moreLangs && <button type="button" onClick={() => setMoreLangs(true)} className={btn.text}>More languages</button>}
                        </div>
                    </fieldset>
                </section>

                {error && <p role="alert" className="mt-4 rounded-lg bg-danger-soft px-4 py-3 text-[14px] text-danger">{error}</p>}

                <button type="button" onClick={save} disabled={!ready || saving} className={`${btn.primary} mt-6 w-full min-h-[54px] text-[17px]`}>
                    {saving && <Spinner />}Done
                </button>
                {!ready && (
                    <p className="mt-2.5 text-center text-[14px] text-ink-2">
                        {!cleanName ? "Add your first name." : bio.trim().length < 10 ? "Write a short line about you." : "Pick at least one thing you're into."}
                    </p>
                )}
                <button type="button" onClick={() => signOut(auth)} className={`${btn.text} mt-4 w-full text-ink-2`}>Sign out</button>
            </div>
        </main>
    );
}
