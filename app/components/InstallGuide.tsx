"use client";

import { useEffect, useState } from "react";
import { Icon, Sheet, btn } from "./ui";

type Platform = "ios-safari" | "ios-other" | "android-chrome" | "android-samsung" | "android-firefox" | "android-other" | "desktop";

function detectPlatform(): Platform {
    const ua = window.navigator.userAgent;
    const isIOS = /iPhone|iPad|iPod/.test(ua);
    const isAndroid = /Android/.test(ua);
    if (isIOS && /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS|Instagram|FBAN|FBAV/.test(ua)) return "ios-safari";
    if (isIOS) return "ios-other";
    if (isAndroid && /SamsungBrowser/.test(ua)) return "android-samsung";
    if (isAndroid && /Firefox/.test(ua)) return "android-firefox";
    if (isAndroid && /Chrome/.test(ua)) return "android-chrome";
    if (isAndroid) return "android-other";
    return "desktop";
}

export function isStandalone(): boolean {
    if (typeof window === "undefined") return false;
    return window.matchMedia("(display-mode: standalone)").matches
        || (window.navigator as { standalone?: boolean }).standalone === true;
}

const STEPS: Record<Platform, { title: string; steps: string[] }> = {
    "ios-safari": {
        title: "Add SwayNow to your home screen",
        steps: [
            "Tap the Share button at the bottom of Safari (the square with an arrow).",
            "Scroll down and tap “Add to Home Screen”.",
            "Tap “Add”. SwayNow now opens like an app.",
        ],
    },
    "ios-other": {
        title: "Open SwayNow in Safari first",
        steps: [
            "On iPhone, only Safari can add apps to the home screen.",
            "Open swaynow.eu in Safari.",
            "Tap Share, then “Add to Home Screen”.",
        ],
    },
    "android-chrome": {
        title: "Add SwayNow to your home screen",
        steps: [
            "Tap the three dots in the top right of Chrome.",
            "Tap “Add to Home screen” or “Install app”.",
            "Tap “Add”. SwayNow now opens like an app.",
        ],
    },
    "android-samsung": {
        title: "Add SwayNow to your home screen",
        steps: [
            "Tap the menu (three lines) at the bottom of Samsung Internet.",
            "Tap “Add page to”, then “Home screen”.",
            "Tap “Add”.",
        ],
    },
    "android-firefox": {
        title: "Add SwayNow to your home screen",
        steps: [
            "Tap the three dots in Firefox.",
            "Tap “Install”.",
            "Tap “Add”.",
        ],
    },
    "android-other": {
        title: "Add SwayNow to your home screen",
        steps: [
            "Open your browser's menu.",
            "Look for “Add to Home screen” or “Install app”.",
            "Tap “Add”.",
        ],
    },
    desktop: {
        title: "SwayNow on your phone",
        steps: [
            "Open swaynow.eu on your phone.",
            "Add it to your home screen from the browser menu.",
            "It opens like an app, no app store needed.",
        ],
    },
};

/** Shows once, a little after someone first signs in on a phone. */
export function useFirstRunInstallPrompt(enabled: boolean): [boolean, () => void] {
    const [show, setShow] = useState(false);
    useEffect(() => {
        if (!enabled || isStandalone()) return;
        try {
            if (localStorage.getItem("swaynow_install_seen")) return;
            if (detectPlatform() === "desktop") return;
            localStorage.setItem("swaynow_install_seen", "1");
        } catch {
            return;
        }
        // Wait until nothing else is open, so it never covers a sheet the person is using.
        let t: ReturnType<typeof setTimeout>;
        const tryShow = () => {
            if (document.querySelector('[role="dialog"][aria-modal="true"]')) t = setTimeout(tryShow, 3000);
            else setShow(true);
        };
        t = setTimeout(tryShow, 4000);
        return () => clearTimeout(t);
    }, [enabled]);
    return [show, () => setShow(false)];
}

export default function InstallGuide({ open, onClose }: { open: boolean; onClose: () => void }) {
    const [platform, setPlatform] = useState<Platform>("desktop");
    useEffect(() => { if (open) setPlatform(detectPlatform()); }, [open]);
    const info = STEPS[platform];

    return (
        <Sheet open={open} onClose={onClose} label={info.title}>
            <div className="px-5 pb-6 pt-3 md:px-6 md:pt-6">
                <div className="flex items-center gap-3">
                    <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-action-soft text-action"><Icon name="phone" /></span>
                    <h2 className="text-[20px] font-bold leading-tight">{info.title}</h2>
                </div>
                <p className="mt-3 text-[15px] leading-[1.45] text-ink-2">No app store needed. It opens full screen, like any other app.</p>
                <ol className="mt-4 flex flex-col gap-3">
                    {info.steps.map((s, i) => (
                        <li key={s} className="flex gap-3 text-[15px] leading-[1.45]">
                            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-ink text-[13px] font-bold text-white">{i + 1}</span>
                            <span className="pt-0.5">{s}</span>
                        </li>
                    ))}
                </ol>
                <button type="button" onClick={onClose} className={`${btn.primary} mt-6 w-full`}>Got it</button>
            </div>
        </Sheet>
    );
}
