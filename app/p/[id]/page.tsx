import type { Metadata } from "next";
import { berlinRange, fetchPublicPlan, spotsText } from "@/lib/publicPlan";
import PlanView from "./PlanView";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
    const { id } = await params;
    const p = await fetchPublicPlan(id);
    if (!p) return { title: "Plan not found", robots: { index: false, follow: false } };
    const open = p.expiresAt > Date.now();
    const title = `${p.userName}: ${p.text}`.slice(0, 90);
    const description = open
        ? `${berlinRange(p)}. ${spotsText(p)} Open the link to join, no app download needed.`
        : "This plan has ended. See what's on near you now.";
    return {
        title,
        description,
        robots: { index: false, follow: false },
        alternates: { canonical: `/p/${id}` },
        openGraph: { type: "website", siteName: "SwayNow", title, description, url: `/p/${id}` },
        twitter: { card: "summary_large_image", title, description },
    };
}

export default async function PlanPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    const initial = await fetchPublicPlan(id);
    return <PlanView id={id} initial={initial} />;
}
