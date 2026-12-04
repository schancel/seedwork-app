import Link from "next/link";
import { Shell } from "@/components/ui";
import { getT } from "@/lib/i18n/server";

export default async function NotFound() {
  const t = await getT();
  return (
    <Shell>
      <h1 className="font-serif text-3xl">{t("notFound.title")}</h1>
      <p className="mt-2 text-ink/80">{t("notFound.line")}</p>
      <Link href="/" className="mt-6 inline-flex min-h-12 items-center font-semibold text-moss underline">
        {t("notFound.back")}
      </Link>
    </Shell>
  );
}
