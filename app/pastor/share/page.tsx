"use client";

import { PastorFrame } from "@/components/PastorFrame";
import { useChurch, waLink } from "@/lib/use-church";
import { useEffect, useState } from "react";
import QRCode from "qrcode";

export default function SharePage() {
  return <PastorFrame>{(id) => <Share id={id} />}</PastorFrame>;
}

function Share({ id }: { id: string }) {
  const { church, ready } = useChurch(id);
  const [qr, setQr] = useState("");
  const [url, setUrl] = useState("");
  useEffect(() => {
    const link = `${window.location.origin}/c/${id}`;
    setUrl(link);
    void QRCode.toDataURL(link, { margin: 1, width: 280, color: { dark: "#17241C", light: "#FFFFFF" } }).then(setQr);
  }, [id]);
  if (!ready || !church) return <main className="min-h-[40vh]" />;
  const message = `${church.name} is listening. Say what needs fixing, without your name: ${url}`;
  return (
    <main className="mx-auto flex min-h-[78vh] max-w-xl flex-col items-center px-6 text-center">
      <h1 className="text-5xl font-semibold tracking-tight">Share your church link</h1>
      <p className="mt-4 text-xl">People open it and speak without an account.</p>
      {qr ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={qr} alt="QR code for this church" className="mt-8 w-56 rounded-3xl border border-line bg-white p-3" />
      ) : null}
      <a href={waLink(message)} className="mt-8 inline-flex min-h-16 items-center rounded-full bg-leaf px-8 text-lg font-semibold text-white">
        Share to WhatsApp
      </a>
    </main>
  );
}
