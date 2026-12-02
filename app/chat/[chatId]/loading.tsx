export default function Loading() {
    return (
        <main className="flex min-h-dvh items-center justify-center bg-ground">
            <span aria-hidden="true" className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-action border-t-transparent" />
        </main>
    );
}
