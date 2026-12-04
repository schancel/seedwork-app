import Link from "next/link";
import { Shell } from "@/components/ui";

export default function NotFound() {
  return (
    <Shell>
      <h1 className="font-serif text-3xl">This page is not here</h1>
      <p className="mt-2 text-ink/80">The church link may be incomplete.</p>
      <Link href="/" className="mt-6 inline-flex min-h-12 items-center font-semibold text-moss underline">
        Back to Seedwork
      </Link>
    </Shell>
  );
}
