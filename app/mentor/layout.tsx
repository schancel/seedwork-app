import type { Metadata } from "next";
import type { ReactNode } from "react";
import { getT } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT();
  return {
    title: t("mentor.meta.title"),
    robots: { index: false, follow: false },
  };
}

export default function MentorLayout({ children }: { children: ReactNode }) {
  return children;
}
