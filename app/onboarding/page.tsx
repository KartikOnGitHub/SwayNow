import { redirect } from "next/navigation";

// Profile setup happens inside the app the first time someone signs in.
export default function OnboardingPage() {
    redirect("/app");
}
