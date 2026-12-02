import { redirect } from "next/navigation";

// Join requests now live under "My plans". Old notification links still land here.
export default function RequestsPage() {
    redirect("/plans");
}
