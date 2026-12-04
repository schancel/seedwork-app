import { classifyText } from "./fallback";
import type { ChurchBucket, ProblemNode } from "./types";

export type Offer = {
  id: string;
  title: string;
  why: string;
  href: string;
  tacticId?: string;
};

const VOICE_NAME: Record<string, string> = {
  "clinic-medicines": "the clinic medicine shortage",
  water: "the dry taps",
  "school-fees": "school fees and levies",
  roads: "the road to care",
};

/** Small tastes first. Each later id is one size up, not a required sequence. */
const LADDER = [
  "prayer-and-listening",
  "record-the-dates",
  "share-an-update",
  "written-request",
  "quiet-visit",
  "parent-conversation",
  "community-meeting",
  "ward-meeting-request",
  "town-hall",
] as const;

const COPY: Record<string, { title: string; why: string }> = {
  "prayer-and-listening": {
    title: "Listen to two more households",
    why: "One conversation lets someone hear that their story landed.",
  },
  "record-the-dates": {
    title: "Three people write down what was missing",
    why: "Three people write the dates and the missing names.",
  },
  "share-an-update": {
    title: "Tell the church what you asked and what you heard",
    why: "Tell the church what you asked and what you heard.",
  },
  "written-request": {
    title: "Two people show up and hand over the page",
    why: "Two people take one page into the room.",
  },
  "quiet-visit": {
    title: "Sit in at the clinic and ask what is already known",
    why: "Sit with the nurse in charge for a few minutes.",
  },
  "parent-conversation": {
    title: "Three parents ask the school for the charge in writing",
    why: "Ask the school for the charge on paper.",
  },
  "community-meeting": {
    title: "Attend a short meeting after church",
    why: "People meet once and leave with one list.",
  },
  "ward-meeting-request": {
    title: "Visit the official and ask for a conversation",
    why: "Visit the official with one request.",
  },
  "town-hall": {
    title: "Hold a town hall and invite the official",
    why: "Invite the official to a room full of neighbours.",
  },
};

export function effortRank(tacticId: string): number {
  const index = LADDER.indexOf(tacticId as (typeof LADDER)[number]);
  return index === -1 ? LADDER.length : index;
}

export function framingFit(input: {
  node: Pick<ProblemNode, "id" | "title" | "issueId">;
  nodes: Pick<ProblemNode, "id" | "title" | "issueId">[];
  posts: { nodeId?: string }[];
  pastorWords: string;
}): { onNode: number; total: number; aligned: boolean; line: string } {
  const total = input.posts.length;
  const onNode = input.posts.filter((post) => post.nodeId === input.node.id).length;
  const label = VOICE_NAME[input.node.id] ?? input.node.title.toLowerCase();
  if (total === 0) {
    return { onNode: 0, total: 0, aligned: true, line: "No voices yet. When people write, you will see whether your words match theirs." };
  }
  const words = input.pastorWords.trim();
  let aligned = true;
  if (words) {
    const guess = classifyText(words, input.nodes);
    aligned = guess.nodeId === input.node.id || guess.issueId === input.node.id || guess.issueId === input.node.issueId;
  }
  const count = `${onNode} of ${total} voices name ${label}`;
  const line = aligned ? `${count}.` : `${count}, and your words are about something else.`;
  return { onNode, total, aligned, line };
}

function offer(id: string, href: string, tacticId?: string): Offer {
  const copy = COPY[id] ?? { title: "Choose one small showing-up", why: "Keep it small enough that someone can do it this week." };
  return { id, title: copy.title, why: copy.why, href, tacticId: tacticId ?? (id in COPY ? id : undefined) };
}

export function yourNextStep(bucket: ChurchBucket, churchId: string): { now: Offer; alternatives: Offer[] } {
  const loudest = [...bucket.nodes].sort((a, b) => {
    const count = (id: string) => bucket.posts.filter((post) => post.nodeId === id).length;
    return count(b.id) - count(a.id);
  })[0];
  const active = bucket.campaigns.find((campaign) => campaign.status === "active");
  const onNode = loudest ? bucket.posts.filter((post) => post.nodeId === loudest.id).length : 0;
  const total = bucket.posts.length;
  const label = loudest ? (VOICE_NAME[loudest.id] ?? loudest.title.toLowerCase()) : "this hurt";

  if (!loudest || total === 0) {
    return {
      now: {
        id: "share-link",
        title: "Ask one neighbour to name a hurt",
        why: "One photo or one sentence is enough.",
        href: "/pastor/share",
      },
      alternatives: [
        offer("prayer-and-listening", "/pastor", "prayer-and-listening"),
        {
          id: "name-it",
          title: "Name a problem yourself",
          why: "Put a hurt you have already heard onto the list.",
          href: "/pastor/name",
        },
      ],
    };
  }

  if (!active) {
    return {
      now: {
        id: "speak-gap",
        title: `Speak about ${label}`,
        why: `${onNode} of ${total} voices name ${label}.`,
        href: `/pastor/problem/${loudest.id}`,
      },
      alternatives: [
        offer("record-the-dates", `/pastor/problem/${loudest.id}/campaign`, "record-the-dates"),
        offer("prayer-and-listening", `/pastor/problem/${loudest.id}/campaign`, "prayer-and-listening"),
      ],
    };
  }

  const undone = active.milestones.find((milestone) => !milestone.done);
  const act = `/c/${churchId}/act/${active.id}`;
  const campaignHref = `/pastor/problem/${active.nodeId}/campaign`;
  const recordHref = `/pastor/record/${active.id}`;

  if (active.status === "recorded" || !undone) {
    const bigger = slightlyBigger(active.tacticId, campaignHref);
    return {
      now: bigger.now,
      alternatives: [bigger.smaller, { id: "record", title: "Record what just happened", why: "A sentence is enough. The church can remember it.", href: recordHref }],
    };
  }

  const current = offer(active.tacticId, act, active.tacticId);
  current.why = `${onNode} of ${total} voices name ${label}.`;
  const alts = ["quiet-visit", "prayer-and-listening", "community-meeting", "record-the-dates"].filter((id) => id !== active.tacticId);
  return {
    now: current,
    alternatives: alts.slice(0, 2).map((id) => offer(id, campaignHref, id)),
  };
}

export function slightlyBigger(tacticId: string, href: string): { now: Offer; smaller: Offer } {
  const index = Math.max(0, effortRank(tacticId));
  const nextId = LADDER[Math.min(LADDER.length - 1, index + 1)] ?? "quiet-visit";
  const smallId = LADDER[Math.max(0, Math.min(index, 2))] ?? "prayer-and-listening";
  const now = offer(nextId, href, nextId);
  if (nextId === tacticId) now.why = "The win now is who was in the room.";
  return { now, smaller: offer(smallId, href, smallId) };
}
