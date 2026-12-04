"use client";

import { Loading } from "@/components/Loading";
import { PastorFrame } from "@/components/PastorFrame";
import { useChurch, waLink } from "@/lib/use-church";
import Link from "next/link";
import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { useT } from "@/lib/i18n/client";

export default function SharePage() {
  return <PastorFrame>{(id) => <Share id={id} />}</PastorFrame>;
}

function Share({ id }: { id: string }) {
  const { church, ready } = useChurch(id);
  const [qr, setQr] = useState("");
  const [seedId, setSeedId] = useState("");
  const [seedName, setSeedName] = useState("");
  const t = useT();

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

  if (!ready || !church) return <Loading />;
  const path = seedId ? `/c/${id}/seed/${seedId}` : `/c/${id}`;
  const link = typeof window === "undefined" ? path : `${window.location.origin}${path}`;
  const message = seedId
    ? t("pastor.share.seedMessage", { church: church.name, seed: seedName || t("pastor.share.aSeed"), link })
    : t("pastor.share.churchMessage", { church: church.name, link });
  return (
    <main className="mx-auto flex min-h-[78vh] max-w-xl flex-col items-center px-6 text-center">
      <Link href={seedId ? `/pastor/seed/${seedId}` : "/pastor"} className="tap self-start text-sm font-semibold text-leaf">
        {t("common.back")}
      </Link>
      <h1 className="mt-6 break-words text-5xl font-semibold tracking-tight">{seedId ? t("pastor.share.titleSeed") : t("pastor.next.share.title")}</h1>
      <p className="mt-4 text-xl">{seedId ? t("pastor.share.lineSeed") : t("pastor.next.share.sentence")}</p>
      {qr ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={qr} alt={seedId ? t("pastor.share.qrSeed") : t("pastor.share.qrChurch")} className="mt-8 w-56 rounded-3xl border border-line bg-white p-3" />
      ) : null}
      <a href={waLink(message)} className="mt-8 inline-flex min-h-16 items-center rounded-full bg-leaf px-8 text-lg font-semibold text-white">
        {t("pastor.share.whatsapp")}
      </a>
    </main>
  );
}
