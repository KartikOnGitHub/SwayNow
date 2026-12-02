"use client";

import { useEffect, useState } from "react";
import { FREE_FOR, FreeStatus, clearFree, clock, setFree, untilOptions } from "@/lib/plans";
import { fuzzCoord } from "@/lib/distance";
import { getPlace } from "@/lib/places";
import { Icon, Sheet, Spinner, btn, chip } from "./ui";

export default function FreeSheet({
    open, onClose, current, user, home, getCoords, onSaved,
}: {
    open: boolean;
    onClose: () => void;
    current: FreeStatus | null;
    user: { uid: string; name: string; photo: string | null };
    home: string | null;
    getCoords: () => Promise<{ lat: number; lng: number } | null>;
    onSaved: (message: string) => void;
}) {
    const place = getPlace(home);
    const [options, setOptions] = useState(() => untilOptions());
    const [until, setUntil] = useState(1);
    const [ups, setUps] = useState<string[]>(["Food", "Walk"]);
    const [scope, setScope] = useState<"place" | "nearby">(place ? "place" : "nearby");
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!open) return;
        setOptions(untilOptions());
        setError(null);
        if (current) {
            setUps(current.ups.length ? current.ups : ["Anything"]);
            setScope(current.scope);
        }
    }, [open, current]);

    const toggle = (v: string) => setUps((list) => list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

    const save = async () => {
        if (!ups.length) return;
        setSaving(true);
        setError(null);
        const coords = await getCoords();
        if (scope === "nearby" && !coords) {
            setError("Turn on location so people nearby can see you. They only see a rough area.");
            setSaving(false);
            return;
        }
        try {
            await setFree({
                uid: user.uid,
                name: user.name,
                photo: user.photo,
                untilMs: options[until].ms,
                ups,
                place: place?.id ?? null,
                scope: place ? scope : "nearby",
                latitude: coords ? fuzzCoord(coords.lat) : null,
                longitude: coords ? fuzzCoord(coords.lng) : null,
            });
            onSaved(`You're free until ${clock(options[until].ms)}`);
            onClose();
        } catch (e) {
            console.error("Free status failed:", e);
            setError("Couldn't save. Check your connection and try again.");
        } finally {
            setSaving(false);
        }
    };

    const stop = async () => {
        setSaving(true);
        try {
            await clearFree(user.uid);
            onSaved("You're no longer shown as free");
            onClose();
        } catch {
            setError("Couldn't update. Try again.");
        } finally {
            setSaving(false);
        }
    };

    const cta = ups.length
        ? `Show I'm free for ${ups.slice(0, 2).join(" or ").toLowerCase()}${ups.length > 2 ? " and more" : ""}`
        : "Pick at least one thing";

    return (
        <Sheet open={open} onClose={onClose} label="Show you're free">
            <div className="px-5 pb-6 pt-3 md:px-6 md:pt-6">
                <div className="flex items-start gap-3">
                    <h2 className="flyer text-[32px] leading-none">{current ? "You're free" : "Show you're free"}</h2>
                    <button type="button" onClick={onClose} className={`${btn.text} -mt-2.5 ml-auto text-ink-2`}>Not now</button>
                </div>
                <p className="mt-2 text-[15px] leading-[1.45] text-ink-2">
                    {`${place ? "People in your building" : "People nearby"} see it until the time runs out. Anyone can invite you, or start a plan for everyone who's free.`}
                </p>

                <fieldset className="mt-5">
                    <legend className="text-[15px] font-bold">Free until</legend>
                    <div className="mt-2 grid grid-cols-4 gap-1.5">
                        {options.map((o, i) => (
                            <button key={o.label} type="button" aria-pressed={until === i} onClick={() => setUntil(i)}
                                    className={`h-11 rounded-md border text-[14px] font-semibold transition-colors ${until === i ? "border-ink bg-ink text-white" : "border-perf bg-sheet hover:border-ink"}`}>
                                {o.label}
                            </button>
                        ))}
                    </div>
                </fieldset>

                <fieldset className="mt-5">
                    <legend className="text-[15px] font-bold">Up for</legend>
                    <div className="mt-2 flex flex-wrap gap-2">
                        {FREE_FOR.map((f) => (
                            <button key={f} type="button" aria-pressed={ups.includes(f)} onClick={() => toggle(f)} className={chip(ups.includes(f))}>
                                {ups.includes(f) && <Icon name="check" size={16} strokeWidth={2.4} />}{f}
                            </button>
                        ))}
                    </div>
                </fieldset>

                {place && (
                    <fieldset className="mt-5">
                        <legend className="text-[15px] font-bold">Who sees it</legend>
                        <label className="mt-1 flex min-h-[44px] cursor-pointer items-center gap-3 text-[15px]">
                            <input type="radio" name="free-scope" checked={scope === "place"} onChange={() => setScope("place")} className="h-5 w-5 accent-action" />
                            People in {place.name}
                        </label>
                        <label className="flex min-h-[44px] cursor-pointer items-center gap-3 text-[15px]">
                            <input type="radio" name="free-scope" checked={scope === "nearby"} onChange={() => setScope("nearby")} className="h-5 w-5 accent-action" />
                            Everyone nearby
                        </label>
                    </fieldset>
                )}

                <p className="mt-3 flex items-start gap-2 text-[13px] leading-[1.4] text-ink-2">
                    <Icon name="lock" size={16} className="mt-px" />
                    Nobody sees where you are. You can switch it off anytime.
                </p>

                {error && <p role="alert" className="mt-4 rounded-lg bg-danger-soft px-4 py-3 text-[14px] text-danger">{error}</p>}

                <div className="sticky bottom-0 -mx-5 mt-5 bg-sheet px-5 pb-1 pt-3 md:-mx-6 md:px-6">
                    <button type="button" onClick={save} disabled={!ups.length || saving} className={`${btn.primary} w-full min-h-[54px] text-[17px]`}>
                        {saving && <Spinner />}{cta}
                    </button>
                    {current && (
                        <button type="button" onClick={stop} disabled={saving} className={`${btn.text} mt-1 w-full text-danger hover:text-danger`}>
                            Stop showing me as free
                        </button>
                    )}
                </div>
            </div>
        </Sheet>
    );
}
