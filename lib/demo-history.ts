/**
 * SIMULATED DEMO DATA.
 * Hills Community Church, Harare, January 2024 through December 2026.
 * These voices, seeds, and stories are invented for the pitch. They are not testimonies.
 */
import type { Church, Helper, HistoryEntry, Lesson, Outcome, Seed, Stage } from "./domain";
import { TOPICS } from "./topics";

const DAY = 86400000;
const NAMES = ["Mai Rudo", "Farai", "Chipo", "Tariro", "Nyasha", "Tapiwa", "Rufaro", "Kuda", "Blessing", "Tanaka", "Shamiso", "Tatenda", "Panashe", "Rumbidzai", "Tinashe", "Anesu"];
const PLACES = ["Glen View", "Glen Norah", "Budiriro", "Highfield", "Kuwadzana", "Mufakose"];
const OPENERS = ["This week", "Last month", "On Sunday", "Yesterday", "For three days", "Since the rains", "Last night", "This morning"];

const BODIES: Record<string, string[]> = {
  water: ["the tap ran brown", "we boiled the water twice", "the children refused the cup", "the tank smelled of metal", "the trickle stopped before breakfast", "a neighbour shared a bucket", "the jerry cans waited in a line", "the clinic said not to drink it"],
  sewage: ["sewage sat in the lane", "the manhole was open", "the smell came through the window", "waste reached the stream", "the drain overflowed into the yard", "children stepped around the water", "the cover has been missing", "the river looked grey"],
  ambulance: ["no ambulance answered", "a kombi took her to hospital", "we waited at the gate", "the night call went nowhere", "labour started and no car came", "the driver said the fleet was down", "a neighbour's pickup was the only lift", "the phone rang out"],
  medicine: ["the clinic had no iron tablets", "the antibiotic shelf was empty", "the nurse wrote a list and shrugged", "blood pressure tablets were finished", "the pharmacy price was a week's food", "the queue turned back home", "pain tablets were the only thing left", "the restock date slipped again"],
  wetlands: ["markers appeared at the vlei", "a truck sat by the reeds", "the path through Monavale was narrower", "frogs were quieter this year", "someone was selling plots on the wetland", "the sign had been taken down", "builders stacked bricks at the edge", "Sunday walkers turned back"],
  power: ["the lights died at supper", "ZESA was out for two days", "the clinic line went dark", "phones died before morning", "the transformer hummed and stopped", "homework waited for power", "the street stayed black", "the fridge warmed through"],
  refuse: ["the heap sat on the corner", "Wednesday's collection did not come", "dogs pulled bags into the lane", "the market rubbish reached the drain", "bins have been full for a fortnight", "smoke from burning trash stung", "the pile blocked the path", "flies gathered by the shops"],
  roads: ["the pothole swallowed a wheel", "the kombi refused the road", "mud closed the way to the clinic", "the school gate road collapsed", "rain cut the street in two", "a child tripped in the hole", "gravel washed out overnight", "the bridge approach cracked"],
};

const FEATURED: Record<string, string[]> = {
  water: ["Warren Park water smells of metal.", "The nurse said not to drink it, but the tap is all we have.", "We queued with buckets before church."],
  sewage: ["I saw waste in the stream where boys fish.", "The drain in Glen Norah overflowed into the yard.", "We closed the window and it still comes in."],
  ambulance: ["A woman in labour left in a kombi.", "We called twice. No ambulance came.", "The night emergency used a neighbour's car."],
  medicine: ["The clinic still has no iron tablets.", "The pharmacy price is more than the week's food.", "The nurse listed three medicines and had none."],
  wetlands: ["They are marking plots on the Monavale vlei.", "The reeds are thinner than last rainy season.", "A truck was parked on the wetland path."],
  power: ["The clinic road was dark for two nights.", "Supper stopped when the power went.", "The transformer on our street is silent."],
  refuse: ["The corner heap has been there since the rains eased.", "Bags split open beside the shops.", "No truck has come for the market rubbish."],
  roads: ["The hole by the clinic gate took a kombi wheel.", "After rain the road to church is a river.", "Children walk the ridge of what is left of the street."],
};

const WHERE: Record<string, string> = {
  water: "Glen View tap",
  sewage: "Lane behind the shops",
  ambulance: "Local hospital gate",
  medicine: "Clinic counter",
  wetlands: "The vlei edge",
  power: "Clinic road",
  refuse: "Corner heap",
  roads: "The clinic gate",
};

const PHOTOS: Record<string, string> = {
  water: "/demo/water.svg",
  sewage: "/demo/sewage.svg",
  ambulance: "/demo/ambulance.svg",
  medicine: "/demo/clinic.svg",
  wetlands: "/demo/wetland.svg",
};

type Step = { days: number; outcome: Outcome; text: string; tacticId: string };
type Spec = {
  id: string;
  topicId: string;
  name: string;
  summary: string;
  winLine: string;
  stage: Stage;
  need: "voice" | "hands";
  planted: string;
  steps: Step[];
  harvested?: string;
  story?: string;
  closed?: "partial" | "abandoned";
  fallowDays?: number;
  fallowNote?: string;
  helpers: number;
  action?: { tacticId: string; text: string };
};

const SPECS: Spec[] = [
  {
    id: "seed-sewage",
    topicId: "sewage",
    name: "The Mukuvisi line",
    summary: "Sewage is reaching the streets and the river.",
    winLine: "Council fixes the Mukuvisi sewage line.",
    stage: "plant",
    need: "hands",
    planted: "2026-03-12",
    helpers: 4,
    action: { tacticId: "ward-meeting-request", text: "Take the manhole list to the ward office." },
    steps: [
      { days: 20, outcome: "worked", tacticId: "community-meeting", text: "Walked the worst lane and listed three open manholes." },
      { days: 70, outcome: "partly", tacticId: "written-request", text: "Handed the page to the ward office. They named no date." },
      { days: 130, outcome: "worked", tacticId: "record-the-dates", text: "Neighbours added six more dates after the last rain." },
      { days: 190, outcome: "partly", tacticId: "quiet-visit", text: "A quiet visit found the file, still without a crew." },
      { days: 240, outcome: "worked", tacticId: "ward-meeting-request", text: "The officer kept the list and asked for a map." },
    ],
  },
  {
    id: "seed-ambulance",
    topicId: "ambulance",
    name: "A car when we call",
    summary: "Night emergencies are leaving in neighbours' cars.",
    winLine: "A working ambulance answers this suburb.",
    stage: "sprout",
    need: "hands",
    planted: "2026-06-04",
    helpers: 3,
    action: { tacticId: "record-the-dates", text: "Write down each call that went unanswered." },
    steps: [
      { days: 18, outcome: "worked", tacticId: "record-the-dates", text: "Four unanswered calls were written down." },
      { days: 60, outcome: "partly", tacticId: "written-request", text: "The page reached the hospital office and waited." },
    ],
  },
  {
    id: "seed-water",
    topicId: "water",
    name: "Clean water for our homes",
    summary: "Dirty, untreated water is reaching the taps.",
    winLine: "Taps run clear for a full month.",
    stage: "seed",
    need: "voice",
    planted: "2026-11-08",
    helpers: 1,
    steps: [],
  },
  {
    id: "seed-clinic-now",
    topicId: "medicine",
    name: "The clinic shelf",
    summary: "Essential tablets are missing again this quarter.",
    winLine: "The clinic holds the essential list for a month.",
    stage: "sprout",
    need: "hands",
    planted: "2026-08-16",
    helpers: 2,
    action: { tacticId: "written-request", text: "Send the missing-medicine list with the nurse's note." },
    steps: [
      { days: 21, outcome: "worked", tacticId: "prayer-and-listening", text: "Twelve households named the same three medicines." },
      { days: 50, outcome: "partly", tacticId: "written-request", text: "The district office stamped the list and kept it." },
    ],
  },
  {
    id: "seed-roads",
    topicId: "roads",
    name: "The road to the clinic",
    summary: "The broken stretch is waiting out the rains.",
    winLine: "A car can reach the clinic after rain.",
    stage: "sprout",
    need: "hands",
    planted: "2026-09-02",
    helpers: 2,
    fallowDays: 21,
    fallowNote: "Waiting for the rains to pass.",
    steps: [{ days: 16, outcome: "partly", tacticId: "record-the-dates", text: "Photographed the hole and noted two market days it blocked." }],
  },
  {
    id: "seed-power",
    topicId: "power",
    name: "The dark street",
    summary: "The clinic road is losing power for days at a time.",
    winLine: "The clinic road keeps its lights through the night.",
    stage: "plant",
    need: "hands",
    planted: "2026-07-01",
    helpers: 2,
    fallowDays: 45,
    fallowNote: "The utility asked us to wait for the transformer.",
    steps: [
      { days: 14, outcome: "worked", tacticId: "record-the-dates", text: "Logged eight blackouts on the clinic road." },
      { days: 40, outcome: "partly", tacticId: "written-request", text: "A fault number came back, with no repair date." },
    ],
  },
  win("seed-tap", "water", "The Glen View tap", "The standpipe by the shops ran dry, then brown.", "The Glen View tap runs clear.", "2024-01-20", "2024-06-12", "A small delegation walked the broken tap. The crew repaired it the next week.", 3),
  win("seed-borehole", "water", "The corner borehole", "The pump at the corner failed in the dry months.", "The corner borehole pumps again.", "2024-05-02", "2024-09-18", "A small delegation visited the office. The pump was repaired the next week.", 4),
  win("seed-bins", "refuse", "The lane bins", "Bags piled up behind the shops for a month.", "The lane bins are emptied each week.", "2024-02-08", "2024-04-22", "A written list of three corners got a collection the following Tuesday.", 2),
  win("seed-lights", "power", "Lights on the clinic road", "Two poles on the clinic road stayed dark.", "The clinic road is lit at night.", "2024-08-01", "2024-11-14", "The ward office replaced two bulbs after a quiet visit.", 3),
  win("seed-drain", "sewage", "The Budiriro drain", "The drain mouth blocked and flooded a yard.", "The Budiriro drain runs clear after rain.", "2024-01-28", "2024-03-19", "Neighbours cleared the mouth of the drain, then the council jet came.", 5),
  win("seed-well", "water", "The church well", "The church well silted up before Christmas.", "The church well is sweet again.", "2024-10-04", "2024-12-11", "A Saturday work party cleaned the well, and the office sent a tester.", 6),
  win("seed-clinic", "medicine", "Iron tablets at the clinic", "Mothers were sent away without iron tablets.", "Iron tablets stay on the clinic shelf.", "2025-01-14", "2025-03-27", "A letter named three missing medicines. The clinic restocked iron tablets.", 4),
  win("seed-ambulance-2025", "ambulance", "The night shift car", "Night calls were leaving in private cars.", "One ambulance covers the night shift.", "2025-04-02", "2025-07-16", "A page of unanswered calls was handed in. One car returned to the rota.", 3),
  win("seed-vlei", "wetlands", "The vlei path", "The Sunday path through the reeds was closing.", "The vlei path stays open for walkers.", "2025-07-06", "2025-10-09", "A Sunday walk kept the footpath open through the reeds.", 5),
  win("seed-pothole", "roads", "The school pothole", "The hole by the school gate stopped the kombis.", "The school gate road holds after rain.", "2024-11-20", "2025-01-30", "After the rains, a gravel load filled the hole by the school gate.", 2),
  win("seed-chlorine", "water", "Chlorine at the tank", "The tank water stung and smelled of metal.", "The tank is dosed on the posted days.", "2025-03-03", "2025-05-21", "The tank smell eased after a written note about the dosing days.", 2),
  win("seed-market", "refuse", "The market heap", "Traders' rubbish sat against the drain.", "The market heap is cleared each week.", "2025-06-11", "2025-08-28", "Traders named the heap. Collection resumed for a month.", 4),
  win("seed-manhole", "sewage", "The open manhole", "A cover was missing beside the rank.", "The manhole by the rank has its cover.", "2025-09-08", "2025-12-04", "A cover was fitted after three households signed one page.", 3),
  win("seed-letter", "sewage", "The ward letter", "Three streets flooded from the same broken line.", "That line was jetted before the next rain.", "2025-04-18", "2025-06-25", "One respectful letter, signed after church, brought the jet.", 4),
  win("seed-meds-2026", "medicine", "Antibiotics in May", "The antibiotic shelf emptied before winter.", "Antibiotics were back before June.", "2026-03-02", "2026-05-19", "The nurse posted the missing list. A box arrived before the month ended.", 3),
  win("seed-kombi", "roads", "The kombi stop", "Mud kept the kombi off the stop.", "The kombi can pull in off the mud.", "2026-01-09", "2026-02-26", "The stop was graded so the kombi could pull in off the mud.", 2),
  win("seed-zesa", "power", "The transformer hum", "The clinic transformer died on a Friday.", "The clinic line was restored.", "2026-03-20", "2026-04-18", "A reported fault on the clinic line was closed in nine days.", 2),
  win("seed-reed", "wetlands", "The reed fence", "Bricks were stacked on the vlei edge.", "Building paused at the Ramsar edge.", "2026-06-14", "2026-09-03", "Builders paused at the vlei edge after the church named the Ramsar site.", 4),
  partial("seed-partial-water", "water", "The brown week", "A promised flush of the pipes did not come.", "The office promised a flush and did not return.", "2024-07-08"),
  partial("seed-partial-sewage", "sewage", "The Glen Norah smell", "The smell eased for a week, then returned.", "One visit, then the smell came back.", "2025-02-12"),
  partial("seed-partial-amb", "ambulance", "The second ambulance", "A meeting was promised and not held.", "One meeting, then silence.", "2025-08-04"),
  partial("seed-partial-med", "medicine", "The blood pressure tablets", "A box arrived, then the shelf emptied again.", "The restock lasted nine days.", "2024-09-15"),
  partial("seed-partial-wet", "wetlands", "The plot markers", "Markers were pulled up, then replaced at night.", "The markers came back after the walk.", "2026-01-22"),
  partial("seed-partial-power", "power", "The Friday cuts", "Cuts were logged and the office asked for more dates.", "The log was received. The cuts continued.", "2025-05-09"),
  partial("seed-partial-refuse", "refuse", "The Wednesday round", "One collection came, then the round stopped.", "A single truck, then the old silence.", "2024-11-02"),
  partial("seed-partial-roads", "roads", "The bridge approach", "Gravel was tipped and washed out in a night.", "The gravel did not survive the rain.", "2026-02-02"),
  abandoned("seed-left-dump", "refuse", "The night dump", "A night dump behind the hall was never named to the office.", "2024-03-18"),
  abandoned("seed-left-road", "roads", "The side road", "The side road cracked and the conversation faded.", "2024-06-02"),
  abandoned("seed-left-tap", "water", "The dry tap on 4th", "The 4th Street tap dried and people moved to the next one.", "2025-01-06"),
  abandoned("seed-left-queue", "medicine", "The clinic queue", "The queue story was told once and not written down.", "2025-04-27"),
  abandoned("seed-left-pole", "power", "The fallen pole", "A pole leaned for a month and the street stopped mentioning it.", "2025-09-19"),
  abandoned("seed-left-culvert", "sewage", "The blocked culvert", "The culvert flooded once. No second meeting was called.", "2024-12-08"),
  abandoned("seed-left-sign", "wetlands", "The wetland sign", "The sign disappeared and the group did not reform.", "2025-11-11"),
  abandoned("seed-left-week", "refuse", "The uncollected week", "One uncollected week was noted, then left.", "2026-04-07"),
];

function win(
  id: string,
  topicId: string,
  name: string,
  summary: string,
  winLine: string,
  planted: string,
  harvested: string,
  story: string,
  helpers: number,
): Spec {
  return {
    id,
    topicId,
    name,
    summary,
    winLine,
    stage: "harvest",
    need: "hands",
    planted,
    harvested,
    story,
    helpers,
    steps: [
      { days: 21, outcome: "worked", tacticId: "community-meeting", text: "People met in the hall and agreed the one-line win." },
      { days: 45, outcome: "partly", tacticId: "written-request", text: "The office took the page and asked for names." },
      { days: 70, outcome: "worked", tacticId: "quiet-visit", text: "A small visit confirmed who holds the file." },
    ],
  };
}

function partial(id: string, topicId: string, name: string, summary: string, story: string, planted: string): Spec {
  return {
    id,
    topicId,
    name,
    summary,
    winLine: summary,
    stage: "sprout",
    need: "hands",
    planted,
    story,
    closed: "partial",
    helpers: 2,
    steps: [
      { days: 18, outcome: "partly", tacticId: "written-request", text: story },
      { days: 40, outcome: "didnt", tacticId: "ward-meeting-request", text: "The follow-up visit found no one at the desk." },
    ],
  };
}

function abandoned(id: string, topicId: string, name: string, story: string, planted: string): Spec {
  return {
    id,
    topicId,
    name,
    summary: story,
    winLine: story,
    stage: "seed",
    need: "voice",
    planted,
    story,
    closed: "abandoned",
    helpers: 0,
    steps: [{ days: 14, outcome: "didnt", tacticId: "prayer-and-listening", text: "Heard once, then the group set it down." }],
  };
}

function rand(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function weight(topic: string, month: number): number {
  const rain = month >= 10 || month <= 2;
  const winter = month >= 5 && month <= 7;
  const lateDry = month >= 7 && month <= 10;
  if (topic === "water" || topic === "sewage" || topic === "roads") return rain ? 2.6 : 0.85;
  if (topic === "medicine") return winter ? 2.3 : 1;
  if (topic === "power" || topic === "refuse") return lateDry ? 2.1 : 0.95;
  if (topic === "wetlands") return lateDry ? 1.8 : 0.7;
  return 1.05;
}

function voices(now: number) {
  const next = rand(20240115);
  const rows: Church["voices"] = [];
  const topics = Object.keys(BODIES);
  let n = 0;
  for (let year = 2024; year <= 2026; year += 1) {
    for (let month = 0; month < 12; month += 1) {
      if (Date.UTC(year, month, 1) > now) continue;
      for (const topicId of topics) {
        const count = Math.max(0, Math.round(weight(topicId, month) * 1.55 + (next() - 0.35)));
        for (let i = 0; i < count; i += 1) {
          const day = 1 + Math.floor(next() * 27);
          const at = Date.UTC(year, month, day, 8 + Math.floor(next() * 10));
          if (at > now) continue;
          const place = PLACES[n % PLACES.length];
          const text = `${OPENERS[n % OPENERS.length]}, ${BODIES[topicId][n % BODIES[topicId].length]} in ${place}.`;
          const pictured = n % 11 === 0 && PHOTOS[topicId];
          rows.push({
            id: `v-${topicId}-${year}-${month}-${i}`,
            text,
            topicId,
            createdAt: at,
            ...(pictured ? { photo: PHOTOS[topicId], where: WHERE[topicId], when: `${day} ${monthName(month)} ${year}` } : {}),
          });
          n += 1;
        }
      }
    }
  }
  for (const [topicId, lines] of Object.entries(FEATURED)) {
    lines.forEach((text, index) => {
      rows.push({
        id: `v-featured-${topicId}-${index}`,
        text,
        topicId,
        where: WHERE[topicId],
        when: "this month",
        photo: index === 0 ? PHOTOS[topicId] : undefined,
        createdAt: now - (index + 1) * 36 * 3600000,
      });
    });
  }
  return rows.sort((a, b) => b.createdAt - a.createdAt);
}

function monthName(month: number): string {
  return ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][month] ?? "";
}

function helpers(id: string, count: number, at: number): Helper[] {
  return NAMES.slice(0, count).map((nickname, index) => ({
    id: `${id}-h${index}`,
    nickname,
    kind: "help" as const,
    createdAt: at + index * 3 * DAY,
  }));
}

function fromSpecs(now: number): { seeds: Seed[]; lessons: Lesson[] } {
  const seeds: Seed[] = [];
  const lessons: Lesson[] = [];
  for (const spec of SPECS) {
    const planted = Date.parse(`${spec.planted}T08:00:00Z`);
    const history: HistoryEntry[] = [
      { id: `${spec.id}-planted`, at: planted, kind: "planted", text: `Planted. Harvest looks like: ${spec.winLine}` },
    ];
    spec.steps.forEach((step, index) => {
      const at = planted + step.days * DAY;
      history.push({ id: `${spec.id}-step-${index}`, at, kind: "step", text: step.text, outcome: step.outcome });
      lessons.push({
        id: `${spec.id}-lesson-${index}`,
        tacticId: step.tacticId,
        seedId: spec.id,
        outcome: step.outcome,
        note: step.text,
        summary: step.text,
        createdAt: at,
      });
    });
    if (spec.harvested && spec.story) {
      const at = Date.parse(`${spec.harvested}T10:00:00Z`);
      history.push({ id: `${spec.id}-harvest`, at, kind: "harvest", text: spec.story });
    }
    let fallowUntil: number | null = null;
    if (spec.fallowDays) {
      fallowUntil = now + spec.fallowDays * DAY;
      history.push({
        id: `${spec.id}-fallow`,
        at: now - 4 * DAY,
        kind: "fallow",
        text: spec.fallowNote || "Resting.",
      });
    }
    const seed: Seed = {
      id: spec.id,
      topicId: spec.topicId,
      name: spec.name,
      summary: spec.summary,
      winLine: spec.winLine,
      stage: spec.stage,
      need: spec.need,
      helpers: helpers(spec.id, spec.helpers, planted),
      story: spec.story,
      closed: spec.closed,
      fallowUntil,
      fallowNote: spec.fallowNote,
      history,
      createdAt: planted,
    };
    if (spec.action) {
      seed.action = {
        tacticId: spec.action.tacticId,
        text: spec.action.text,
        draft: `Hills Community Church: ${spec.action.text}`,
      };
    }
    seeds.push(seed);
  }
  return { seeds, lessons };
}

export function generateSimulatedChurch(now = Date.now()): Church {
  const built = fromSpecs(now);
  return {
    id: "hills",
    name: "Hills Community Church",
    pastorName: "Pastor Tendai",
    suburb: "Harare",
    pubkey: "",
    demo: true,
    simulated: true,
    demoVersion: 3,
    since: Date.UTC(2024, 0, 15),
    handover: {
      at: Date.UTC(2025, 2, 2),
      from: "Pastor Moyo",
      to: "Pastor Tendai",
      note: "The church key was handed on. It belongs to the people.",
    },
    topics: TOPICS,
    voices: voices(now),
    seeds: built.seeds,
    lessons: built.lessons,
  };
}
