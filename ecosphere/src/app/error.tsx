"use client";

import Link from "next/link";
import { LeafLogo } from "@/components/art";

// Never show the error itself: messages and stacks can leak internals. The digest lets us find it in server logs.
export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="mx-auto flex min-h-screen w-full max-w-md flex-col items-center justify-center gap-4 px-6 text-center">
      <LeafLogo size={64} />
      <h1 className="text-2xl font-semibold">Something went wrong</h1>
      <p className="text-white/75">Your data is safe. Try again, or head back to the dashboard.</p>
      {error.digest && <p className="font-mono text-xs text-mute">Ref: {error.digest}</p>}
      <div className="mt-2 flex gap-3">
        <button onClick={reset} className="btn">Try again</button>
        <Link href="/home" className="btn-ghost">Dashboard</Link>
      </div>
    </div>
  );
}
