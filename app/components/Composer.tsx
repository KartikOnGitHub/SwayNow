"use client";

import { useEffect, useState } from "react";
import { CATEGORIES, Category, PAPER, clock, createPlan } from "@/lib/plans";
import { fuzzCoord } from "@/lib/distance";
import { getPlace } from "@/lib/places";
import { Icon, Sheet, Spinner, btn, chip } from "./ui";

export interface ComposerPrefill {
    category?: Category;
    text?: string;
}

const STARTS = [
    { label: "Now", min: 0 },
    { label: "In 30 min", min: 30 },
    { label: "In 1 hour", min: 60 },
    { label: "In 2 hours", min: 120 },
];
const LASTS = [
    { label: "1 hour", min: 60 },
    { label: "2 hours", min: 120 },
    { label: "3 hours", min: 180 },
    { label: "4 hours", min: 240 },
];

export default function Composer({
    open, onClose, prefill, user, home, getCoords, onPosted,
}: {
    open: boolean;
    onClose: () => void;
    prefill: ComposerPrefill | null;
    user: { uid: string; name: string; photo: string | null };
    home: string | null;
    getCoords: () => Promise<{ lat: number; lng: number } | null>;
    onPosted: (id: string, text: string) => void;
}) {
    const place = getPlace(home);
    const [text, setText] = useState("");
    const [category, setCategory] = useState<Category | null>(null);
    const [start, setStart] = useState(0);
    const [lasts, setLasts] = useState(120);
    const [spots, setSpots] = useState(3);
    const [noLimit, setNoLimit] = useState(false);
    const [toBuilding, setToBuilding] = useState(true);
    const [posting, setPosting] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!open) return;
        setError(null);
        if (prefill?.category) {
            setCategory(prefill.category);
            const starter = CATEGORIES.find((c) => c.value === prefill.category)?.starter ?? "";
            setText((t) => (t.trim() ? t : prefill.text ?? starter));
        } else if (prefill?.text) {
            setText(prefill.text);
        }
    }, [open, prefill]);

    const pickCategory = (c: Category) => {
        const isStarter = !text.trim() || CATEGORIES.some((x) => x.starter === text);
        setCategory(c === category ? null : c);
        if (isStarter && c !== category) setText(CATEGORIES.find((x) => x.value === c)?.starter ?? text);
    };

    const startAt = Date.now() + start * 60_000;
    const endAt = startAt + lasts * 60_000;

    const submit = async () => {
        if (!text.trim() || posting) return;
        setPosting(true);
        setError(null);
        const coords = await getCoords();
        if (!coords) {
            setError("Turn on location to post. Others only see the rough area, never your exact spot.");
            setPosting(false);
            return;
        }
        try {
            const id = await createPlan({
                text,
                category: category ?? "Other",
                startOffsetMin: start,
                durationMin: lasts,
                spots: noLimit ? null : spots,
                place: place && toBuilding ? place.id : null,
                latitude: fuzzCoord(coords.lat),
                longitude: fuzzCoord(coords.lng),
                userId: user.uid,
                userName: user.name,
                userPhoto: user.photo,
            });
            const posted = text.trim();
            setText("");
            setCategory(null);
            setStart(0);
            onPosted(id, posted);
        } catch (e) {
            console.error("Post failed:", e);
            setError("Couldn't post your plan. Check your connection and try again.");
        } finally {
            setPosting(false);
        }
    };

    const strips = noLimit ? 1 : spots;
    const paperColor = PAPER[category ?? "Other"];

    return (
        <Sheet open={open} onClose={onClose} label="New plan" size="lg">
            <div className="flex items-center px-2 pt-1 md:pt-3">
                <button type="button" onClick={onClose} aria-label="Close without posting" className={btn.icon}><Icon name="x" /></button>
                <h2 className="flex-1 text-center text-[17px] font-bold">New plan</h2>
                <span className="w-11" aria-hidden="true" />
            </div>

            <div className="px-4 pb-5 md:px-6">
                {/* The note being written, with its strips previewed below */}
                <div className="paper mt-2">
                    <div className="rounded-t-[4px] px-4 pb-3 pt-3.5 ring-1 ring-black/5 transition-colors duration-300" style={{ background: paperColor.paper }}>
                        <div className="flex items-baseline justify-between">
                            <label htmlFor="plan-text" className="text-[14px] font-bold text-ink-2">What are you up to?</label>
                            <span className="text-[13px] tabular-nums text-ink-2">{text.length} / 280</span>
                        </div>
                        <textarea id="plan-text" value={text} onChange={(e) => setText(e.target.value.slice(0, 280))} rows={3} data-autofocus
                                  placeholder="Badminton at 9? A supermarket run? Anything."
                                  className="flyer mt-1.5 block w-full resize-none bg-transparent text-[26px] leading-[1.06] outline-none placeholder:text-[#8A8FA6]" />
                        <p className="mt-2 flex items-center gap-1.5 text-[13px] text-ink-2">
                            <Icon name="pin" size={16} />
                            Shown as a rough area, never your exact spot
                        </p>
                    </div>
                    <div aria-hidden="true" className="flex h-10 gap-0.5">
                        {Array.from({ length: strips }).map((_, i) => (
                            <div key={i} style={{ background: paperColor.paper, borderTopColor: paperColor.edge }} className="flex flex-1 items-center justify-center rounded-b-[3px] border-t-2 border-dashed text-[12px] text-ink-2 transition-colors duration-300">
                                {noLimit ? "Anyone can join" : "Open"}
                            </div>
                        ))}
                    </div>
                </div>

                <div className="mt-5">
                    <p className="text-[15px] font-bold">Start from</p>
                    <div className="no-scrollbar -mx-4 mt-2 flex gap-2 overflow-x-auto px-4 md:mx-0 md:flex-wrap md:px-0">
                        {CATEGORIES.map((c) => (
                            <button key={c.value} type="button" aria-pressed={category === c.value} onClick={() => pickCategory(c.value)} className={chip(category === c.value)}>
                                <span aria-hidden="true" className="h-3 w-3 rounded-full ring-1 ring-black/10" style={{ background: PAPER[c.value].paper }} />
                                {c.value}
                            </button>
                        ))}
                    </div>
                </div>

                <fieldset className="mt-5">
                    <legend className="text-[15px] font-bold">Starts</legend>
                    <div className="mt-2 grid grid-cols-4 gap-1.5">
                        {STARTS.map((s) => (
                            <button key={s.min} type="button" aria-pressed={start === s.min} onClick={() => setStart(s.min)}
                                    className={`h-11 rounded-md border text-[14px] font-semibold transition-colors ${start === s.min ? "border-ink bg-ink text-white" : "border-perf bg-sheet hover:border-ink"}`}>
                                {s.label}
                            </button>
                        ))}
                    </div>
                </fieldset>

                <fieldset className="mt-4">
                    <legend className="text-[15px] font-bold">How long</legend>
                    <div className="mt-2 grid grid-cols-4 gap-1.5">
                        {LASTS.map((s) => (
                            <button key={s.min} type="button" aria-pressed={lasts === s.min} onClick={() => setLasts(s.min)}
                                    className={`h-11 rounded-md border text-[14px] font-semibold transition-colors ${lasts === s.min ? "border-ink bg-ink text-white" : "border-perf bg-sheet hover:border-ink"}`}>
                                {s.label}
                            </button>
                        ))}
                    </div>
                    <p className="mt-2 text-[13px] text-ink-2">{start === 0 ? "From now" : `From ${clock(startAt)}`} until {clock(endAt)}. The plan disappears after that.</p>
                </fieldset>

                <div className="mt-5">
                    <div className="flex items-center gap-3">
                        <div>
                            <p id="spots-label" className="text-[15px] font-bold">People who can join</p>
                            <p className="text-[13px] text-ink-2">Not counting you</p>
                        </div>
                        <div role="group" aria-labelledby="spots-label" className="ml-auto flex items-center gap-1">
                            <button type="button" aria-label="One fewer" onClick={() => { setNoLimit(false); setSpots((n) => Math.max(1, n - 1)); }}
                                    className="h-11 w-11 rounded-md border border-perf bg-sheet text-[22px] leading-none hover:border-ink">−</button>
                            <span aria-live="polite" className="w-10 text-center text-[20px] font-extrabold tabular-nums">{noLimit ? "Any" : spots}</span>
                            <button type="button" aria-label="One more" onClick={() => { setNoLimit(false); setSpots((n) => Math.min(10, n + 1)); }}
                                    className="h-11 w-11 rounded-md border border-perf bg-sheet text-[22px] leading-none hover:border-ink">+</button>
                        </div>
                    </div>
                    <label className="mt-1 flex min-h-[44px] cursor-pointer items-center gap-2.5 text-[15px]">
                        <input type="checkbox" checked={noLimit} onChange={(e) => setNoLimit(e.target.checked)} className="h-5 w-5 accent-action" />
                        No limit, anyone can come
                    </label>
                </div>

                {place && (
                    <fieldset className="mt-3">
                        <legend className="text-[15px] font-bold">Post to</legend>
                        <div className="mt-2 overflow-hidden rounded-lg border border-hair">
                            <label className="flex min-h-[48px] cursor-pointer items-center gap-3 border-b border-hair px-4 text-[15px]">
                                <input type="radio" name="post-to" checked={toBuilding} onChange={() => setToBuilding(true)} className="h-5 w-5 accent-action" />
                                {place.name} board and nearby
                            </label>
                            <label className="flex min-h-[48px] cursor-pointer items-center gap-3 px-4 text-[15px]">
                                <input type="radio" name="post-to" checked={!toBuilding} onChange={() => setToBuilding(false)} className="h-5 w-5 accent-action" />
                                Only people nearby
                            </label>
                        </div>
                    </fieldset>
                )}

                {error && <p role="alert" className="mt-4 rounded-lg bg-danger-soft px-4 py-3 text-[14px] text-danger">{error}</p>}

                <div className="sticky bottom-0 -mx-4 mt-5 border-t border-hair bg-sheet px-4 pb-1 pt-3 md:-mx-6 md:px-6">
                    <button type="button" onClick={submit} disabled={!text.trim() || posting} className={`${btn.primary} w-full min-h-[54px] text-[17px]`}>
                        {posting && <Spinner />}{posting ? "Posting" : "Post plan"}
                    </button>
                </div>
            </div>
        </Sheet>
    );
}
