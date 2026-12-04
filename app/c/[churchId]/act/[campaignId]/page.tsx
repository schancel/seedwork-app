"use client";

import { Button, Flow, Loading, fieldClass } from "@/components/ui";
import { whatsAppLink } from "@/lib/format";
import { addSignup, churchOf, markShowedUp, openChurchLink, syncChurch, useSeedwork } from "@/lib/store";
import { HELP_ACTIONS } from "@/lib/types";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";

export default function PublicCampaignPage() {
  const params = useParams<{ churchId: string; campaignId: string }>();
  const churchId = decodeURIComponent(params.churchId);
  const app = useSeedwork();
  const bucket = churchOf(app.churches, churchId);
  const campaign = bucket?.campaigns.find((item) => item.id === params.campaignId);
  const [nickname, setNickname] = useState("");
  const [action, setAction] = useState<string>(HELP_ACTIONS[0]);
  const [joining, setJoining] = useState(false);
  const [more, setMore] = useState(false);
  const [origin, setOrigin] = useState("");
  const [opened, setOpened] = useState(false);

  useEffect(() => {
    if (!app.ready) return;
    setOrigin(window.location.origin);
    let cancel = false;
    void openChurchLink(churchId)
      .then(() => syncChurch(churchId))
      .finally(() => {
        if (!cancel) setOpened(true);
      });
    return () => {
      cancel = true;
    };
  }, [app.ready, churchId]);

  if (!app.ready || !opened) return <Loading />;
  if (!bucket || !campaign) {
    return (
      <Flow step={4} back="/">
        <h1 className="font-serif text-4xl">This page is not on this phone.</h1>
      </Flow>
    );
  }

  const signups = bucket.signups.filter((item) => item.campaignId === campaign.id);
  const present = signups.filter((item) => item.showedUp);
  const isPastor = app.profile?.churchId === churchId && app.role !== "guest";
  const pageUrl = origin ? `${origin}/c/${churchId}/act/${campaign.id}` : "";
  const shown = more ? present : present.slice(0, 3);

  return (
    <Flow step={4} back={isPastor ? `/pastor/problem/${campaign.nodeId}/campaign` : `/c/${churchId}`}>
      <h1 className="font-serif text-5xl leading-none">{present.length} showed up</h1>
      <p className="mt-4 text-lg">The story of your community will be told one day, whether you&apos;re there or not.</p>
      <ul className="mt-8 space-y-2">
        {shown.map((item) => (
          <li key={item.id} className="rounded-2xl bg-[#eef5ee] px-4 py-3 font-semibold">
            {item.nickname} · {item.action}
          </li>
        ))}
      </ul>
      {present.length > 3 || (isPastor && signups.some((item) => !item.showedUp)) ? (
        <button type="button" className="mt-3 text-sm font-semibold text-moss" onClick={() => setMore((value) => !value)}>
          {more ? "Show less" : "More"}
        </button>
      ) : null}
      {more && isPastor ? (
        <div className="mt-4 grid gap-2">
          {signups
            .filter((item) => !item.showedUp)
            .map((item) => (
              <button key={item.id} type="button" className="min-h-12 rounded-2xl border border-line bg-paper px-4 text-left text-sm font-semibold" onClick={() => markShowedUp(churchId, item.id, true)}>
                {item.nickname} showed up
              </button>
            ))}
        </div>
      ) : null}
      <div className="mt-auto space-y-3 pt-8">
        {joining ? (
          <div className="grid gap-2">
            <select className={fieldClass} value={action} onChange={(event) => setAction(event.target.value)}>
              {HELP_ACTIONS.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
            <input className={fieldClass} value={nickname} placeholder="A nickname" onChange={(event) => setNickname(event.target.value)} />
            <Button
              className="w-full"
              onClick={() => {
                void addSignup(churchId, campaign.id, nickname, action).then((id) => markShowedUp(churchId, id, false));
                setJoining(false);
              }}
            >
              I will be there
            </Button>
          </div>
        ) : (
          <button type="button" className="text-sm font-semibold text-moss" onClick={() => setJoining(true)}>
            I will show up
          </button>
        )}
        {pageUrl ? (
          <a className="inline-flex min-h-14 w-full items-center justify-center rounded-2xl bg-moss font-semibold text-paper" href={whatsAppLink(`${bucket.churchName}: ${pageUrl}`)}>
            Share to WhatsApp
          </a>
        ) : null}
        {isPastor ? (
          <Link href={`/pastor/record/${campaign.id}`} className="block text-center text-sm font-semibold text-moss">
            Record what happened
          </Link>
        ) : null}
      </div>
    </Flow>
  );
}
