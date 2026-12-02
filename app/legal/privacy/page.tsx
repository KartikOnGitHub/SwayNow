"use client";

import { useRouter } from "next/navigation";

export default function PrivacyPage() {
    const router = useRouter();

    return (
        <main className="min-h-dvh bg-ground text-ink">
            <header className="sticky top-0 z-10 flex items-center gap-3 border-b border-line bg-ground/95 px-3 py-2 backdrop-blur">
                <button onClick={() => router.back()} aria-label="Back" className="inline-flex h-11 w-11 items-center justify-center rounded-full text-ink hover:bg-ink/[0.06]"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg></button>
                <h1 className="text-[18px] font-bold">Privacy Policy</h1>
            </header>

            <div className="mx-auto max-w-2xl space-y-7 px-5 py-8 text-[16px] leading-[1.6] text-ink-2">

                <div>
                    <p className="text-[14px] text-ink-2">Last updated: December 2, 2026</p>
                </div>

                <Section title="1. Introduction">
                    Welcome to SwayNow. This Privacy Policy explains how we collect, use, and protect your personal information when you use our service. By using SwayNow, you agree to the collection and use of information in accordance with this policy.
                </Section>

                <Section title="2. Information We Collect">
                    <p className="mb-3">We collect the following information when you use SwayNow:</p>
                    <ul className="space-y-2 list-disc pl-5 marker:text-ink-2">
                        <li><strong className="text-ink">Account information:</strong> your first name, profile photo (if you sign in with Google) and email address. Your email is used only for signing in and is never shown to other users.</li>
                        <li><strong className="text-ink">Location data:</strong> your device location while you use the app, to show plans near you. When you post a plan or mark yourself as free, we store only a rounded location (a grid of roughly 300 metres), never your exact position.</li>
                        <li><strong className="text-ink">Content you create:</strong> plans, &quot;I&apos;m free&quot; statuses, messages, meeting spots you share in a chat, reviews, and the building you choose on your profile.</li>
                        <li><strong className="text-ink">Usage data:</strong> requests, accepts, rejects, blocks, reports, and meeting feedback.</li>
                    </ul>
                </Section>

                <Section title="3. How We Use Your Information">
                    <ul className="space-y-2 list-disc pl-5 marker:text-ink-2">
                        <li>To match you with nearby users and posts.</li>
                        <li>To enable real-time communication after a join request is accepted.</li>
                        <li>To display public profile information including your name, posts, and reviews.</li>
                        <li>To maintain a trust system based on user feedback.</li>
                        <li>To moderate content via reports and blocks.</li>
                    </ul>
                </Section>

                <Section title="4. Location Data">
                    SwayNow asks for your device location to show plans near you. Your exact position is never stored with plans or statuses: we round it to a grid of roughly 300 metres first. If you choose to add a map pin when sharing a meeting spot in a chat, that exact pin is visible only to the other person in that chat. You can turn off location access at any time in your browser settings.
                </Section>

                <Section title="5. Public Information">
                    The following information is visible to other signed-in SwayNow users. A plan you post can also be opened by anyone who has its link, so it can be shared to group chats:
                    <ul className="space-y-1 list-disc pl-5 mt-3 marker:text-ink-2">
                        <li>Your first name, profile photo, bio, interests, languages and building</li>
                        <li>Plans you create (text, times, number of spots, rough area, who is going)</li>
                        <li>Your &quot;I&apos;m free&quot; status while it is on</li>
                        <li>Reviews other users have written about you</li>
                        <li>Trust score (number of meetings, positive feedback count)</li>
                    </ul>
                </Section>

                <Section title="6. Data Storage">
                    Your data is stored using Google Firebase (Firestore Database) hosted on Google Cloud servers. We retain your data for as long as your account is active. Posts automatically expire and become hidden from feeds after their set duration but remain in our database for moderation purposes for up to 30 days.
                </Section>

                <Section title="7. Data Sharing">
                    We do not sell, trade, or rent your personal information to third parties. We may share data with:
                    <ul className="space-y-1 list-disc pl-5 mt-3 marker:text-ink-2">
                        <li><strong className="text-ink">Other users:</strong> as described in Section 5.</li>
                        <li><strong className="text-ink">Service providers:</strong> Google Firebase for authentication, database, and hosting.</li>
                        <li><strong className="text-ink">Legal authorities:</strong> if required by law or to investigate violations of our Terms.</li>
                    </ul>
                </Section>

                <Section title="8. Your Rights (GDPR)">
                    If you are in the European Economic Area, you have the right to:
                    <ul className="space-y-1 list-disc pl-5 mt-3 marker:text-ink-2">
                        <li>Access your personal data</li>
                        <li>Request correction or deletion of your data</li>
                        <li>Object to or restrict processing</li>
                        <li>Data portability</li>
                        <li>Withdraw consent at any time</li>
                        <li>Lodge a complaint with a supervisory authority</li>
                    </ul>
                    <p className="mt-3">To exercise these rights, contact us at the email below.</p>
                </Section>

                <Section title="9. Account Deletion">
                    You can delete your account at any time by contacting us. Upon deletion, your profile, posts, messages, and reviews will be permanently removed within 30 days. Some data may be retained where required by law or for security purposes (e.g. fraud prevention).
                </Section>

                <Section title="10. Children's Privacy">
                    SwayNow is not intended for users under 16 years of age. We do not knowingly collect personal information from children. If you believe a minor has created an account, please contact us immediately.
                </Section>

                <Section title="11. Cookies and Tracking">
                    We use essential cookies for authentication via Google Sign-In. We do not use advertising or tracking cookies.
                </Section>

                <Section title="12. Security">
                    We implement reasonable security measures including authentication, encrypted connections (HTTPS), and Firestore security rules. However, no method of transmission over the internet is 100% secure.
                </Section>

                <Section title="13. Changes to This Policy">
                    We may update this Privacy Policy from time to time. We will notify you of material changes by posting the new policy on this page and updating the &quot;Last updated&quot; date.
                </Section>

                <Section title="14. Contact">
                    For privacy questions or requests, contact us at:<br />
                    <a href="mailto:privacy@sway.app" className="font-semibold text-ink underline">privacy@sway.app</a>
                </Section>

                <div className="border-t border-line pt-6 text-[14px] text-ink-2">
                    By using SwayNow, you acknowledge that you have read and understood this Privacy Policy.
                </div>
            </div>
        </main>
    );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
    return (
        <section className="space-y-2">
            <h2 className="text-[19px] font-bold text-ink">{title}</h2>
            <div className="leading-[1.6] text-ink-2">{children}</div>
        </section>
    );
}