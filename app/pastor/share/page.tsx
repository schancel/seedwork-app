"use client";

import { PastorFrame } from "@/components/PastorFrame";
import { useChurch, waLink } from "@/lib/use-church";
import Link from "next/link";
import { useEffect, useState } from "react";
import QRCode from "qrcode";

export default function SharePage() {
  return <PastorFrame>{(id) => <Share id={id} />}</PastorFrame>;
}

function Share({ id }: { id: string }) {
  const { church, ready } = useChurch(id);
  const [qr, setQr] = useState("");
  const [seedId, setSeedId] = useState("");
  const [seedName, setSeedName] = useState("");

  useEffect(() => {
    const seed = new URLSearchParams(window.location.search).get("seed") ?? "";
    setSeedId(seed);
    const path = seed ? `/c/${id}/seed/${seed}` : `/c/${id}`;
    const link = `${window.location.origin}${path}`;
    void QRCode.toDataURL(link, { margin: 1, width: 280, color: { dark: "#17241C", light: "#FFFFFF" } }).then(setQr);
  }, [id]);

  useEffect(() => {
    if (!church || !seedId) return;
    const found = church.seeds.find((item) => item.id === seedId);
    if (found) setSeedName(found.name);
  }, [church, seedId]);

  if (!ready || !church) return <main className="min-h-[40vh]" />;
  const path = seedId ? `/c/${id}/seed/${seedId}` : `/c/${id}`;
  const link = typeof window === "undefined" ? path : `${window.location.origin}${path}`;
  const message = seedId
    ? `${church.name} planted “${seedName || "a seed"}”. Add your voice: ${link}`
    : `${church.name} is listening. Say what needs fixing, without your name: ${link}`;
  return (
    <main className="mx-auto flex min-h-[78vh] max-w-xl flex-col items-center px-6 text-center">
      <Link href={seedId ? `/pastor/seed/${seedId}` : "/pastor"} className="tap self-start text-sm font-semibold text-leaf">
        Back
      </Link>
      <h1 className="mt-6 text-5xl font-semibold tracking-tight">{seedId ? "Share this seed" : "Share your church link"}</h1>
      <p className="mt-4 text-xl">{seedId ? "One link, for this seed." : "People open it and speak without an account."}</p>
      {qr ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={qr} alt={seedId ? "QR code for this seed" : "QR code for this church"} className="mt-8 w-56 rounded-3xl border border-line bg-white p-3" />
      ) : null}
      <a href={waLink(message)} className="mt-8 inline-flex min-h-16 items-center rounded-full bg-leaf px-8 text-lg font-semibold text-white">
        Share to WhatsApp
      </a>
    </main>
  );
}
