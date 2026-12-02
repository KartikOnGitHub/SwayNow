import Link from "next/link";
import { Logo } from "./components/ui";

// The public homepage. Static, no sign-in, fast on a phone.

export default function LandingPage() {
    return (
        <div className="bg-ground text-ink">
            {/* ── Hero: the blue wall ─────────────────────── */}
            <header className="relative overflow-hidden bg-brand text-white">
                <nav aria-label="Main" className="mx-auto flex max-w-6xl items-center gap-6 px-5 py-5 md:px-8">
                    <Link href="/" className="flex items-center gap-2.5 text-white no-underline">
                        <Logo size={36} outlined />
                        <span className="text-[20px] font-extrabold">SwayNow</span>
                    </Link>
                    <a href="#how" className="ml-auto hidden text-[15px] font-semibold text-navy no-underline hover:underline md:block">How it works</a>
                    <a href="#safety" className="hidden text-[15px] font-semibold text-navy no-underline hover:underline md:block">Safety</a>
                    <Link href="/app" className="ml-auto inline-flex min-h-[44px] items-center rounded-lg bg-white px-4 text-[15px] font-bold text-navy no-underline hover:bg-white/90 md:ml-0">Open SwayNow</Link>
                </nav>

                <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 pb-20 pt-8 md:px-8 lg:grid-cols-[1.1fr_1fr] lg:pb-28 lg:pt-14">
                    <div>
                        <h1 className="flyer text-[52px] leading-[0.95] sm:text-[68px] lg:text-[88px]">Your friends are busy. Someone nearby isn&apos;t.</h1>
                        <p className="mt-6 max-w-[34rem] text-[18px] font-medium leading-[1.5] text-navy md:text-[20px]">
                            Post what you&apos;re doing in the next few hours. People close by ask to join, you say yes, you meet.
                            Badminton at nine, a supermarket run, a walk. Anything.
                        </p>
                        <div className="mt-8 flex flex-wrap items-center gap-3">
                            <Link href="/app" className="inline-flex min-h-[54px] items-center rounded-lg bg-white px-6 text-[17px] font-bold text-navy no-underline hover:bg-white/90">Open SwayNow</Link>
                            <a href="#how" className="inline-flex min-h-[54px] items-center px-3 text-[17px] font-semibold text-navy underline underline-offset-4">See how it works</a>
                        </div>
                        <p className="mt-5 text-[15px] font-medium text-navy">Free. Works in your browser, no app store needed.</p>
                    </div>

                    <div aria-hidden="true" className="relative mx-auto h-[430px] w-full max-w-[420px] sm:h-[460px]">
                        <Note className="absolute left-0 top-0 w-[300px] -rotate-3 sm:w-[330px]" name="Leon" tint="#D9E3FF" when="in 25 min" where="350 m away"
                              text="Badminton at the dorm gym, need two more" strips={[{ taken: "Jonas" }, { join: true }, {}, {}]} />
                        <Note className="absolute bottom-0 right-0 w-[290px] rotate-2 sm:w-[310px]" name="Aylin" tint="#DDF0E2" when="Now" live where="200 m away"
                              text="Supermarket run, then tea in the kitchen" strips={[{ join: true }, {}]} />
                    </div>
                </div>
            </header>

            <main>
                {/* ── How it works ───────────────────────────── */}
                <section id="how" aria-labelledby="how-title" className="mx-auto max-w-6xl px-5 py-20 md:px-8 lg:py-28">
                    <h2 id="how-title" className="flyer max-w-3xl text-[44px] leading-none md:text-[60px]">Like the notes on a lamppost, but for right now</h2>
                    <p className="mt-5 max-w-2xl text-[18px] leading-[1.55] text-ink-2">
                        Every plan is a note with tear-off strips. One strip per spot. When someone joins, their strip comes off and you see who&apos;s going.
                    </p>
                    <ol className="mt-12 grid gap-8 md:grid-cols-3">
                        {[
                            { t: "Post what you're doing", b: "Say what, when, and how many people can come. Your plan shows as a rough area, never your exact spot." },
                            { t: "People nearby ask to join", b: "They tap “I'm in”. You see their profile and track record, then say yes or not this time." },
                            { t: "Meet up", b: "You get a private chat to agree on the exact spot. The plan disappears when it's over." },
                        ].map((s, i) => (
                            <li key={s.t} className="paper">
                                <div className="rounded-t-[4px] bg-sheet p-6">
                                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-ink text-[16px] font-bold text-white">{i + 1}</span>
                                    <h3 className="mt-4 text-[22px] font-bold leading-tight">{s.t}</h3>
                                    <p className="mt-2 text-[16px] leading-[1.5] text-ink-2">{s.b}</p>
                                </div>
                                <div aria-hidden="true" className="flex h-9 gap-0.5">
                                    {Array.from({ length: 4 }).map((_, k) => (
                                        k === i ? <div key={k} className="relative flex-1"><div className="torn absolute inset-x-0 top-0 h-2 bg-sheet" /></div>
                                            : <div key={k} className="flex-1 rounded-b-[3px] border-t-2 border-dashed border-perf bg-sheet" />
                                    ))}
                                </div>
                            </li>
                        ))}
                    </ol>
                </section>

                {/* ── One building at a time ─────────────────── */}
                <section aria-labelledby="board-title" className="border-y border-line bg-sheet">
                    <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 py-20 md:px-8 lg:grid-cols-2 lg:py-24">
                        <div>
                            <h2 id="board-title" className="flyer text-[44px] leading-none md:text-[56px]">Your building has its own board</h2>
                            <p className="mt-5 text-[18px] leading-[1.55] text-ink-2">
                                Pick where you live and you&apos;ll see plans from your neighbours first, even when you&apos;re out.
                                No plan in mind? Tap “I&apos;m free” and say what you&apos;re up for. Someone will start one.
                            </p>
                            <Link href="/app" className="mt-7 inline-flex min-h-[52px] items-center rounded-lg bg-action px-6 text-[17px] font-bold text-white no-underline hover:bg-action-deep">See your board</Link>
                        </div>
                        <div aria-hidden="true" className="rounded-md bg-ground p-6">
                            <p className="flyer text-[34px] leading-none">Sewanstraße tonight</p>
                            <p className="mt-2 text-[15px] text-ink-2">3 plans in the building.</p>
                            <p className="mt-6 text-[15px] font-bold">Free right now</p>
                            <div className="mt-3 flex gap-4">
                                {[["A", "#DDF0E2", "Food"], ["T", "#FFE0D2", "Walk"], ["M", "#EEE2FB", "Anything"], ["R", "#D9E3FF", "Study"]].map(([l, c, u]) => (
                                    <div key={l} className="flex w-14 flex-col items-center gap-1.5">
                                        <span className="flex h-12 w-12 items-center justify-center rounded-full text-[18px] font-bold ring-[2.5px] ring-live ring-offset-2 ring-offset-ground" style={{ background: c }}>{l}</span>
                                        <span className="text-[12px] text-ink-2">{u}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </section>

                {/* ── Safety: house rules ────────────────────── */}
                <section id="safety" aria-labelledby="safety-title" className="mx-auto max-w-6xl px-5 py-20 md:px-8 lg:py-28">
                    <div className="grid gap-12 lg:grid-cols-[1fr_1.2fr]">
                        <div>
                            <h2 id="safety-title" className="flyer text-[44px] leading-none md:text-[56px]">Built so meeting a stranger feels normal</h2>
                            <p className="mt-5 text-[18px] leading-[1.55] text-ink-2">You always decide who comes. And you can see who you&apos;re meeting before you go.</p>
                        </div>
                        <ul className="paper flex flex-col rounded-[4px] bg-sheet">
                            {[
                                ["First names only", "Your email and full name are never shown."],
                                ["The exact spot comes after a yes", "Plans show a rough area. You share where to meet in a private chat."],
                                ["A track record you can check", "See how many people someone has met and how many would meet them again."],
                                ["Report or block in two taps", "Every report is read by a person. Blocked people can't see your plans or message you."],
                                ["Plans don't stick around", "A plan disappears a few hours after it starts."],
                            ].map(([t, b]) => (
                                <li key={t} className="flex gap-4 border-b border-hair p-5 last:border-0">
                                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#2F5FE0" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="mt-0.5 shrink-0"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
                                    <span>
                                        <span className="block text-[17px] font-bold">{t}</span>
                                        <span className="mt-0.5 block text-[15px] leading-[1.5] text-ink-2">{b}</span>
                                    </span>
                                </li>
                            ))}
                        </ul>
                    </div>
                </section>

                {/* ── Questions ─────────────────────────────── */}
                <section aria-labelledby="faq-title" className="mx-auto max-w-3xl px-5 pb-24 md:px-8">
                    <h2 id="faq-title" className="text-[28px] font-bold">Questions</h2>
                    <div className="mt-5 divide-y divide-line border-y border-line">
                        {[
                            ["Is it free?", "Yes. No ads, and we don't sell your data."],
                            ["Do I need to download an app?", "No. It runs in your browser. On your phone you can add it to your home screen, and it opens like any other app."],
                            ["Who can see where I am?", "Nobody sees your exact location. Plans show a rough area about the size of a few streets, and the distance from the person looking."],
                            ["What if nobody's around?", "Mark yourself as free, or post something small like a coffee. Boards fill up fastest when a few neighbours start using it together, so send it to your building's group chat."],
                            ["Who is it for?", "It started with students and people new to Berlin. Anyone who would rather go do the thing than scroll alone is welcome."],
                        ].map(([q, a]) => (
                            <details key={q} className="group py-1">
                                <summary className="flex min-h-[56px] cursor-pointer list-none items-center gap-4 text-[17px] font-semibold">
                                    <span className="flex-1">{q}</span>
                                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true" className="shrink-0 transition-transform group-open:rotate-45"><path d="M12 5v14M5 12h14" /></svg>
                                </summary>
                                <p className="pb-5 text-[16px] leading-[1.55] text-ink-2">{a}</p>
                            </details>
                        ))}
                    </div>
                </section>

                {/* ── Last call ─────────────────────────────── */}
                <section className="bg-brand text-white">
                    <div className="mx-auto flex max-w-6xl flex-col items-start gap-6 px-5 py-16 md:flex-row md:items-center md:px-8">
                        <p className="flyer flex-1 text-[48px] leading-none md:text-[64px]">Right plans. Right now.</p>
                        <Link href="/app" className="inline-flex min-h-[54px] items-center rounded-lg bg-white px-6 text-[17px] font-bold text-navy no-underline hover:bg-white/90">Open SwayNow</Link>
                    </div>
                </section>
            </main>

            <footer className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-3 px-5 py-8 text-[14px] text-ink-2 md:px-8">
                <span className="flex items-center gap-2 font-bold text-ink"><Logo size={24} />SwayNow</span>
                <span>Made in Berlin.</span>
                <Link href="/legal/privacy" className="ml-auto text-ink-2 hover:text-ink">Privacy</Link>
                <Link href="/legal/terms" className="text-ink-2 hover:text-ink">Terms</Link>
            </footer>
        </div>
    );
}

// A static plan note for the hero.
function Note({ className, name, tint, when, live, where, text, strips }: {
    className: string; name: string; tint: string; when: string; live?: boolean; where: string; text: string;
    strips: { taken?: string; join?: boolean }[];
}) {
    return (
        <div className={`paper text-ink ${className}`}>
            <div className="rounded-t-[4px] bg-sheet p-4">
                <div className="flex items-center gap-2.5">
                    <span className="flex h-10 w-10 items-center justify-center rounded-full text-[16px] font-bold" style={{ background: tint }}>{name[0]}</span>
                    <span className="text-[16px] font-bold">{name}</span>
                    <span className="ml-auto flex flex-col items-end">
                        <span className="flex items-center gap-1.5 text-[14px] font-bold">{live && <span className="h-2 w-2 rounded-full bg-live" />}{when}</span>
                        <span className="text-[13px] text-ink-2">{where}</span>
                    </span>
                </div>
                <p className="flyer mt-3 text-[27px] leading-[1.04]">{text}</p>
            </div>
            <div className="flex h-[52px] gap-0.5">
                {strips.map((s, i) => s.taken ? (
                    <div key={i} className="relative flex flex-1 items-center justify-center gap-1.5 pt-2">
                        <div className="torn absolute inset-x-0 top-0 h-2 bg-sheet" />
                        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#FFE0D2] text-[11px] font-bold">{s.taken[0]}</span>
                        <span className="text-[13px] font-semibold text-navy">{s.taken}</span>
                    </div>
                ) : s.join ? (
                    <div key={i} className="flex flex-[1.3] items-center justify-center rounded-b-[3px] border-t-2 border-dashed border-perf bg-action text-[16px] font-bold text-white">I&apos;m in</div>
                ) : (
                    <div key={i} className="flex flex-1 items-center justify-center rounded-b-[3px] border-t-2 border-dashed border-perf bg-sheet text-[13px] text-ink-2">Open</div>
                ))}
            </div>
        </div>
    );
}
