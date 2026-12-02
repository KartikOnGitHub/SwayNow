import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { berlinRange, fetchPublicPlan, spotsText } from "@/lib/publicPlan";

export const alt = "A plan on SwayNow";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const BLUE = "#4F7FFF";
const INK = "#141B3C";
const NAVY = "#0E1A4F";
const PERF = "#C3C7D1";

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
    const { id } = await params;
    const [plan, bold, semi] = await Promise.all([
        fetchPublicPlan(id),
        readFile(join(process.cwd(), "assets/fonts/ArchivoNarrow-Bold.woff")),
        readFile(join(process.cwd(), "assets/fonts/ArchivoNarrow-SemiBold.woff")),
    ]);

    const open = !!plan && plan.expiresAt > Date.now();
    const name = plan?.userName ?? "Someone";
    const text = plan ? (plan.text.length > 95 ? `${plan.text.slice(0, 92).trimEnd()}…` : plan.text) : "Plans with people nearby, in the next few hours";
    const when = plan ? berlinRange(plan) : "";
    const strips = plan?.spots != null ? Math.min(Math.max(plan.spots, 2), 6) : 5;
    const taken = plan ? Math.min(plan.goingCount, strips - 1) : 1;
    const fontSize = text.length > 70 ? 58 : text.length > 40 ? 66 : 76;

    return new ImageResponse(
        (
            <div style={{ width: "100%", height: "100%", display: "flex", background: BLUE, padding: "56px 64px", fontFamily: "Archivo Narrow" }}>
                <div style={{ display: "flex", flexDirection: "column", width: 700 }}>
                    <div style={{ display: "flex", alignItems: "center" }}>
                        <svg width="52" height="52" viewBox="0 0 36 36">
                            <rect x="1" y="1" width="34" height="34" rx="9.5" fill={BLUE} stroke="#FFFFFF" strokeWidth="2" />
                            <path d="M18 7.5c-4.4 0-8 3.5-8 7.9 0 5.9 8 13.1 8 13.1s8-7.2 8-13.1c0-4.4-3.6-7.9-8-7.9z" fill="#FFFFFF" />
                            <circle cx="18" cy="15.3" r="3" fill={BLUE} />
                        </svg>
                        <span style={{ marginLeft: 16, fontSize: 36, fontWeight: 700, color: "#FFFFFF" }}>SwayNow</span>
                    </div>

                    <div style={{ display: "flex", flexDirection: "column", marginTop: 34, transform: "rotate(-1.2deg)" }}>
                        <div style={{ display: "flex", flexDirection: "column", background: "#FFFFFF", borderRadius: "6px 6px 0 0", padding: "30px 34px 30px" }}>
                            <div style={{ display: "flex", alignItems: "center" }}>
                                <div style={{ width: 56, height: 56, borderRadius: 28, background: "#D9E3FF", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 28, fontWeight: 700, color: INK }}>
                                    {name.charAt(0).toUpperCase()}
                                </div>
                                <span style={{ marginLeft: 16, fontSize: 34, fontWeight: 700, color: INK }}>{name}</span>
                                <span style={{ marginLeft: "auto", fontSize: 28, fontWeight: 600, color: INK }}>{when}</span>
                            </div>
                            <div style={{ marginTop: 22, fontSize, lineHeight: 1.02, fontWeight: 700, color: INK }}>{text}</div>
                        </div>
                        <div style={{ display: "flex", height: 84 }}>
                            {Array.from({ length: strips }).map((_, i) => (
                                i < taken ? (
                                    <div key={i} style={{ flex: 1, marginLeft: i ? 3 : 0, display: "flex", flexDirection: "column" }}>
                                        <div style={{ height: 10, background: "#FFFFFF" }} />
                                    </div>
                                ) : (
                                    <div key={i} style={{ flex: 1, marginLeft: i ? 3 : 0, background: "#FFFFFF", borderTop: `3px dashed ${PERF}`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 24, fontWeight: 700, color: "#2F5FE0" }}>
                                        swaynow.eu
                                    </div>
                                )
                            ))}
                        </div>
                    </div>
                </div>

                <div style={{ display: "flex", flexDirection: "column", justifyContent: "flex-end", marginLeft: 56, flex: 1, paddingBottom: 12 }}>
                    <span style={{ fontSize: 96, lineHeight: 0.95, fontWeight: 700, color: "#FFFFFF" }}>{open ? "Who's in?" : "It's over"}</span>
                    <span style={{ marginTop: 22, fontSize: 32, lineHeight: 1.2, fontWeight: 600, color: NAVY }}>
                        {plan ? (open ? spotsText(plan) : "See what's on now") : "Right plans, right now"}
                    </span>
                    <span style={{ marginTop: 8, fontSize: 32, lineHeight: 1.2, fontWeight: 600, color: NAVY }}>
                        {open ? "Tap the link to join" : "swaynow.eu"}
                    </span>
                </div>
            </div>
        ),
        {
            ...size,
            fonts: [
                { name: "Archivo Narrow", data: bold, weight: 700, style: "normal" },
                { name: "Archivo Narrow", data: semi, weight: 600, style: "normal" },
            ],
        },
    );
}
