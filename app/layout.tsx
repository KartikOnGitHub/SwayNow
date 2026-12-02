import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";

// Archivo, one variable file with weight and width axes.
// The condensed width is used for plan text and headlines.
const archivo = localFont({
    src: "./fonts/archivo-variable.woff2",
    variable: "--font-archivo",
    weight: "100 900",
    display: "swap",
    declarations: [{ prop: "font-stretch", value: "62% 125%" }],
});

const SITE_URL = "https://swaynow.eu";
const DESCRIPTION =
    "Post what you're doing in the next few hours. People nearby can join you. Free, for students, newcomers and anyone who'd rather go do the thing.";

export const metadata: Metadata = {
    metadataBase: new URL(SITE_URL),
    title: {
        default: "SwayNow: your friends are busy, someone nearby isn't",
        template: "%s · SwayNow",
    },
    description: DESCRIPTION,
    keywords: [
        "SwayNow", "meet people nearby", "spontaneous plans", "student dorm Berlin",
        "make friends in Berlin", "meet people in Berlin", "things to do tonight",
        "find someone to join", "new in Berlin",
    ],
    applicationName: "SwayNow",
    category: "social networking",
    formatDetection: { email: false, address: false, telephone: false },
    alternates: { canonical: SITE_URL },
    openGraph: {
        type: "website",
        siteName: "SwayNow",
        title: "SwayNow: your friends are busy, someone nearby isn't",
        description: DESCRIPTION,
        url: SITE_URL,
        locale: "en_GB",
        images: [{ url: "/og-image.png", width: 1200, height: 630, alt: "SwayNow" }],
    },
    twitter: {
        card: "summary_large_image",
        title: "SwayNow: your friends are busy, someone nearby isn't",
        description: DESCRIPTION,
        images: ["/og-image.png"],
    },
    robots: { index: true, follow: true },
    icons: {
        icon: [
            { url: "/favicon.ico", sizes: "any" },
            { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
            { url: "/icon-512.png", sizes: "512x512", type: "image/png" },
        ],
        apple: [{ url: "/apple-icon.png", sizes: "180x180", type: "image/png" }],
    },
    manifest: "/manifest.json",
    appleWebApp: { capable: true, title: "SwayNow", statusBarStyle: "default" },
};

export const viewport: Viewport = {
    themeColor: "#4F7FFF",
    width: "device-width",
    initialScale: 1,
    viewportFit: "cover",
    colorScheme: "light",
};

const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
        {
            "@type": "WebApplication",
            "@id": `${SITE_URL}/#app`,
            name: "SwayNow",
            url: SITE_URL,
            description: DESCRIPTION,
            applicationCategory: "SocialNetworkingApplication",
            operatingSystem: "Any",
            offers: { "@type": "Offer", price: "0", priceCurrency: "EUR" },
        },
        {
            "@type": "WebSite",
            "@id": `${SITE_URL}/#website`,
            url: SITE_URL,
            name: "SwayNow",
        },
    ],
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
    return (
        <html lang="en" className={`${archivo.variable} antialiased`}>
            <head>
                <script
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
                />
            </head>
            <body suppressHydrationWarning className="min-h-dvh bg-ground text-ink font-sans">
                {children}
            </body>
        </html>
    );
}
