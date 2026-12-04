import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Seedwork mentor",
  robots: { index: false, follow: false },
};

export default function MentorLayout({ children }: { children: ReactNode }) {
  return children;
}
