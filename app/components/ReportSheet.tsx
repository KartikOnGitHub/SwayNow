"use client";

import { useState } from "react";
import type { ReportReason } from "@/lib/requests";
import { Sheet, Spinner, btn } from "./ui";

const REASONS: { value: ReportReason; label: string }[] = [
    { value: "harassment", label: "Harassment or threats" },
    { value: "inappropriate", label: "Inappropriate or sexual" },
    { value: "spam", label: "Spam or selling something" },
    { value: "other", label: "Something else" },
];

export default function ReportSheet({
    open, name, onClose, onSubmit,
}: { open: boolean; name: string; onClose: () => void; onSubmit: (reason: ReportReason) => Promise<void> }) {
    const [reason, setReason] = useState<ReportReason>("harassment");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const submit = async () => {
        setBusy(true);
        setError(null);
        try {
            await onSubmit(reason);
            onClose();
        } catch {
            setError("Couldn't send the report. Try again.");
        } finally {
            setBusy(false);
        }
    };

    return (
        <Sheet open={open} onClose={onClose} label={`Report ${name}`}>
            <div className="px-5 pb-6 pt-3 md:px-6 md:pt-6">
                <h2 className="text-[20px] font-bold">Report {name}</h2>
                <p className="mt-1.5 text-[15px] leading-[1.45] text-ink-2">Reports are private. {name} won&apos;t know who sent it. We review every report.</p>
                <fieldset className="mt-4 overflow-hidden rounded-lg border border-hair">
                    <legend className="sr-only">Reason</legend>
                    {REASONS.map((r) => (
                        <label key={r.value} className="flex min-h-[48px] cursor-pointer items-center gap-3 border-b border-hair px-4 text-[15px] last:border-0">
                            <input type="radio" name="report-reason" checked={reason === r.value} onChange={() => setReason(r.value)} className="h-5 w-5 accent-action" />
                            {r.label}
                        </label>
                    ))}
                </fieldset>
                {error && <p role="alert" className="mt-3 text-[14px] text-danger">{error}</p>}
                <div className="mt-5 flex gap-2">
                    <button type="button" onClick={onClose} className={`${btn.quiet} flex-1`}>Cancel</button>
                    <button type="button" onClick={submit} disabled={busy} className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-lg bg-danger px-4 text-[15px] font-bold text-white hover:opacity-90 disabled:opacity-60">
                        {busy && <Spinner />}Send report
                    </button>
                </div>
                <p className="mt-4 text-[13px] leading-[1.45] text-ink-2">If someone is in danger, call 112.</p>
            </div>
        </Sheet>
    );
}
