import { describe, expect, it } from "vitest";
import { handsRaised, milestonesReached, spoken, type Church } from "@/lib/domain";
import { buildDemoChurch } from "@/lib/import-history";
import { workSplit } from "@/lib/milestones";
import { brainFromView, dayOf, NEIGHBOUR_LABELS, neighbourView } from "@/lib/neighbour";

const NOW = Date.UTC(2026, 11, 4, 9, 41, 17, 123);

/** The demo church with one of every private thing a neighbour must never get. */
function church(): Church {
  const demo = buildDemoChurch(NOW);
  const seed = demo.seeds.find((item) => item.stage !== "harvest" && item.milestones.some((m) => m.status === "now")) ?? demo.seeds[0];
  seed.helpers.unshift({ id: "h-test", nickname: "Rudo Private", whatsapp: "+263770000001", kind: "help", createdAt: NOW - 7_301 });
  const task = seed.milestones.flatMap((m) => m.tasks)[0];
  task.signups.push({ id: "in-test", nickname: "Tatenda Hidden", at: NOW - 3_333 });
  seed.milestones[0].note = "Steward milestone note about the councillor's cousin";
  seed.history.push({ id: "step-test", at: NOW - 5_555, kind: "step", text: "Steward happened note: met Mr Moyo privately", outcome: "partly" });
  seed.history.push({ id: "fallow-test", at: NOW - 4_444, kind: "fallow", text: "Fallow note: waiting for the police to leave" });
  seed.fallowNote = "Fallow note: waiting for the police to leave";
  seed.action = { tacticId: "quiet-visit", text: "Action text for the steward only", draft: "Draft invitation for the steward only" };
  demo.voices.unshift({
    id: "v-test",
    text: "A very particular sentence about the borehole",
    topicId: seed.topicId,
    seedId: seed.id,
    photo: "/api/photo/hills/00000000-0000-0000-0000-000000000000",
    photoThumb: "/api/photo/hills/00000000-0000-0000-0000-000000000000-thumb",
    area: "-17.91,30.94",
    where: "Corner of 5th",
    when: "Tuesday",
    createdAt: NOW - 86_400_000 - 1_234,
  });
  demo.lessons.unshift({ id: "lesson-test", tacticId: "quiet-visit", seedId: seed.id, outcome: "didnt", note: "Lesson note: the ward officer is hostile", summary: "Lesson summary private", createdAt: NOW });
  demo.handover = { at: NOW, from: "Pastor Old", to: "Pastor New", note: "Handover note: keys under the mat" };
  demo.pastorName = "Pastor Secretname";
  return demo;
}

function privateStrings(source: Church): string[] {
  const out = new Set<string>();
  for (const voice of source.voices) {
    out.add(voice.text);
    out.add(spoken(voice.text));
    if (voice.photo) out.add(voice.photo);
    if (voice.photoThumb) out.add(voice.photoThumb);
    if (voice.area) out.add(voice.area);
    if (voice.where) out.add(voice.where);
    if (voice.when) out.add(voice.when);
    out.add(voice.id);
  }
  for (const seed of source.seeds) {
    for (const helper of seed.helpers) {
      out.add(helper.nickname);
      if (helper.whatsapp) out.add(helper.whatsapp);
    }
    for (const milestone of seed.milestones) {
      if (milestone.note) out.add(milestone.note);
      for (const task of milestone.tasks) {
        for (const signup of task.signups) out.add(signup.nickname);
        if (task.draft) out.add(task.draft);
      }
    }
    for (const entry of seed.history) if (entry.kind === "step" || entry.kind === "fallow") out.add(entry.text);
    if (seed.fallowNote) out.add(seed.fallowNote);
    if (seed.action) {
      out.add(seed.action.text);
      out.add(seed.action.draft);
    }
  }
  for (const lesson of source.lessons) {
    if (lesson.note) out.add(lesson.note);
    out.add(lesson.summary);
  }
  if (source.handover) {
    out.add(source.handover.note);
    out.add(source.handover.from);
    out.add(source.handover.to);
  }
  out.add(source.pastorName);
  /* Seed names and harvest stories are written for everyone; keep only strings long enough to be specific. */
  const publicText = new Set(source.seeds.flatMap((seed) => [seed.name, seed.winLine, seed.story ?? "", seed.goal?.line ?? "", seed.goal?.measure ?? ""]));
  return [...out].filter((text) => text.trim().length >= 6 && ![...publicText].some((item) => item.includes(text)));
}

describe("neighbour view", () => {
  it("carries no voice text, photo, place, time, nickname, number, steward note, lesson, handover or pastor name", () => {
    const source = church();
    const json = JSON.stringify(neighbourView(source, NOW));
    const secrets = privateStrings(source);
    expect(secrets.length).toBeGreaterThan(50);
    for (const secret of secrets) expect(json, secret).not.toContain(secret);
    expect(json).not.toMatch(/"(whatsapp|nickname|signups|helpers|photo|photoThumb|area|where|when|lessons|handover|pastorName|pubkey|suburb|fallowNote|fallowUntil|draft|tacticId|action|note|summary)":/);
  });

  it("allow-lists its keys", () => {
    const view = neighbourView(church(), NOW);
    expect(Object.keys(view).sort()).toEqual(["hands", "id", "milestonesDone", "name", "seeds", "since", "voiceTotal", "voicesByTopic"]);
    expect(Object.keys(view.seeds[0]).sort()).toEqual(
      ["closed", "createdAt", "goal", "hands", "helperIds", "history", "id", "milestones", "name", "resting", "restingUntil", "stage", "story", "topicId", "voices", "winLine", "work"].sort(),
    );
  });

  it("has only day-level times", () => {
    const view = neighbourView(church(), NOW);
    const times = [view.since ?? dayOf(0), ...view.seeds.flatMap((seed) => [seed.createdAt, seed.restingUntil ?? dayOf(0), ...seed.history.map((entry) => entry.at)])];
    for (const at of times) expect(at % 86400000).toBe(43200000);
  });

  it("keeps the counts the pages show", () => {
    const source = church();
    const view = neighbourView(source, NOW);
    expect(view.voiceTotal).toBe(source.voices.length);
    expect(Object.values(view.voicesByTopic).reduce((sum, n) => sum + n, 0)).toBe(source.voices.length);
    expect(view.hands).toBe(handsRaised(source));
    expect(view.milestonesDone).toBe(milestonesReached(source));
    source.seeds.forEach((seed, index) => {
      expect(view.seeds[index].work).toEqual(workSplit(seed));
      const tasks = seed.milestones.flatMap((m) => m.tasks);
      expect(view.seeds[index].milestones.flatMap((m) => m.tasks).map((t) => t.signupCount)).toEqual(tasks.map((t) => t.signups.length));
    });
    expect(brainFromView(view).voicesByTopic).toEqual(view.voicesByTopic);
  });

  it("never shows the campaign-sounding milestone and task titles it neutralises", () => {
    const source = buildDemoChurch(NOW);
    const json = JSON.stringify(neighbourView(source, NOW));
    for (const original of Object.keys(NEIGHBOUR_LABELS)) expect(json, original).not.toContain(original);
    expect(json).not.toMatch(/escalat|delegation|evidence|more voices|cultivator|people power/i);
    /* The demo history is now neutral at source; an old record with the original titles is still neutralised in the view. */
    const old = structuredClone(source);
    const seed = old.seeds.find((item) => item.milestones.length > 0)!;
    seed.milestones[0].title = "No reply — escalate";
    expect(JSON.stringify(neighbourView(old, NOW))).not.toContain("No reply — escalate");
  });

  it("names the milestone each finished step belongs to", () => {
    const view = neighbourView(buildDemoChurch(NOW), NOW);
    const steps = view.seeds.flatMap((seed) => seed.history.filter((entry) => entry.kind === "step"));
    expect(steps.length).toBeGreaterThan(10);
    expect(steps.every((entry) => typeof entry.title === "string" && entry.title.length > 0)).toBe(true);
  });
});
