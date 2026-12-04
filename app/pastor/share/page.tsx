"use client";

import { Button, Flow, Loading } from "@/components/ui";
import { whatsAppLink } from "@/lib/format";
import { churchOf, useSeedwork } from "@/lib/store";
import { useEffect, useState } from "react";
import QRCode from "qrcode";

export default function SharePage() {
  const app = useSeedwork();
  const profile = app.profile;
  const bucket = churchOf(app.churches, profile?.churchId);
  const [url, setUrl] = useState("");
  const [qr, setQr] = useState("");

  useEffect(() => {
    if (!profile) return;
    const link = `${window.location.origin}/c/${profile.churchId}`;
    setUrl(link);
    void QRCode.toDataURL(link, { margin: 1, width: 280, color: { dark: "#1A2E24", light: "#FFFBF4" } }).then(setQr);
  }, [profile]);

  if (!app.ready) return <Loading />;
  if (!profile || !bucket) {
    return (
      <Flow step={0} back="/pastor">
        <h1 className="font-serif text-4xl">No church yet.</h1>
      </Flow>
    );
  }

  return (
    <Flow step={0} back="/pastor">
      <h1 className="font-serif text-4xl leading-tight">Share the link</h1>
      <p className="mt-4 text-lg">They can write without giving a name.</p>
      {qr ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={qr} alt="QR code for the listening page" className="mx-auto mt-8 w-48 rounded-2xl border border-line" />
      ) : null}
      <div className="mt-auto pt-8">
        <a className="inline-flex min-h-14 w-full items-center justify-center rounded-2xl bg-moss font-semibold text-paper" href={whatsAppLink(`${bucket.churchName} is listening: ${url}`)}>
          Share to WhatsApp
        </a>
        <Button
          variant="ghost"
          className="mt-3 w-full"
          onClick={() => {
            void navigator.clipboard.writeText(url);
          }}
        >
          Copy link
        </Button>
      </div>
    </Flow>
  );
}
