import {
    doc, getDoc, setDoc, serverTimestamp, deleteField, Timestamp,
} from "firebase/firestore";
import { db } from "./firebase";

// ── Types ──────────────────────────────────────────────────
export type Gender = "male" | "female" | "non-binary" | "prefer not to say";

export interface UserProfile {
    uid: string;
    displayName: string;
    email?: string;                // No longer stored (kept private)
    photoURL: string | null;       // From Google account
    age: number | null;
    gender: Gender | null;
    languages: string[];
    interests: string[];
    bio: string;
    home?: string | null;          // building id from lib/places, or null
    createdAt?: Timestamp | null;
    onboardedAt: Timestamp | null;
    updatedAt: Timestamp | null;
    banned?: boolean;
    bannedReason?: string;
}

export const INTEREST_OPTIONS = [
    "Coffee", "Food", "Cooking", "Drinks", "Walks", "Running", "Gym", "Football",
    "Basketball", "Badminton", "Climbing", "Cycling", "Yoga", "Dancing", "Board games",
    "Gaming", "Music", "Concerts", "Techno", "Movies", "Photography", "Art", "Reading",
    "Studying", "Languages", "Travel", "Tech", "Startups", "Nature", "Animals",
];

/** Older profiles stored interests with an emoji in front ("☕ Coffee"). */
export function cleanLabel(s: string): string {
    return s.replace(/^[^\p{L}\p{N}]+/u, "").trim();
}

export const LANGUAGE_OPTIONS = [
    "English","German","French","Spanish","Italian","Portuguese","Dutch",
    "Russian","Polish","Turkish","Arabic","Hebrew","Hindi","Punjabi","Urdu",
    "Bengali","Tamil","Telugu","Mandarin","Cantonese","Japanese","Korean",
    "Vietnamese","Thai","Indonesian","Filipino","Swahili","Greek","Czech",
    "Swedish","Norwegian","Danish","Finnish","Romanian","Hungarian","Ukrainian",
];

export const GENDERS: Gender[] = ["male","female","non-binary","prefer not to say"];

// ── Firestore ────────────────────────────────────────────

export async function getUserProfile(uid: string): Promise<UserProfile | null> {
    const snap = await getDoc(doc(db, "users", uid));
    if (!snap.exists()) return null;
    return { uid, ...snap.data() } as UserProfile;
}

// Fields a user may never write to their own profile. Email stays private
// (it would be readable by every signed-in user), ban fields are admin-only.
function publicFields(profile: Partial<UserProfile> & { uid: string }) {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { email, ...rest } = profile;
    const clean: Record<string, unknown> = { ...rest };
    delete clean.banned;
    delete clean.bannedReason;
    delete clean.bannedAt;
    return clean;
}

export async function saveUserProfile(profile: Partial<UserProfile> & { uid: string }): Promise<void> {
    const ref = doc(db, "users", profile.uid);
    await setDoc(ref, {
        ...publicFields(profile),
        email: deleteField(),
        updatedAt: serverTimestamp(),
    }, { merge: true });
}

export async function completeOnboarding(profile: Partial<UserProfile> & { uid: string }): Promise<void> {
    const docRef = doc(db, "users", profile.uid);
    await setDoc(docRef, {
        ...publicFields(profile),
        email: deleteField(),
        onboardedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
    }, { merge: true });
}
