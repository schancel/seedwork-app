import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { cookies } from "next/headers";
import { I18nProvider, LanguagePicker } from "@/lib/i18n/client";
import { isAvailable, LANG_COOKIE } from "@/lib/i18n";
import { getLocale } from "@/lib/i18n/server";
import "./globals.css";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Seedwork",
  description: "A pastor and a congregation, passing one seed of care back and forth.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#F6F1E8",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = await getLocale();
  const fromCookie = isAvailable((await cookies()).get(LANG_COOKIE)?.value);
  return (
    <html lang={locale}>
      <body className={inter.className}>
        <I18nProvider initial={locale} fromCookie={fromCookie}>
          {children}
          {/* Every page: the language row. Bottom padding clears the neighbour tab bar. */}
          <footer className="bg-sand px-4 pb-24 pt-2">
            <LanguagePicker />
          </footer>
        </I18nProvider>
      </body>
    </html>
  );
}
