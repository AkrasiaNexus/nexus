import Link from "next/link";
import { LeafLogo } from "@/components/art";

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-screen w-full max-w-md flex-col items-center justify-center gap-4 px-6 text-center">
      <LeafLogo size={64} />
      <h1 className="text-2xl font-semibold">This page doesn&apos;t exist</h1>
      <p className="text-white/75">The link may be old, or the page was moved.</p>
      <Link href="/home" className="btn mt-2">Back to dashboard</Link>
    </div>
  );
}
